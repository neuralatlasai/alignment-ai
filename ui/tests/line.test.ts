import assert from "node:assert/strict";
import { test } from "node:test";
import { csv } from "../src/csv.ts";
import { idOf, siteOf } from "../src/data.ts";
import { Line } from "../src/line.ts";
import { TOPICS } from "../src/topics.ts";
import { N, links, page, read } from "./built.ts";

const rows = csv(read("../../pipeline/links.csv"));

test("every link of the collection is on the page once, in the collection's own order", () => {
  const wanted = rows.map((r, i) => ({ r, i })).sort((a, b) => Number(a.r.topic) - Number(b.r.topic) || Number(a.r.file) - Number(b.r.file) || a.i - b.i).map(({ r }) => r);
  assert.equal(N, rows.length);
  assert.equal(new Set(links.map((l) => l.url)).size, N);
  links.forEach((l, i) => {
    const w = wanted[i]!;
    assert.deepEqual([l.url, l.topic + 1, l.kind + 1, l.date, l.source], [w.url, Number(w.topic), Number(w.file), w.date, w.source]);
  });
});

test("the three files in alignment/ hold the same links", () => {
  const files = ["1-research-papers-2026.md", "2-company-and-lab-links.md", "3-blogs.md"].map((f) => new Set([...read("../../alignment/" + f).matchAll(/^- \[.*?\]\((\S+?)\) \|/gm)].map((m) => m[1]!)));
  assert.equal(files[0]!.size + files[1]!.size + files[2]!.size, N);
  for (const l of links) assert.ok(files[l.kind]!.has(l.url), l.url);
});

test("a headline has ten words at most, and typeset quotes", () => {
  for (const { headline, title } of links) {
    assert.ok(headline.split(/\s+/).length <= 10, headline);
    assert.doesNotMatch(headline + title, /["']/);
    assert.equal(headline.split("“").length, headline.split("”").length, headline);
  }
});

test("every link has a short address of its own", () => assert.equal(new Set(links.map((l) => idOf(l.url))).size, N));

test("every address is a web address", () => { for (const l of links) assert.match(siteOf(l.url), /^[a-z0-9-]+(\.[a-z0-9-]+)+$/, l.url); });

test("the line is the two covers, then every question followed by its links", () => {
  const stops = Line.full(links);
  assert.equal(stops.length, N + TOPICS.length + 2);
  assert.equal(new Set(stops).size, stops.length);
  assert.deepEqual(stops.slice(0, 4), [N + 19, N + 20, N, 0]);
  const line = new Line(links);
  line.set(stops);
  let topic = -1;
  for (const s of stops.slice(2)) {
    if (line.isTopic(s)) assert.equal(line.topic(s), ++topic); else assert.equal(line.topic(s), topic);
  }
  assert.equal(topic, TOPICS.length - 1);
});

test("what a search leaves out falls to the nearest place that is left", () => {
  const line = new Line(links);
  line.set([10, 20, 30]);
  assert.deepEqual([0, 10, 14, 16, 29, N - 1, N + 19].map((s) => line.place(s)), [0, 0, 0, 1, 2, 2, 0]);
});

test("the page needs nothing from anywhere else", () => {
  const code = page.replace(/<script id="data"[\s\S]*?<\/script>/, "");
  assert.doesNotMatch(code, /(?:src|href)="?https?:|url\(["']?https?:|\bfetch\(|XMLHttpRequest|WebSocket\(|sendBeacon|@import/);
});
