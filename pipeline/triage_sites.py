"""Reduce raw site harvests to pages plausibly about alignment, one record per page.

Usage: python triage_sites.py OUTPUT.jsonl RAW.jsonl [RAW.jsonl ...]
"""
import collections
import json
import re
import sys
import urllib.parse

from harvest_sites import ALIGNMENT

# General companies write about many kinds of safety, so their pages need an AI-specific phrase.
STRICT = re.compile(
    r"(?:ai|model|llm|agents?|agentic|frontier|genai|agi)[-_ ](?:safety|risk|welfare|control|deception|governance)"
    r"|safety[-_ ](?:align|eval|framework|case|bench|guard|research|of[-_ ](?:ai|llm|large)|and[-_ ]align|classif|report)"
    r"|safe[-_ ](?:ai|agi|superintell|agents?|rlhf)|(?:ai|llm|model|value|safety|language|human|pluralistic|deliberative|cultural)[-_ ]align"
    r"|align(?:ing|ment)[-_ ](?:of|ai|llm|language|large|models?|research|faking|science|audit|team|with[-_ ]human|with[-_ ]values|for)"
    r"|misalign|superalign|interpretab|mechanistic|sparse[-_ ]auto|monosemantic|reward[-_ ]?(?:hack|model|tamper|bench)"
    r"|specification[-_ ]gaming|rlhf|rlaif|human[-_ ]feedback|preference[-_ ](?:optim|learn|tun|align)|\bdpo\b|scalable[-_ ]oversight"
    r"|weak[-_ ]to[-_ ]strong|constitutional|model[-_ ]spec\b|sycophan|truthful|honesty|decepti|scheming|sandbag|sabotage"
    r"|chain[-_ ]of[-_ ]thought|cot[-_ ]monitor|corrigib|loss[-_ ]of[-_ ]control|jailbreak|red[-_ ]?team|guardrail|prompt[-_ ]injection"
    r"|unlearning|misuse|cbrn|preparedness|responsible[-_ ](?:scaling|ai)|dangerous[-_ ]capab|trustworthy[-_ ](?:ai|llm|ml)"
    r"|superintelligen|existential[-_ ]risk|subliminal|sleeper[-_ ]agent|data[-_ ]poison|persona[-_ ]vector|catastrophic[-_ ]risk"
    r"|biosecur|bioweapon|human[-_ ]values|cooperative[-_ ]ai|frontier[-_ ](?:safety|model[-_ ]forum|red|compliance)|system[-_ ]card"
    r"|llama[-_ ]?guard|shieldgemma|nemo[-_ ]guard|granite[-_ ]guardian|over[-_ ]?refusal|adversarial[-_ ](?:robust|attack|prompt)", re.I)
LOCALE = re.compile(r"^/(?:intl/)?(?!(?:en|us|uk|ai|ml|cs|io)\b)[a-z]{2}(?:[-_][a-z]{2,4})?/", re.I)
SKIP = re.compile(
    r"bloomberg\.com/(?!company)|capitalone\.com/(?!tech)|community\.intel\.com/t|/about-aws/|/cars?/|/marketplace/|/forums?/"
    r"|/sprints/|/docs/|/event-recordings/|/press/|/fellows?/|safe\.ai/share/|/podcasts?/|/translation/|/what-is/|/glossary/"
    r"|(?:enkryptai\.com|mindgard\.ai)/(?:resources|company|disclosures)/|/downloads/|/seminars/|/curriculum/|/tracks/|/streams?/"
    r"|/solutions/|/industries/|safer-ai\.org/about/|/resident/|huggingface\.co/(?!blog)|/career-reviews/|ellis\.eu/publication"
    r"|elicitation-detail|/products?/|/demos?/|neuronpedia\.org/(?!blog)|/transcripts?/|/speakers?/|/programs?/|/apply", re.I)
# Sections that are alignment work from end to end, whatever the page slug says.
ALWAYS = re.compile(
    r"//(?:alignment\.anthropic\.com|transformer-circuits\.pub|red\.anthropic\.com|alignment\.openai\.com)/."
    r"|anthropic\.com/research/(?!team)|openai\.com/safety-alignment/.|deepmindsafetyresearch\.medium\.com/."
    r"|aisi\.gov\.uk/(?:blog|research|work)/.|alignmentproject\.aisi\.gov\.uk/.|blog\.eleuther\.ai/(?!tags|categories|archive|authors)."
    r"|internationalaisafetyreport\.org/publication", re.I)
OWN_FIELD = {"alignment", "community", "researcher", "writer"}  # these sites are mostly about AI safety
SMALL_SITE = 220
FEW_PAGES = 15  # a lab this thin gets the broader vocabulary, so it is not lost


def words(record):
    return urllib.parse.unquote(urllib.parse.urlsplit(record["url"]).path) + " " + record.get("title", "")


def main(output, sources):
    pages = {}
    for source in sources:
        with open(source, encoding="utf-8") as handle:
            for record in map(json.loads, handle):
                kept = pages.setdefault(record["url"].rstrip("/").lower(), record)
                for key in ("title", "date", "lastmod"):
                    if record.get(key) and not kept.get(key):
                        kept[key] = record[key]
    by_source = collections.defaultdict(list)
    for record in pages.values():
        path = urllib.parse.urlsplit(record["url"]).path
        if not LOCALE.match(path) and not SKIP.search(record["url"]):
            by_source[record["source"]].append(record)
    kept = []
    for records in by_source.values():
        own_field = records[0]["kind"] in OWN_FIELD
        if own_field and records[0]["kind"] == "alignment" and len(records) <= SMALL_SITE:
            kept += records
        else:
            wanted = [r for r in records if STRICT.search(words(r)) or ALWAYS.search(r["url"])]
            if own_field or len(wanted) < FEW_PAGES:
                wanted = [r for r in records if ALIGNMENT.search(words(r)) or ALWAYS.search(r["url"])]
            kept += wanted
    with open(output, "w", encoding="utf-8") as handle:
        for record in kept:
            handle.write(json.dumps(record, ensure_ascii=False) + "\n")
    sizes = collections.Counter(r["source"] for r in kept)
    print(f"{len(pages)} pages, {len(kept)} kept from {len(sizes)} sources")
    print("; ".join(f"{s}={n}" for s, n in sizes.most_common(45)))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2:])
