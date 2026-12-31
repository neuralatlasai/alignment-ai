"""The ranked roster of labs and universities, and matching of affiliation text against it."""
import csv
import pathlib
import re
from collections import namedtuple

HERE = pathlib.Path(__file__).parent
Entry = namedtuple("Entry", "rank name kind must pattern")

# Names that contain a roster name but belong to a different institution.
LOOKALIKE_BEFORE = "".join(f"(?<!{word} )" for word in ("Chinese", "City", "IT", "Baptist", "Polytechnic", "West"))


def _alias_pattern(alias):
    body = re.escape(alias)
    if alias.startswith(("University of", "Hong Kong University")):
        body = LOOKALIKE_BEFORE + body
    if alias.endswith("University"):
        body += r"(?! of )"
    return rf"(?<!\w){body}(?!\w)"


def load():
    entries = []
    with open(HERE / "roster.csv", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            pattern = re.compile("|".join(_alias_pattern(a) for a in row["aliases"].split(";") if a))
            entries.append(Entry(int(row["rank"]), row["name"], row["kind"], row["must"] == "must", pattern))
    return entries


def match(affiliations, entries):
    """Roster entries named in a list of affiliation strings, best rank first."""
    texts = [t for t in affiliations if not ("Northeastern University" in t and re.search("China|Shenyang", t))]
    found = [e for e in entries if any(e.pattern.search(t) for t in texts)]
    names = {e.name for e in found}
    if "Google DeepMind" in names:  # DeepMind papers also match the plain "Google" alias
        found = [e for e in found if e.name != "Google Research"]
    return found
