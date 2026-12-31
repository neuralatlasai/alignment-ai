"""Find, for every link, the pieces closest to it in meaning, and keep them in order of closeness.

Usage: python close.py TEXTS.jsonl      (one {"url", "text"} per link: its abstract or its page's own summary)

Two pieces are close when they share words that few others use, and when their words belong to the same themes. The themes
come from the collection itself (a singular value decomposition of all texts), so no outside model is involved.
The result, close.csv, names links by the short id that the page in ui/ gives them in its address.
"""
import collections
import csv
import json
import pathlib
import re
import sys

import numpy as np

HERE = pathlib.Path(__file__).parent
KEEP, THEMES = 6, 160
STOP = set("""a about above across after again against all also although always am among an and another any are around as at based be because been before being below between
both but by can cannot could did do does doing down due during each either enough especially et al etc even every existing few first for found from further get give given gives had has have having he her here his
how however i if in including instead into is it its itself just know known less let like make makes making many may me might more most much must my need needs new no nor not now of off often on once one only
onto or other others our out over own part per perhaps please post provide provides put rather read recent recently same see several shall she should show shows since so some still such than that the their them then there
these they thing things this those through thus to today together too toward towards two under until up upon us use used useful uses using very via want was way ways we well were what when where whether which while who whom
whose why will with within without work works would yet you your approach approaches method methods paper papers propose proposed present presents introduce introduces introducing study studies results result
demonstrate across explore investigate investigates finding findings significantly state art novel key important published blog article abstract introduction authors january february march april june july august
september october november december ai artificial intelligence model models system systems""".split())


def short_id(url):
    """The same as idOf in ui/src/data.ts."""
    h = 2166136261
    for unit in np.frombuffer(url.encode("utf-16-le"), dtype="<u2"):
        h = ((h ^ int(unit)) * 16777619) & 0xFFFFFFFF
    digits = "0123456789abcdefghijklmnopqrstuvwxyz"
    out = ""
    while h:
        h, r = divmod(h, 36)
        out = digits[r] + out
    return out or "0"


def stem(word):
    word = re.sub(r"(?:'s|’s)$", "", word)
    if len(word) > 4 and word.endswith("ies"):
        return word[:-3] + "y"
    if len(word) > 6 and word.endswith("ing"):
        return word[:-3]
    if len(word) > 5 and word.endswith("ed"):
        return word[:-2]
    if len(word) > 3 and word.endswith("s") and not word.endswith("ss"):
        return word[:-1]
    return word


def terms(text):
    words = [stem(w) for w in re.findall(r"[a-z][a-z0-9]*(?:['’]s)?|\d{4}", text.lower())]
    words = [w if len(w) > 1 and w not in STOP else None for w in words]
    pairs = [f"{a} {b}" for a, b in zip(words, words[1:]) if a and b]
    return [w for w in words if w] + pairs


def matrix(links, texts):
    """Words and pairs of words by link: the headline and the title count double, common words count little."""
    bags = []
    for link in links:
        bag = collections.Counter()
        for part, weight in ((link["headline"], 2), (link["title"], 2), (texts.get(link["url"], ""), 1)):
            for term in terms(part):
                bag[term] += weight
        bags.append(bag)
    spread = collections.Counter(term for bag in bags for term in bag)
    names = [t for t, n in spread.items() if (2 if " " not in t else 3) <= n <= len(links) * 0.25]
    column = {t: k for k, t in enumerate(names)}
    rare = np.log((len(links) + 1) / (np.array([spread[t] for t in names]) + 1))
    table = np.zeros((len(links), len(names)), dtype=np.float32)
    for row, bag in enumerate(bags):
        for term, count in bag.items():
            if term in column:
                table[row, column[term]] = 1 + np.log(count)
    table *= rare.astype(np.float32)
    return table / np.maximum(1e-6, np.linalg.norm(table, axis=1, keepdims=True))


def closeness(links, texts):
    table = matrix(links, texts)
    words = table @ table.T
    values, vectors = np.linalg.eigh(words.astype(np.float64))
    themes = vectors[:, -THEMES:] * np.sqrt(np.maximum(values[-THEMES:], 0))
    themes /= np.maximum(1e-9, np.linalg.norm(themes, axis=1, keepdims=True))
    score = 0.55 * words + 0.45 * (themes @ themes.T).astype(np.float32)
    topic = np.array([int(link["topic"]) for link in links])
    return score * np.where(topic[:, None] == topic[None, :], 1.08, 1.0)


def same_work(a, b):
    """One piece is often here twice: as a paper and as the lab's page about it."""
    plain = [re.sub(r"\W+", "", link["title"].lower()) for link in (a, b)]
    return plain[0] == plain[1] or (min(map(len, plain)) > 24 and (plain[0] in plain[1] or plain[1] in plain[0]))


def main(path):
    with open(HERE / "links.csv", encoding="utf-8") as handle:
        links = list(csv.DictReader(handle))
    with open(path, encoding="utf-8") as handle:
        texts = {r["url"]: r["text"] for r in map(json.loads, handle)}
    shared = collections.Counter(texts.values())
    texts = {url: text for url, text in texts.items() if shared[text] == 1}  # words that several pages repeat describe the site, not the piece
    score = closeness(links, texts)
    np.fill_diagonal(score, -1)
    ids = [short_id(link["url"]) for link in links]
    with open(HERE / "close.csv", "w", encoding="utf-8", newline="") as handle:
        writer = csv.writer(handle, lineterminator="\n")
        writer.writerow(["id", "until", "since", "near"])
        for i, link in enumerate(links):
            sides, sources = {"until": [], "since": [], "near": []}, {"until": set(), "since": set(), "near": set()}
            for j in np.argsort(-score[i])[:400]:
                other = links[j]
                if score[i, j] < FLOOR or same_work(link, other):
                    continue
                side = "near" if not link["date"] else None if not other["date"] else "since" if other["date"] > link["date"] else "until"
                if side and len(sides[side]) < KEEP and other["source"] not in sources[side]:
                    sides[side].append(ids[j])
                    sources[side].add(other["source"])
            writer.writerow([ids[i], *(" ".join(sides[k]) for k in ("until", "since", "near"))])


FLOOR = 0.27  # below this two pieces share little more than the field they are in: judged by reading pairs at every level

if __name__ == "__main__":
    main(sys.argv[1])
