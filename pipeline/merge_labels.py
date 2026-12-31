"""Join labeled topics and headlines with their link records into links.csv, the data behind the three files.

Usage: python merge_labels.py RECORDS_DIR LABELS_DIR
RECORDS_DIR holds *.records.jsonl (one link per line, with an id); LABELS_DIR holds *.tsv (id, topic, headline).
"""
import collections
import csv
import json
import pathlib
import re
import sys
import urllib.parse

from build import ranks

HERE = pathlib.Path(__file__).parent
FIELDS = ["file", "topic", "headline", "url", "source", "rank_as", "date", "title", "checked"]
FORUMS = {"Alignment Forum", "LessWrong", "EA Forum"}
ARXIV = re.compile(r"arxiv\.org/(?:abs|pdf|html)/((\d\d)(\d\d)\.\d{4,5})")
TRACKING = re.compile(r"[?&](?:utm_[^&#]*|source=[^&#]*|gi=[^&#]*|amp=[^&#]*)")
URL_DATE = re.compile(r"(?<!\d)(20[12]\d)[-/](0[1-9]|1[0-2])(?!\d)")
LAST_MONTH = "2026-12"
SHOWN_SOURCES = 3
KEEP_IN_LAB_FILE = 2  # a lab with fewer other links than this keeps its arXiv papers in the lab file


def bare(url):
    """One key per page. The query stays, because on some sites (OpenReview) it is what names the page."""
    return re.sub(r"^https?://(?:www\.)?|#.*$", "", url).rstrip("/").lower()


def same_text(text):
    return re.sub(r"\W+", "", (text or "").lower())


def final_url(record):
    """The address after redirects, or None when the page now just lands on a home page."""
    url, final = record["url"], record.get("final") or record["url"]
    before, after = urllib.parse.urlsplit(url), urllib.parse.urlsplit(final)
    if len(before.path) > 1 and after.path in ("", "/") and not after.query:
        return None
    if re.search(r"wp-signup|/login|/signin|/challenge", final):
        return url
    if found := ARXIV.search(final):
        return f"https://arxiv.org/abs/{found[1]}"
    return TRACKING.sub("", final).replace(":443/", "/")


def read_records(folder):
    records = {}
    for path in sorted(folder.glob("*.records.jsonl")):
        with open(path, encoding="utf-8") as handle:
            for record in map(json.loads, handle):
                records[record["id"]] = record
    return records


def read_labels(folder):
    labels = {}
    for path in sorted(folder.glob("*.tsv")):
        for line in path.read_text(encoding="utf-8").splitlines():
            parts = line.split("\t")
            if len(parts) >= 3 and parts[1].strip().isdigit() and int(parts[1]) > 0:
                labels[parts[0].strip()] = (int(parts[1]), " ".join(parts[2].split()))
    return labels


def as_link(record, topic, headline, place):
    source = record["source"]
    if isinstance(source, list):  # a paper: show its institutions, best ranked first
        names = sorted(source, key=place.get)[:SHOWN_SOURCES]
        shown, rank_as = ", ".join(names), names[0]
    elif source in FORUMS and record.get("authors"):
        shown, rank_as = f"{source}, {record['authors'][0].replace('|', ' ').replace(',', '')}", source
    else:
        shown = rank_as = source
    return {"id": record["id"], "file": record["file"], "topic": topic, "headline": headline, "source": shown, "rank_as": rank_as,
            "date": record.get("date") or "", "title": re.sub(r"[ -][0-9a-f]{10,12}$", "", record["title"]), "checked": record.get("checked", "live")}


def main(records_dir, labels_dir):
    place = ranks()
    records, labels = read_records(pathlib.Path(records_dir)), read_labels(pathlib.Path(labels_dir))
    found, dropped = [], collections.Counter()
    for key, (topic, headline) in labels.items():
        record = records.get(key)
        if record is None:
            dropped["label without a record"] += 1
        elif (url := final_url(record)) is None:
            dropped["redirects to a home page"] += 1
        else:
            found.append({**as_link(record, topic, headline, place), "url": url})
    settle_arxiv(found)
    links = first_of_each(found, dropped)
    dropped["doubtful date removed, link kept"] = settle_dates(links)
    links.sort(key=lambda x: (x["file"], x["topic"], place[x["rank_as"]], x["date"], x["headline"]))
    with open(HERE / "links.csv", "w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, FIELDS, extrasaction="ignore", lineterminator="\n")
        writer.writeheader()
        writer.writerows(links)
    print(f"{len(links)} links;", dict(collections.Counter(x["file"] for x in links)), "dropped", dict(dropped))


def first_of_each(found, dropped):
    """One entry per page: a paper beats a lab page, and a lab page beats a forum copy of the same piece."""
    links, seen_url, seen_title = [], set(), set()
    for link in sorted(found, key=lambda x: x["file"]):
        address, title = bare(link["url"]), (link["file"] == 1, same_text(link["title"]))
        if address in seen_url or (len(title[1]) > 18 and title in seen_title):
            dropped["repeat"] += 1
            continue
        seen_url.add(address)
        seen_title.add(title)
        links.append(link)
    return links


def settle_dates(links):
    """Keep only dates we can stand behind.

    A date in the address wins. When one month covers most of a site's pages, that is the day the site was
    rebuilt, not the day each piece was published, so those dates are removed.
    """
    for link in links:
        if found := ARXIV.search(link["url"]):
            link["date"] = f"20{found[2]}-{found[3]}"
        elif found := URL_DATE.search(link["url"]):
            link["date"] = f"{found[1]}-{found[2]}"
        elif link["date"] > LAST_MONTH:
            link["date"] = ""
    months = collections.defaultdict(collections.Counter)
    for link in links:
        if link["date"] and link["file"] != 1:
            months[link["rank_as"]][link["date"]] += 1
    removed = 0
    for link in links:
        seen = months[link["rank_as"]]
        month, count = seen.most_common(1)[0] if seen else ("", 0)
        rebuilt = count >= 6 and count / sum(seen.values()) > 0.35 and link["rank_as"] not in FORUMS
        if rebuilt and link["date"] == month and link["file"] != 1 and not URL_DATE.search(link["url"]):
            link["date"], removed = "", removed + 1
    return removed


def settle_arxiv(links):
    """2026 arXiv papers belong in the paper file, unless a lab has almost nothing else to show."""
    def is_2026_paper(link):
        found = ARXIV.search(link["url"])
        return bool(found) and found[2] == "26"

    own = collections.Counter(x["rank_as"] for x in links if x["file"] == 2 and not is_2026_paper(x))
    for link in links:
        if link["file"] == 2 and is_2026_paper(link) and own[link["rank_as"]] >= KEEP_IN_LAB_FILE:
            link["file"] = 1


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
