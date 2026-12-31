import assert from "node:assert/strict";
import { test } from "node:test";
import { bytes, idOf } from "../src/data.ts";
import { Kept, brief } from "../src/kept.ts";
import { EACH, Threads } from "../src/thread.ts";
import { TOPICS } from "../src/topics.ts";
import { OPEN, WAY } from "../src/way.ts";
import { N, links, pack } from "./built.ts";

const byUrl = new Map(links.map((l) => [l.url, l]));

test("every topic has a way in and something still open, all of it from its own links", () => {
  assert.deepEqual([WAY.length, OPEN.length], [TOPICS.length, TOPICS.length]);
  for (const [name, all, least] of [["way", WAY, 4], ["open", OPEN, 2]] as const) all.forEach((urls, t) => {
    assert.ok(urls.length >= least, `${name} ${TOPICS[t]!.name}: ${urls.length}`);
    for (const u of urls) assert.equal(byUrl.get(u)?.topic, t, `${name} ${TOPICS[t]!.name}: ${u}`);
  });
  const named = [...WAY.flat(), ...OPEN.flat()];
  assert.equal(new Set(named).size, named.length);
});

const threads = new Threads(links, bytes(pack.close));

test("a thread runs through time: earlier pieces first, later ones after", () => {
  let found = 0;
  for (let i = 0; i < N; i++) {
    const { until, since, near } = threads.of(i), all = [...until, ...since, ...near], date = links[i]!.date;
    assert.ok(until.length <= EACH && since.length <= EACH && near.length <= EACH);
    assert.ok(!all.includes(i) && new Set(all).size === all.length && all.every((k) => k < N));
    if (date) assert.equal(near.length, 0); else assert.equal(until.length + since.length, 0);
    for (const k of until) assert.ok(links[k]!.date && links[k]!.date <= date, links[i]!.headline);
    for (const k of since) assert.ok(links[k]!.date >= date, links[i]!.headline);
    if (all.length) found++;
    const line = threads.line(i);
    assert.equal(line.length, all.length + 1);
    assert.equal(line[until.length], i);
    if (date) for (let k = 1; k < line.length; k++) assert.ok(links[line[k]!]!.date >= links[line[k - 1]!]!.date);
  }
  assert.ok(found / N > 0.9, `only ${found} links have a thread`);
});

const store = new Map<string, string>();
Object.assign(globalThis, { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } });

test("what a reader keeps is there when they come back, in the order they kept it", () => {
  const kept = new Kept(links);
  assert.deepEqual(kept.links, []);
  for (const l of [40, 7, 4000]) assert.equal(kept.toggle(l), true);
  assert.equal(kept.toggle(7), false);
  assert.deepEqual(new Kept(links).links, [40, 4000]);
  assert.deepEqual(JSON.parse([...store.values()][0]!), [40, 4000].map((l) => idOf(links[l]!.url)));
  for (const broken of ["", "{", "null", '{"a":1}', '["nothing", 5, null]']) { store.set([...store.keys()][0]!, broken); assert.deepEqual(new Kept(links).links, []); }
});

test("the brief for an AI names every piece with its address, and asks to be tested", () => {
  const some = [links[3]!, links[900]!, links[N - 1]!], text = brief(some);
  let from = 0;
  for (const l of some) for (const part of [l.headline, l.url]) { const at = text.indexOf(part, from); assert.ok(at >= from, part); from = at; }
  for (const all of [text, brief([some[0]!])]) {
    assert.match(all, /not from memory/);
    assert.match(all, /test me, one question at a time/);
    assert.match(all, /what would prove it wrong/);
  }
  assert.doesNotMatch(brief([some[0]!]), /each link|each one|none of them|^1\. /m);
});
