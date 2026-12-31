"""Check the finished files against the two eliminating rules and the format rules in CLAUDE.md.

Reads alignment/*.md, the files people open, not the data behind them. Exits 1 if any check fails.
Usage: python gate.py
"""
import collections
import csv
import json
import pathlib
import re
import sys

from build import FILES, OUT, newest_first, ranks

HERE = pathlib.Path(__file__).parent
ENTRY = re.compile(r"^- \[(?P<headline>[^\]]+)\]\((?P<url>https?://[^\s)]+(?:\([^\s)]*\)[^\s)]*)*)\) \| (?P<source>[^|]+?)(?: \| (?P<date>20\d\d-(?:0[1-9]|1[0-2])))?$")
MAX_WORDS = 10


def read(path):
    """Yield (line number, topic number, parsed entry or None) for every link line."""
    topic = None
    for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if heading := re.match(r"^## (?:(\d+)\. )?", line):
            topic = int(heading[1]) if heading[1] else None
        elif topic and line.strip():
            yield number, topic, ENTRY.match(line)


def main():
    place = ranks()
    known = sorted(place, key=len, reverse=True)
    topics = [t["id"] for t in json.loads((HERE / "topics.json").read_text(encoding="utf-8"))]
    problems = collections.defaultdict(list)
    urls, headlines, covered, totals = {}, {}, collections.Counter(), {}

    found = sorted(p.name for p in OUT.iterdir())
    if found != sorted(name for name, *_ in FILES.values()):
        problems["three files only"].append(str(found))

    for number, (name, *_) in FILES.items():
        previous, seen_topics, count = None, [], 0
        for line, topic, match in read(OUT / name):
            where = f"{name}:{line}"
            if not match:
                problems["entry format"].append(where)
                continue
            count += 1
            headline, url, source, date = match["headline"], match["url"], match["source"], match["date"] or ""
            if topic not in seen_topics:
                seen_topics.append(topic)
                previous = None
            first = next((n for n in known if source == n or source.startswith(n + ", ")), None)
            if first is None:
                problems["source in roster"].append(f"{where} {source}")
                continue
            for lab in known:
                if re.search(rf"(?:^|, ){re.escape(lab)}(?:, |$)", source):
                    covered[lab] += 1
            position = (place[first], newest_first(date))
            if previous and position < previous:
                problems["order"].append(f"{where} {source} {date}")
            previous = position
            if len(headline.split()) > MAX_WORDS:
                problems["headline length"].append(f"{where} {headline}")
            address = re.sub(r"^https?://(?:www\.)?", "", url).rstrip("/").lower()
            if address in urls:
                problems["duplicate link"].append(f"{where} and {urls[address]}")
            urls[address] = where
            if headline.lower() in headlines:
                problems["duplicate headline"].append(f"{where} and {headlines[headline.lower()]}: {headline}")
            headlines[headline.lower()] = where
            if number == 1 and not date.startswith("2026"):
                problems["paper year"].append(f"{where} {date}")
        if seen_topics != sorted(seen_topics, key=topics.index):
            problems["topic order"].append(name)
        totals[name] = count

    with open(HERE / "roster.csv", encoding="utf-8") as handle:
        roster = list(csv.DictReader(handle))
    problems["coverage"] += [row["name"] for row in roster if row["must"] == "must" and not covered[row["name"]]]

    for name, count in totals.items():
        print(f"{count:6,}  {name}")
    print(f"{sum(totals.values()):6,}  links in total")
    labs = [r for r in roster if r["kind"] != "university"]
    print(f"{sum(covered[r['name']] > 0 for r in labs)} of {len(labs)} labs and "
          f"{sum(covered[r['name']] > 0 for r in roster if r['kind'] == 'university')} of 50 universities covered\n")
    checks = ["coverage", "order", "topic order", "three files only", "entry format", "source in roster", "headline length",
              "duplicate link", "duplicate headline", "paper year"]
    for check in checks:
        print(f"{'FAIL' if problems[check] else 'pass'}  {check}" + (f" ({len(problems[check])})" if problems[check] else ""))
        for detail in problems[check][:12]:
            print(f"        {detail}")
    return 1 if any(problems.values()) else 0


if __name__ == "__main__":
    sys.exit(main())
