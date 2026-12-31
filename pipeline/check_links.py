"""Open every candidate page: confirm it is live and read its title, summary and publish date.

Usage: python check_links.py CANDIDATES.jsonl CHECKED.jsonl
"""
import json
import random
import re
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed

from lxml import etree, html

from web import allowed, fetch

DATE = re.compile(r"(20[12]\d)-(\d\d)(?:-(\d\d))?")
MONTHS = "january february march april may june july august september october november december".split()
WRITTEN = re.compile(r"\b(" + "|".join(m[:3] + r"[a-z]*\.?" for m in MONTHS) + r")\s+(?:(\d{1,2})(?:st|nd|rd|th)?,?\s+)?(20[12]\d)\b", re.I)
DAY_FIRST = re.compile(r"\b\d{1,2}\s+(" + "|".join(m[:3] + r"[a-z]*\.?" for m in MONTHS) + r"),?\s+(20[12]\d)\b", re.I)
JSON_DATE = re.compile(r'"(?:datePublished|publishedAt|publishedOn|published_at|publishDate|publicationDate|post_date)"\s*:\s*"([^"]{8,40})"')
UPDATED = re.compile(r"(?:updated|modified|revised|reviewed|accessed)\W*(?:on|at)?\W*(?:\d{1,2}(?:st|nd|rd|th)?\s*)?$", re.I)
SOFT_404 = re.compile(r"page (?:not|can.?t be) found|^404\b|not found$|^just a moment|access denied|attention required", re.I)


def clean(text):
    return " ".join((text or "").split())


def to_month(text):
    """Normalise any date text to YYYY-MM, or return an empty string."""
    text = text or ""
    if found := DATE.search(text):
        return f"{found[1]}-{found[2]}" if 1 <= int(found[2]) <= 12 else ""
    written, day_first = WRITTEN.search(text), DAY_FIRST.search(text)
    if written or day_first:
        name, year = (day_first[1], day_first[2]) if day_first else (written[1], written[3])
        month = next(i for i, full in enumerate(MONTHS, 1) if full.startswith(name[:3].lower()))
        return f"{year}-{month:02d}"
    return ""


def meta(page, *names):
    for name in names:
        for value in page.xpath("//meta[@property=$n or @name=$n or @itemprop=$n]/@content", n=name):
            if clean(value):
                return clean(value)
    return ""


def publish_date(page, raw, heading):
    """The publish month, only when the page states it: in its metadata, or in view right beside the title.

    Dates found elsewhere on a page often belong to a related post or to the day the site was rebuilt.
    """
    stated = to_month(meta(page, "article:published_time", "citation_publication_date", "citation_date", "datePublished",
                           "date", "dc.date", "DC.date.issued", "publish_date", "parsely-pub-date"))
    stated = stated or next(filter(None, map(to_month, JSON_DATE.findall(raw)[:1])), "")
    return beside_title(page, heading) or stated


def beside_title(page, heading):
    root = page if page.body is None else page.body
    text = clean(" ".join(root.itertext()))
    place = text.find(heading) if heading else -1
    if place < 0:
        return ""
    after = text[place + len(heading):][:350]
    before = text[max(0, place - 120):place]
    return first_date(after) or first_date(before)


def first_date(text):
    """The first written date in a stretch of text, skipping "updated on" dates."""
    for pattern in (WRITTEN, DAY_FIRST, DATE):
        for found in pattern.finditer(text):
            if not UPDATED.search(text[:found.start()]):
                return to_month(found[0])
    return ""


def read_page(reply):
    raw = reply.body.decode("utf-8", "replace")
    try:
        page = html.fromstring(raw.encode("utf-8"), parser=html.HTMLParser(encoding="utf-8"))
    except (etree.ParserError, ValueError):
        return {}
    for node in page.xpath("//script[not(@type='application/ld+json')]|//style|//nav|//footer|//noscript"):
        node.drop_tree()
    heading = clean(" ".join(n.text_content() for n in page.xpath("(//h1)[1]")))
    title = meta(page, "og:title", "citation_title", "twitter:title") or clean(page.findtext(".//title")) or heading
    paragraphs = [clean(p.text_content()) for p in page.xpath("//p")]
    body = " ".join(p for p in paragraphs if len(p) > 70)[:900]
    return {"title": title, "heading": heading, "summary": meta(page, "og:description", "description")[:500],
            "text": body, "date": publish_date(page, raw, heading)}


def check(record):
    url = record["url"]
    if not allowed(url):
        return {**record, "status": -1, "note": "robots.txt refuses"}
    reply = fetch(url, timeout=20, gap=0.45, tries=2)
    result = {**record, "status": reply.status, "final": reply.url}
    if reply.status != 200:
        return result
    if "pdf" in reply.type or reply.body[:5] == b"%PDF-":
        return {**result, "pdf": True}
    if "html" in reply.type:
        page = read_page(reply)
        page["feed_date"] = to_month(record.get("date", ""))
        page["anchor"] = record.get("title", "")
        result.update(page)
        if SOFT_404.search(result.get("title", "")):
            result["status"] = 404
    return result


def main(source, target):
    with open(source, encoding="utf-8") as handle:
        records = [json.loads(line) for line in handle]
    random.Random(0).shuffle(records)  # spread hosts out so no thread waits on another's site
    tally = {}
    with open(target, "w", encoding="utf-8") as handle, ThreadPoolExecutor(64) as pool:
        futures = {pool.submit(check, record): record for record in records}
        for count, future in enumerate(as_completed(futures), 1):
            try:
                result = future.result()
            except Exception as error:  # keep going; the record is reported as unreadable
                result = {**futures[future], "status": 0, "note": f"{type(error).__name__}: {error}"}
            tally[result["status"]] = tally.get(result["status"], 0) + 1
            handle.write(json.dumps(result, ensure_ascii=False) + "\n")
            if count % 250 == 0:
                handle.flush()
                print(count, tally, flush=True)
    print("DONE", len(records), tally, flush=True)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
