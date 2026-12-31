"""Find candidate alignment pages on every lab, university and author site.

Reads roster.csv and blogs.csv, then walks each site's own sitemaps, feeds and index pages.
Usage: python harvest_sites.py OUTPUT.jsonl [SITE ...]
With SITE arguments, only those roster sites are visited.
"""
import csv
import json
import pathlib
import re
import sys
import time
import urllib.parse
from concurrent.futures import ThreadPoolExecutor, as_completed

from lxml import etree, html

from web import allowed, fetch, robots

HERE = pathlib.Path(__file__).parent
SECONDS_PER_SITE = 75
MAX_SITEMAPS = 45

SITEMAPS = ["/sitemap.xml", "/sitemap_index.xml", "/sitemap-index.xml", "/wp-sitemap.xml"]
FEEDS = ["/feed", "/rss.xml", "/feed.xml", "/atom.xml", "/index.xml", "/blog/rss.xml", "/blog/feed", "/news/rss.xml"]
INDEXES = ["", "/blog", "/research", "/publications", "/news", "/posts", "/papers", "/safety", "/writing", "/insights"]

# Large sites publish thousands of unrelated pages, so start from their research sections.
START = {
    "microsoft.com": ["www.microsoft.com/en-us/research"],
    "aws.amazon.com": ["aws.amazon.com/blogs/machine-learning"],
    "developer.nvidia.com": ["developer.nvidia.com/blog"],
    "salesforce.com": ["www.salesforce.com/blog"],
    "cisco.com": ["blogs.cisco.com"],
    "huggingface.co": ["huggingface.co/blog"],
    "bloomberg.com": ["www.bloomberg.com/company"],
    "intel.com": ["community.intel.com"],
    "linkedin.com": ["www.linkedin.com/blog/engineering"],
}

# Labs whose research section is worth reading in full, not only pages with a keyword in the address.
READ_FULLY = {"anthropic.com", "alignment.anthropic.com", "transformer-circuits.pub", "red.anthropic.com", "openai.com",
              "alignment.openai.com", "deepmind.google", "deepmindsafetyresearch.medium.com", "aisi.gov.uk",
              "alignmentproject.aisi.gov.uk", "thinkingmachines.ai", "goodfire.ai", "x.ai", "ssi.inc", "eleuther.ai",
              "blog.eleuther.ai", "allenai.org", "epoch.ai", "mistral.ai", "microsoft.ai", "internationalaisafetyreport.org"}

ALIGNMENT = re.compile(
    r"align(?:ed|ment|ing)|misalign|superalign|(?:ai|model|llm|agent|frontier)[-_ ]safety|safety|interpretab|mechanistic"
    r"|sparse[-_ ]auto|monosemantic|reward[-_ ]?(?:hack|model|tamper)|specification[-_ ]gaming|rlhf|human[-_ ]feedback"
    r"|preference[-_ ](?:optim|learn|tun)|\bdpo\b|oversight|weak[-_ ]to[-_ ]strong|constitution|model[-_ ]spec|honest"
    r"|sycophan|truthful|decept|scheming|sandbag|sabotage|chain[-_ ]of[-_ ]thought|faithful|corrigib|loss[-_ ]of[-_ ]control"
    r"|jailbreak|red[-_ ]?team|guardrail|prompt[-_ ]injection|unlearn|misuse|cbrn|preparedness|responsible[-_ ]scaling"
    r"|dangerous[-_ ]capab|responsible[-_ ]ai|trustworthy[-_ ]ai|superintelligen|existential|(?:ai|model)[-_ ]welfare"
    r"|adversarial|subliminal|backdoor|sleeper[-_ ]agent|poison|persona(?!l)|catastrophic|rogue|bioweapon|biosecur"
    r"|human[-_ ]values|pluralis|ai[-_ ]control|cooperative[-_ ]ai|refusal", re.I)
JUNK = re.compile(
    r"/(?:tag|tags|category|categories|author|authors|topic|topics|page|careers?|jobs?|events?|people|team|privacy|terms"
    r"|legal|login|signup|contact|press-kit|search|wp-content|wp-json|cart|podcast-episodes?|webinars?)(?:/|$)"
    r"|\.(?:png|jpe?g|gif|svg|webp|mp4|css|js|zip|ico)(?:$|\?)|[?&](?:page|replytocom|share|utm_)"
    r"|/(?:de|fr|es|ja|jp|ko|kr|zh|zh-cn|zh-tw|pt|pt-br|it|ru|ar|id|vi|th|tr|nl|pl)(?:-[a-z]{2})?/", re.I)
SECTION = re.compile(r"blog|post|research|news|publication|article|paper|insight|report|writing|index|page", re.I)
PARSER = etree.XMLParser(recover=True, resolve_entities=False, no_network=True, huge_tree=True)


def tag(node):
    return etree.QName(node).localname if isinstance(node.tag, str) else ""


def child_text(node, *names):
    for child in node:
        if tag(child) in names:
            return (child.text or child.get("href") or "").strip()
    return ""


def parse_xml(body):
    try:
        return etree.fromstring(body, PARSER)
    except (etree.XMLSyntaxError, ValueError):
        return None


def walk_sitemaps(start, queue, deadline):
    """Yield (url, lastmod) from a site's sitemaps, research-looking children first."""
    seen = set()
    while queue and len(seen) < MAX_SITEMAPS and time.monotonic() < deadline:
        address = queue.pop(0)
        if address in seen:
            continue
        seen.add(address)
        reply = fetch(address, timeout=25, tries=1, limit=40_000_000)
        root = parse_xml(reply.body) if reply.status == 200 else None
        if root is None:
            continue
        children = [child_text(n, "loc") for n in root if tag(n) == "sitemap"]
        children = [c for c in children if c and not JUNK.search(c)]
        queue[:0] = sorted(children, key=lambda c: (not SECTION.search(c), ), reverse=False)
        for node in root:
            if tag(node) == "url":
                yield child_text(node, "loc"), child_text(node, "lastmod")[:10]


def read_feed(address):
    reply = fetch(address, timeout=20, tries=1, limit=15_000_000)
    root = parse_xml(reply.body) if reply.status == 200 and b"<" in reply.body[:200] else None
    if root is None or tag(root) not in ("rss", "feed", "RDF"):
        return []
    items = []
    for node in root.iter():
        if tag(node) in ("item", "entry"):
            link = child_text(node, "link") or next((c.get("href", "") for c in node if tag(c) == "link"), "")
            items.append((link, child_text(node, "title"), child_text(node, "pubDate", "published", "updated", "date")))
    return items


def read_index(address):
    reply = fetch(address, timeout=20, tries=1, limit=6_000_000)
    if reply.status != 200 or "html" not in reply.type:
        return []
    try:
        page = html.fromstring(reply.body, base_url=reply.url)
        page.make_links_absolute(reply.url)
    except (etree.ParserError, ValueError):
        return []
    return [(a.get("href"), " ".join(a.text_content().split())[:200]) for a in page.iter("a") if a.get("href")]


def same_site(url, host):
    root = host.removeprefix("www.")
    other = urllib.parse.urlsplit(url).netloc.removeprefix("www.")
    return other == root or other.endswith("." + root)


def harvest(source, kind, site):
    """Return {url: record} for one site."""
    deadline = time.monotonic() + SECONDS_PER_SITE
    host = site.split("/")[0]
    base = f"https://{site}"
    everything = kind in ("alignment", "community", "researcher", "writer") or site in READ_FULLY
    found = {}

    def add(url, title="", date="", lastmod="", via=""):
        url = (url or "").split("#")[0].strip()
        if not url.startswith("http") or not same_site(url, host) or JUNK.search(url):
            return
        path = urllib.parse.urlsplit(url).path
        if len(path) < 2 or not (everything or ALIGNMENT.search(path) or ALIGNMENT.search(title)):
            return
        record = found.setdefault(url.rstrip("/"), {"source": source, "kind": kind, "url": url, "via": via})
        for key, value in (("title", title), ("date", date), ("lastmod", lastmod)):
            if value and not record.get(key):
                record[key] = value

    if not allowed(base):
        return found, "robots.txt refuses"
    home = fetch(base, timeout=20, tries=2)
    moved = urllib.parse.urlsplit(home.url).netloc
    if home.status == 200 and not same_site(home.url, host):  # the lab changed its domain
        host, base = moved, f"https://{moved}"
    listed, usual = list(robots(host).site_maps() or []), [base + p for p in SITEMAPS]
    maps = usual + listed if "/" in site else listed + usual  # a section's own sitemap beats the whole site's
    for path in FEEDS:
        if time.monotonic() < deadline:
            for link, title, date in read_feed(base + path):
                add(link, title, date, via="feed")
    for path in INDEXES:
        if time.monotonic() < deadline:
            for link, text in read_index(base + path):
                add(link, text, via="index")
    for link, lastmod in walk_sitemaps(base, maps, deadline):
        add(link, lastmod=lastmod, via="sitemap")
    return found, f"home {home.status} {base}"


def sites():
    with open(HERE / "roster.csv", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            if row["kind"] != "university":
                for domain in filter(None, row["domains"].split(";")):
                    for site in START.get(domain, [domain]):
                        yield row["name"], row["kind"], site
    with open(HERE / "blogs.csv", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            if "GraphQL" not in row["kind"] and row["name"] not in ("Alignment Forum", "LessWrong", "EA Forum"):
                yield row["name"], row["kind"], row["home"].split("://")[1]


def main(output, only=()):
    jobs = [job for job in sites() if not only or job[2] in only]
    total = 0
    with open(output, "w", encoding="utf-8") as handle, ThreadPoolExecutor(48) as pool:
        futures = {pool.submit(harvest, *job): job for job in jobs}
        for future in as_completed(futures):
            source, _, site = futures[future]
            try:
                found, note = future.result()
            except Exception as error:  # one broken site must not stop the other 300
                found, note = {}, f"{type(error).__name__}: {error}"
            total += len(found)
            print(f"{len(found):5d}  {source}  {site}  {note}", flush=True)
            for record in found.values():
                handle.write(json.dumps(record, ensure_ascii=False) + "\n")
    print(f"DONE {total} candidates from {len(jobs)} sites", flush=True)


if __name__ == "__main__":
    main(sys.argv[1], set(sys.argv[2:]))
