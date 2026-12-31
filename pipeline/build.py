"""Build the three files in alignment/ from links.csv.

One sort rule everywhere: topic order, then source rank, then newest first.
Usage: python build.py
"""
import collections
import csv
import json
import pathlib

HERE = pathlib.Path(__file__).parent
OUT = HERE.parent / "alignment"
FILES = {
    1: ("1-research-papers-2026.md", "AI alignment research papers, 2026",
        "Papers first published in 2026 by the 50 universities and the labs most active in AI alignment."),
    2: ("2-company-and-lab-links.md", "AI alignment pages from labs and companies",
        "Exact links to alignment and safety work on each lab's own site."),
    3: ("3-blogs.md", "AI alignment blogs",
        "Posts by researchers, university groups and the alignment community."),
}


def ranks():
    """Source name -> position, labs and universities first, then blogs."""
    names = []
    for table in ("roster.csv", "blogs.csv"):
        with open(HERE / table, encoding="utf-8") as handle:
            names += [row["name"] for row in csv.DictReader(handle)]
    return {name: place for place, name in enumerate(names)}


def newest_first(date):
    return -int(date.replace("-", "")) if date else 0


def anchor(heading):
    kept = "".join(c for c in heading.lower() if c.isalnum() or c in " -")
    return kept.replace(" ", "-")


def entry(link):
    parts = [f"- [{link['headline']}]({link['url']})", link["source"]] + ([link["date"]] if link["date"] else [])
    return " | ".join(parts)


def render(number, links, topics, place):
    _, title, about = FILES[number]
    by_topic = collections.defaultdict(list)
    for link in links:
        by_topic[int(link["topic"])].append(link)
    headings = {t["id"]: f"{t['id']}. {t['name']}" for t in topics if by_topic[t["id"]]}
    lines = [f"# {title}", "", f"{about} {len(links):,} links, sorted by topic, then source, then newest first.", "", "## Topics", ""]
    lines += [f"- [{h}](#{anchor(h)}) ({len(by_topic[t])})" for t, h in headings.items()]
    for topic, heading in headings.items():
        lines += ["", f"## {heading}", ""]
        lines += [entry(link) for link in sorted(by_topic[topic], key=lambda x: (
            place[x["rank_as"]], newest_first(x["date"]), x["headline"].lower()))]
    if number == 2:
        lines += coverage(links, place)
    return "\n".join(lines) + "\n"


def coverage(links, place):
    counts = collections.Counter(link["rank_as"] for link in links)
    lines = ["", "## Labs covered", "", f"{len(counts)} labs and organizations, in the order used above.", "",
             "| Lab | Links |", "| --- | --- |"]
    return lines + [f"| {name} | {counts[name]} |" for name in sorted(counts, key=place.get)]


def main():
    topics = json.loads((HERE / "topics.json").read_text(encoding="utf-8"))
    with open(HERE / "links.csv", encoding="utf-8", newline="") as handle:
        links = list(csv.DictReader(handle))
    place = ranks()
    OUT.mkdir(exist_ok=True)
    for number, (name, *_) in FILES.items():
        mine = [link for link in links if link["file"] == str(number)]
        (OUT / name).write_text(render(number, mine, topics, place), encoding="utf-8", newline="\n")
        print(f"{name}: {len(mine)} links")


if __name__ == "__main__":
    main()
