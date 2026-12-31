"""Read author affiliations from arXiv's HTML pages for papers OpenAlex could not place.

Usage: python read_affiliations.py PAPERS.jsonl IDS.txt   (updates PAPERS.jsonl when it finishes)
"""
import json
import sys

from lxml import etree, html

from roster import load, match
from web import fetch

CRAWL_DELAY = 15  # seconds, from arxiv.org/robots.txt


def author_block(paper_id):
    reply = fetch(f"https://arxiv.org/html/{paper_id}", timeout=40, gap=CRAWL_DELAY, tries=1, limit=12_000_000)
    if reply.status != 200:
        return ""
    try:
        page = html.fromstring(reply.body)
    except (etree.ParserError, ValueError):
        return ""
    blocks = page.xpath("//div[contains(@class,'ltx_authors')]")
    if blocks:
        return " ".join(" ".join(b.itertext()) for b in blocks)[:6000]
    text = " ".join(" ".join(page.itertext()).split())
    return text[:text.find("Abstract") if 0 < text.find("Abstract") < 6000 else 1500]


def main(papers_path, ids_path):
    entries = load()
    with open(ids_path, encoding="utf-8") as handle:
        ids = handle.read().split()
    found = {}
    for number, paper_id in enumerate(ids, 1):
        text = " ".join(author_block(paper_id).split())
        names = [e.name for e in match([text], entries)]
        if text:
            found[paper_id] = text
        print(number, paper_id, names or ("no roster match" if text else "no HTML version"), flush=True)
        with open(f"{ids_path}.found.json", "w", encoding="utf-8") as handle:
            json.dump(found, handle, ensure_ascii=False)
    with open(papers_path, encoding="utf-8") as handle:
        papers = [json.loads(line) for line in handle]
    for paper in papers:
        if paper["id"] in found:
            paper["affiliations"] = [found[paper["id"]]]
    with open(papers_path, "w", encoding="utf-8") as handle:
        for paper in papers:
            handle.write(json.dumps(paper, ensure_ascii=False) + "\n")
    print("DONE", len(found), "author blocks read", flush=True)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
