"""Score 2026 papers and choose which go forward for labeling.

Usage: python select_papers.py PAPERS.jsonl OUTPUT.jsonl MISSING.txt PER_TOPIC CHECKED.jsonl [CHECKED.jsonl ...]
MISSING.txt lists strong papers whose authors' institutions are still unknown.
"""
import collections
import json
import math
import re
import sys

from check_links import to_month
from roster import load, match
from triage_sites import STRICT

UNIVERSITY_FLOOR = 12  # every top-50 university sends at least this many papers forward
MISSING_LIMIT = 110


def key(title):
    return re.sub(r"\W+", "", (title or "").lower())


def lab_pages(paths, labs):
    """Titles that appear on labs' own sites, with the lab and the earliest date seen."""
    pages = {}
    for path in paths:
        with open(path, encoding="utf-8") as handle:
            for page in map(json.loads, handle):
                if page.get("status") != 200 or page["source"] not in labs:
                    continue
                when = to_month(page.get("feed_date")) or to_month(page.get("date"))
                for title in {key(page.get("title")), key(page.get("heading")), key(page.get("anchor"))}:
                    if len(title) > 24:
                        source, seen = pages.get(title, (page["source"], when))
                        pages[title] = (source, min(filter(None, (seen, when)), default=""))
    return pages


def score(paper, peers):
    cited = sum(c <= paper.get("citations", 0) for c in peers) / len(peers)
    title, abstract = paper["title"], paper["abstract"]
    core = 3 * len({m.lower() for m in STRICT.findall(title)}) + min(4, len({m.lower() for m in STRICT.findall(abstract)}))
    phrases = {h[1] for h in paper["hits"]}
    best = min(h[2] for h in paper["hits"])
    return 5 * cited + core + min(5, len(phrases)) + 2 * (1 - best / 200)


def main(papers_path, output, missing, per_topic, checked):
    entries = load()
    kinds = {e.name: e.kind for e in entries}
    order = {e.name: e.rank for e in entries}
    with open(papers_path, encoding="utf-8") as handle:
        papers = [json.loads(line) for line in handle]
    pages = lab_pages(checked, {n for n, k in kinds.items() if k != "university"})
    months = collections.defaultdict(list)
    for paper in papers:
        months[paper["date"][:7]].append(paper.get("citations", 0))
    older = 0
    for paper in papers:
        paper["sources"] = [e.name for e in match(paper.get("affiliations") or [], entries)]
        lab, when = pages.get(key(paper["title"]), ("", ""))
        if lab and lab not in paper["sources"]:
            paper["sources"] = sorted([*paper["sources"], lab], key=order.get)
        paper["older"] = bool(when and when < "2026-01")  # published on the lab's site before arXiv
        older += paper["older"]
        paper["score"] = round(score(paper, months[paper["date"][:7]]), 2)
        weight = collections.Counter()
        for topic, _, position in paper["hits"]:
            weight[topic] += 1 + math.exp(-position / 60)
        paper["query_topic"] = weight.most_common(1)[0][0]
    papers = sorted((p for p in papers if not p["older"]), key=lambda p: -p["score"])
    known = [p for p in papers if p["sources"]]
    chosen, per = {}, collections.Counter()
    for paper in known:
        if per[paper["query_topic"]] < per_topic:
            per[paper["query_topic"]] += 1
            chosen[paper["id"]] = paper
    for name in (n for n, k in kinds.items() if k == "university"):
        mine = [p for p in known if name in p["sources"]]
        for paper in mine[:UNIVERSITY_FLOOR]:
            chosen.setdefault(paper["id"], paper)
    with open(output, "w", encoding="utf-8") as handle:
        for paper in chosen.values():
            handle.write(json.dumps({"id": paper["id"], "file": 1, "source": paper["sources"], "date": paper["date"][:7],
                                     "title": paper["title"], "about": paper["abstract"], "score": paper["score"],
                                     "url": f"https://arxiv.org/abs/{paper['id']}"}, ensure_ascii=False) + "\n")
    unknown = [p for p in papers if not p["sources"] and not p.get("affiliations")][:MISSING_LIMIT]
    with open(missing, "w", encoding="utf-8") as handle:
        handle.write("\n".join(p["id"] for p in unknown))
    print(f"{len(papers)} papers, {len(known)} with a roster source, {older} dropped as published before 2026")
    print(f"{len(chosen)} chosen; {len(unknown)} strong papers still need an institution")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), sys.argv[5:])
