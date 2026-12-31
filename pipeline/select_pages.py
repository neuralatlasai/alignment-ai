"""Choose which checked pages and forum posts go forward for labeling.

Usage: python select_pages.py OUTPUT.jsonl FORUMS.jsonl CHECKED.jsonl [CHECKED.jsonl ...]
"""
import collections
import csv
import json
import pathlib
import re
import sys
import urllib.parse

from check_links import to_month
from harvest_sites import ALIGNMENT
from triage_sites import ALWAYS, STRICT

HERE = pathlib.Path(__file__).parent
TOP_THREE = {"Anthropic", "OpenAI", "Google DeepMind"}
BLOG_KINDS = {"university", "community", "researcher", "writer"}
LISTING = re.compile(r"/(?:blog|research|news|publications|papers|posts|articles|writing|insights|updates|feed\.xml)?/?$", re.I)
FORUM_TAGS = re.compile(r"\bAI\b|alignment|interpretab|deceptive|RLHF|oversight|corrigib|mesa|superintell|agent foundations", re.I)
FORUM_PER_YEAR = {2026: 170, 2025: 120, 2024: 70, 2023: 55, 2022: 55, 2021: 30, 2020: 20, 2019: 15, 2018: 15}


def cap(source, kind, must):
    """How many pages one source may send forward, so no single lab crowds out the rest."""
    if source in TOP_THREE:
        return 150
    if must:
        return 60 if kind in ("alignment", "government") else 45
    return {"alignment": 16, "university": 20, "community": 25, "researcher": 14, "writer": 14}.get(kind, 9)


def tidy(title, source):
    """Drop the site's own name from the end of a page title.

    Only a divider with space around it counts, and only the source's name goes: a hyphen inside a word
    ("Rule-Based Rewards") and a subtitle after a colon are part of the title.
    """
    title = " ".join((title or "").split())
    return re.sub(rf"\s+[|\-–—·]\s+{re.escape(source)}(?: Blog)?$", "", title, flags=re.I)


def best_title(page, repeated):
    slug = urllib.parse.unquote(urllib.parse.urlsplit(page["url"]).path.rstrip("/").rsplit("/", 1)[-1])
    slug = re.sub(r"\.(?:html?|pdf)$", "", slug).replace("-", " ").replace("_", " ")
    for option in (page.get("title"), page.get("heading"), page.get("anchor"), slug):
        option = tidy(option, page["source"])
        if len(option) > 8 and (page["source"], option) not in repeated:
            return option
    return slug


def relevance(page):
    title, about = page["name"], page["about"]
    year = int((page["when"] or "2022")[:4])
    points = 4 * len(set(m.lower() for m in STRICT.findall(title))) + 2 * bool(ALIGNMENT.search(title))
    points += min(5, len(set(m.lower() for m in ALIGNMENT.findall(about)))) + 3 * bool(ALWAYS.search(page["url"]))
    return points + max(0, year - 2022) * 0.8


def load_pages(paths):
    pages = []
    for path in paths:
        with open(path, encoding="utf-8") as handle:
            pages += [p for p in map(json.loads, handle) if p.get("status") == 200]
    counts = collections.Counter((p["source"], tidy(p.get("title"), p["source"])) for p in pages)
    repeated = {key for key, n in counts.items() if n > 2}
    seen, unique = set(), []
    for page in pages:
        page["name"] = best_title(page, repeated)
        page["about"] = " ".join(filter(None, [page.get("summary"), page.get("text")]))[:700]
        page["when"] = to_month(page.get("feed_date")) or to_month(page.get("date"))
        address = re.sub(r"[?#].*$", "", page.get("final") or page["url"]).rstrip("/").lower().replace("//www.", "//")
        key = (page["source"], re.sub(r"\W+", "", page["name"].lower()))
        path_only = urllib.parse.urlsplit(page["url"]).path
        if address in seen or key in seen or (LISTING.search(path_only) and path_only.count("/") < 3 and "safety" not in path_only):
            continue
        seen |= {address, key}
        unique.append(page)
    return unique


def main(output, forums, checked):
    with open(HERE / "roster.csv", encoding="utf-8") as handle:
        must = {row["name"]: row["must"] == "must" for row in csv.DictReader(handle)}
    groups = collections.defaultdict(list)
    for page in load_pages(checked):
        groups[page["source"], page["kind"]].append(page)
    chosen, taken = [], set()
    for (source, kind), pages in groups.items():
        pages.sort(key=relevance, reverse=True)
        for page in [p for p in pages if relevance(p) >= 3][:cap(source, kind, must.get(source, False))]:
            chosen.append({"file": 3 if kind in BLOG_KINDS else 2, "source": source, "url": page["url"], "date": page["when"],
                           "title": page["name"], "about": page["about"]})
            taken.add(re.sub(r"\W+", "", page["name"].lower()))
    years = collections.Counter()
    with open(forums, encoding="utf-8") as handle:
        posts = sorted(map(json.loads, handle), key=lambda p: (p["forum"] != "Alignment Forum", -p["score"]))
    for post in posts:
        year, key = int(post["date"][:4]), re.sub(r"\W+", "", post["title"].lower())
        about_ai = post["forum"] == "Alignment Forum" or any(FORUM_TAGS.search(t) for t in post["tags"])
        limit = FORUM_PER_YEAR.get(year, 0) * (1.35 if post["forum"] == "LessWrong" else 1)
        if key in taken or not about_ai or years[year] >= limit:
            continue
        years[year] += 1
        taken.add(key)
        chosen.append({"file": 3, "source": post["forum"], "url": post["url"], "date": post["date"][:7], "title": post["title"],
                       "about": post["summary"], "authors": post["authors"]})
    with open(output, "w", encoding="utf-8") as handle:
        for number, record in enumerate(chosen, 1):
            handle.write(json.dumps({"id": f"p{number}", **record}, ensure_ascii=False) + "\n")
    split = collections.Counter(r["file"] for r in chosen)
    print(f"{split[2]} lab pages from {len({r['source'] for r in chosen if r['file'] == 2})} labs, {split[3]} blog posts")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3:])
