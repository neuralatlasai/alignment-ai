"""Collect the strongest posts from the Alignment Forum, LessWrong and the EA Forum.

Usage: python harvest_forums.py OUTPUT.jsonl
"""
import json
import sys
import urllib.parse

from web import fetch

FIELDS = "title pageUrl postedAt baseScore user{displayName} coauthors{displayName} tags{name} contents{plaintextDescription}"
YEARS = [(f"{y}-01-01", f"{y + 1}-01-01") for y in range(2018, 2027)]
FORUMS = {
    "Alignment Forum": ("https://www.alignmentforum.org/graphql", {"af": True}, 400),
    "LessWrong": ("https://www.lesswrong.com/graphql", {}, 600),
    "EA Forum": ("https://forum.effectivealtruism.org/graphql", {}, 300),
}


def top_posts(endpoint, extra, start, end, limit):
    terms = {"view": "top", "after": start, "before": end, "limit": limit, **extra}
    body = ",".join(f"{k}:{json.dumps(v)}" for k, v in terms.items())
    query = "{posts(input:{terms:{%s}}){results{%s}}}" % (body, FIELDS)
    reply = fetch(f"{endpoint}?{urllib.parse.urlencode({'query': query})}", timeout=90, gap=1.5, limit=60_000_000)
    if reply.status != 200:
        raise RuntimeError(f"{endpoint} returned {reply.status}")
    data = json.loads(reply.body)
    if data.get("errors"):
        raise RuntimeError(str(data["errors"])[:300])
    return data["data"]["posts"]["results"]


def main(output):
    with open(output, "w", encoding="utf-8") as handle:
        for forum, (endpoint, extra, limit) in FORUMS.items():
            for start, end in YEARS:
                try:
                    posts = top_posts(endpoint, extra, start, end, limit)
                except (RuntimeError, ValueError, KeyError) as error:
                    print(f"FAILED {forum} {start[:4]}: {error}", flush=True)
                    continue
                for post in filter(None, posts):
                    people = [post.get("user") or {}] + (post.get("coauthors") or [])
                    handle.write(json.dumps({
                        "forum": forum, "title": post["title"], "url": post["pageUrl"],
                        "date": (post["postedAt"] or "")[:10], "score": post["baseScore"],
                        "authors": [p["displayName"] for p in people if p and p.get("displayName")],
                        "tags": [t["name"] for t in post.get("tags") or []],
                        "summary": ((post.get("contents") or {}).get("plaintextDescription") or "")[:700],
                    }, ensure_ascii=False) + "\n")
                print(f"{forum} {start[:4]}: {len(posts)}", flush=True)
    print("DONE", flush=True)


if __name__ == "__main__":
    main(sys.argv[1])
