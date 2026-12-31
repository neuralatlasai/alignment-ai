import assert from "node:assert/strict";
import { test } from "node:test";
import { fan, upright, whole } from "../src/arrange.ts";
import { flush, inkHeight, learn } from "../src/flush.ts";
import { layout } from "../src/layout.ts";
import { TOPICS } from "../src/topics.ts";
import { Turning } from "../src/turning.ts";
import { N, links, pack } from "./built.ts";

const TAU = Math.PI * 2;

test("let go, the ball falls to a side, comes to rest and never swings past it", () => {
  for (const rate of [30, 60, 144]) for (const thrown of [0, 4, 9, 60, 500]) for (const from of [0.05, 0.4, 0.95]) for (const most of [1, 5]) {
    const t = new Turning(), open = () => true, name = `${rate} frames a second, thrown at ${thrown} from ${from}`;
    t.held = true;
    t.pull(from, 0.1, open);
    t.v = thrown;
    t.drop(open, most);
    const wanted = t.goal;
    assert.ok(wanted <= most);
    let sides = 0, seconds = 0;
    for (; !t.still && seconds < 6; seconds += 1 / rate) {
      const goal = t.goal, before = t.x;
      sides += t.step(1 / rate);
      if (goal) assert.ok(t.x <= t.goal + 1e-9, `${name}: swings past`); else assert.ok(t.x <= Math.max(before, from + 0.1), name);
    }
    assert.equal(sides, wanted, name);
    assert.ok(seconds < 3, `${name}: takes ${seconds} s`);
  }
});

test("moves handed over in one bundle do not count as a throw", () => {
  const t = new Turning(), open = () => true;
  t.held = true;
  for (let i = 0; i < 8; i++) t.pull(0.1, 0, open);
  t.drop(open, 1);
  let sides = 0;
  for (let i = 0; i < 300; i++) sides += t.step(1 / 60);
  assert.deepEqual([sides, t.still], [1, true]);
});

test("where there is no further side the ball gives a little and comes back, however hard it is thrown", () => {
  for (const seconds of [0.1, 0.016, 0.0001]) {
    const t = new Turning(), shut = () => false;
    t.held = true;
    for (let i = 0; i < 40; i++) t.pull(0.1, seconds, shut);
    assert.ok(t.x > 0 && t.x <= Turning.GIVE);
    t.drop(shut);
    for (let i = 0; i < 300; i++) { assert.equal(t.step(1 / 60), 0); assert.ok(t.x >= 0 && t.x <= Turning.GIVE + 0.02); }
    assert.ok(t.still);
  }
});

test("on one line from the centre out, no card covers another", () => {
  const at = whole(N), side = at[3]!;
  // near the middle, half way and at the rim: each card against the ones around it
  for (const from of [0, 1500, N - 400]) for (let i = from; i < from + 200; i++) for (let k = i + 1; k < Math.min(N, i + 260); k++)
    assert.ok(Math.hypot(at[i * 4]! - at[k * 4]!, at[i * 4 + 1]! - at[k * 4 + 1]!) > side * 0.93, `${i} and ${k}`);
});

test("in the ball of 19 slices every card has its place, inside its slice, and slices do not touch", () => {
  const groups = TOPICS.map((_, t) => links.flatMap((l, i) => (l.topic === t ? [i] : [])));
  for (const [start, sweep] of [[-Math.PI / 2, TAU], [Math.PI * 1.5, -Math.PI]] as const) {
    const f = fan(groups, start, sweep, 0.3, 1, 0.012, 0.09), topic = new Map(groups.flatMap((g, t) => g.map((id) => [id, t] as const)));
    assert.deepEqual(f.cards.map((c) => c.id).sort((a, b) => a - b), links.map((_, i) => i));
    assert.ok(Math.abs(f.reach - 1) < 1e-9);
    for (const c of f.cards) {
      const s = f.slices[topic.get(c.id)!]!, half = c.side / 2 / c.away, [low, high] = [Math.min(s.from, s.to), Math.max(s.from, s.to)];
      assert.ok(c.angle - half > low - 1e-9 && c.angle + half < high + 1e-9, `${links[c.id]!.headline} leaves its slice`);
    }
  }
  // a search with a few hits: cards stay small enough to read as cards
  const few = fan([[1, 2, 3], [], [4]], 0, TAU, 0.3, 1, 0.012, 0.09);
  assert.equal(few.cards.length, 4);
  assert.ok(few.cards.every((c) => c.side <= 0.09 + 1e-9));
  assert.equal(fan([[], []], 0, TAU, 0.3, 1, 0.012, 0.09).cards.length, 0);
});

test("a turned card never stands on its head", () => { for (let a = -9; a < 9; a += 0.01) assert.ok(Math.abs(upright(a)) <= Math.PI / 4 + 1e-9); });

test("every headline fills its box from edge to edge, on a phone and on a desk", () => {
  learn(pack.face);
  // all of them where room is shortest, one in twenty elsewhere
  for (const [wide, high, least, of] of [[288, 170, 18, 1], [358, 230, 24, 20], [660, 290, 40, 20], [1500, 640, 90, 20]] as const) for (const { headline } of links.filter((_, i) => i % of === 0)) {
    const s = flush(headline.split(/\s+/), wide, high);
    assert.equal(s.lines.map((l) => l.text).join(" "), headline.split(/\s+/).join(" "));
    assert.ok(inkHeight(s) <= high + 0.01, headline);
    assert.ok(s.size >= least, `${headline}: ${s.size.toFixed(1)} px in ${wide} x ${high}`);
    for (const l of s.lines) assert.ok(l.width >= 50 && l.width <= 150 && Math.abs(l.scale - 1) < 0.02, `${l.text}: width ${l.width}, scale ${l.scale}`);
  }
});

test("in a window of any size nothing leaves it and nothing covers the words", () => {
  for (let W = 320; W <= 3840; W += 40) for (let H = 320; H <= 2160; H += 40) {
    if (W < 560 && H < 480) continue;
    const L = layout(W, H), name = `${W} x ${H}`, inside = (b: { x: number; y: number; w: number; h: number }, what: string) => assert.ok(b.w > 0 && b.h >= 0 && b.x >= 0 && b.y >= 0 && b.x + b.w <= W + 0.5 && b.y + b.h <= H + 0.5, `${name}: ${what} ${JSON.stringify(b)}`);
    for (const [what, b] of Object.entries({ words: L.words, title: L.title, ask: L.ask, start: L.start, list: L.list, rows: L.hold.rows, years: L.hold.years, line: L.hold.ask })) inside(b, what);
    const { ball: o, words: w, cover: c } = L;
    assert.ok(o.x - o.r >= 0 && o.x + o.r <= W && o.y - o.r >= 0 && o.y + o.r <= H, `${name}: ball`);
    assert.ok(L.tall ? w.y + w.h <= o.y - o.r : w.x >= o.x + o.r, `${name}: words on the ball`);
    assert.ok(c.r > 40 && c.x - c.r >= -0.5 && c.x + c.r <= W + 0.5, `${name}: cover ${JSON.stringify(c)}`);
    assert.ok(L.low ? L.title.x >= c.x + c.r : L.tall ? L.ask.y >= c.y + c.r : L.title.y >= c.y + c.r, `${name}: cover on its words`);
    assert.ok(L.hold.rows.y + L.hold.rows.h <= L.hold.years.y && L.hold.years.y <= L.hold.ask.y, `${name}: lines`);
  }
});
