"""Polite HTTP access: identifies itself, obeys robots.txt, spaces out requests per host."""
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser
import zlib
from collections import namedtuple

USER_AGENT = "alignment-link-collector/1.0"
Response = namedtuple("Response", "status url type body")

_locks, _last, _robots = {}, {}, {}
_guard = threading.Lock()


def _host_lock(host):
    with _guard:
        return _locks.setdefault(host, threading.Lock())


def fetch(url, *, timeout=20, gap=0.7, tries=3, limit=4_000_000):
    """GET a URL. Returns a Response; status 0 means the connection itself failed."""
    host = urllib.parse.urlsplit(url).netloc
    status, final, kind, body = 0, url, "", b""
    for attempt in range(tries):
        with _host_lock(host):
            wait = _last.get(host, 0) + gap - time.monotonic()
            if wait > 0:
                time.sleep(wait)
            _last[host] = time.monotonic()
        request = urllib.request.Request(
            url, headers={"User-Agent": USER_AGENT, "Accept-Encoding": "gzip, deflate"}
        )
        try:
            with urllib.request.urlopen(request, timeout=timeout) as reply:
                body = _decode(reply.read(limit), reply.headers.get("Content-Encoding", ""))
                return Response(reply.status, reply.geturl(), reply.headers.get("Content-Type", ""), body)
        except urllib.error.HTTPError as error:
            status = error.code
            if status not in (429, 500, 502, 503, 504):
                break
        except (OSError, ValueError, zlib.error, urllib.error.URLError):
            status = 0
        time.sleep(1.5 * (attempt + 1))
    return Response(status, final, kind, body)


def _decode(data, encoding):
    if encoding == "gzip" or data[:2] == b"\x1f\x8b":
        return zlib.decompressobj(31).decompress(data)
    if encoding == "deflate":
        return zlib.decompressobj(-15).decompress(data)
    return data


def robots(host):
    """The parsed robots.txt for a host. A missing file allows everything."""
    with _guard:
        if host in _robots:
            return _robots[host]
    parser = urllib.robotparser.RobotFileParser()
    reply = fetch(f"https://{host}/robots.txt", timeout=12, tries=1, limit=300_000)
    text = reply.body.decode("utf-8", "replace") if reply.status == 200 else ""
    parser.parse([] if "<html" in text[:500].lower() else text.splitlines())
    with _guard:
        _robots[host] = parser
    return parser


def allowed(url):
    return robots(urllib.parse.urlsplit(url).netloc).can_fetch(USER_AGENT, url)
