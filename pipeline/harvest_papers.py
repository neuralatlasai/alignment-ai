"""Collect 2026 alignment papers from the arXiv API, then add affiliations from OpenAlex.

Usage: python harvest_papers.py OUTPUT.jsonl [PHRASE ...]
With PHRASE arguments, only those searches from topics.json are run.
"""
import json
import pathlib
import re
import sys
import time
import urllib.parse
import xml.etree.ElementTree as ET

from web import fetch

HERE = pathlib.Path(__file__).parent
ATOM = {"a": "http://www.w3.org/2005/Atom", "o": "http://a9.com/-/spec/opensearch/1.1/"}
WINDOW = "submittedDate:[202601010000 TO 202612312359]"
PER_QUERY = 200
ARXIV_GAP = 3.5  # arXiv asks API clients to wait three seconds between calls
COOL_DOWN = 20


def search_arxiv(phrase):
    query = urllib.parse.urlencode({
        "search_query": f"abs:{phrase} AND {WINDOW}",
        "max_results": PER_QUERY, "sortBy": "relevance",
    })
    reply = fetch(f"https://export.arxiv.org/api/query?{query}", timeout=60, gap=ARXIV_GAP, tries=1,
                  limit=20_000_000)
    if reply.status != 200:
        raise RuntimeError(f"arXiv returned {reply.status}")
    root = ET.fromstring(reply.body)
    total = int(root.findtext("o:totalResults", "0", ATOM))
    return total, [parse_entry(e) for e in root.findall("a:entry", ATOM)]


def parse_entry(entry):
    text = lambda tag: " ".join((entry.findtext(f"a:{tag}", "", ATOM)).split())
    return {
        "id": re.sub(r"v\d+$", "", text("id").rsplit("/", 1)[-1]),
        "title": text("title"), "abstract": text("summary"), "date": text("published")[:10],
        "authors": [a.findtext("a:name", "", ATOM) for a in entry.findall("a:author", ATOM)],
    }


def add_affiliations(papers):
    """Attach raw affiliation strings and citation counts, 50 papers per request."""
    ids = list(papers)
    for start in range(0, len(ids), 50):
        batch = ids[start:start + 50]
        query = urllib.parse.urlencode({
            "filter": "doi:" + "|".join(f"https://doi.org/10.48550/arxiv.{i}" for i in batch),
            "per-page": 100, "select": "doi,authorships,cited_by_count",
        })
        reply = fetch(f"https://api.openalex.org/works?{query}", timeout=60, gap=0.4, tries=5, limit=40_000_000)
        if reply.status != 200:
            print(f"openalex batch {start} failed: {reply.status}", flush=True)
            continue
        for work in json.loads(reply.body)["results"]:
            paper = papers.get(work["doi"].rsplit("arxiv.", 1)[-1])
            if paper is None:
                continue
            names = {i["display_name"] for a in work["authorships"] for i in a["institutions"]}
            names |= {s for a in work["authorships"] for s in a.get("raw_affiliation_strings") or []}
            paper["affiliations"] = sorted(set(paper.get("affiliations", [])) | names)
            paper["citations"] = max(paper.get("citations", 0), work["cited_by_count"])


def main(output, only=()):
    topics = json.loads((HERE / "topics.json").read_text(encoding="utf-8"))
    queue = [(t["id"], phrase, 1) for t in topics for phrase in t["arxiv"] if not only or phrase in only]
    papers = {}
    while queue:
        topic, phrase, attempt = queue.pop(0)
        try:
            _, found = search_arxiv(phrase)
        except (RuntimeError, ET.ParseError) as error:
            print(f"attempt {attempt} failed {phrase}: {error}", flush=True)
            if attempt < 4:  # let the rate limit cool down, then try again after the others
                queue.append((topic, phrase, attempt + 1))
                time.sleep(COOL_DOWN)
            continue
        for position, paper in enumerate(found):
            papers.setdefault(paper["id"], {**paper, "hits": []})["hits"].append([topic, phrase, position])
        print(f"{time.strftime('%H:%M:%S')} {len(queue)} queries left, {len(papers)} papers", flush=True)
    add_affiliations(papers)
    with open(output, "w", encoding="utf-8") as handle:
        for paper in papers.values():
            handle.write(json.dumps(paper, ensure_ascii=False) + "\n")
    known = sum(bool(p.get("affiliations")) for p in papers.values())
    print(f"DONE {len(papers)} papers, {known} with affiliations", flush=True)


if __name__ == "__main__":
    main(sys.argv[1], set(sys.argv[2:]))
