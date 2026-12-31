import assert from "node:assert/strict";
import { test } from "node:test";
import { AMBER_RGB, INK_RGB } from "../src/colours.ts";
import { type RGB, contrast, film } from "../src/film.ts";
import { Line } from "../src/line.ts";
import { compose } from "../src/picture/compose.ts";
import { MANY, WEAR, type Picture } from "../src/picture/recipe.ts";
import { CRAFT_NAMES } from "../src/stage/crafts.ts";
import { TOPICS } from "../src/topics.ts";
import { N, links, pictures } from "./built.ts";

const ofLinks = pictures.slice(0, N), inOrder = Line.full(links).map((s) => pictures[s]!);
const pairs = (away: number) => inOrder.slice(away).map((p, i) => [inOrder[i]!, p] as const);

test("every link, every question and both covers have a picture", () => assert.equal(pictures.length, N + TOPICS.length + 2));

test("no two pictures show the same thing made the same way", () => {
  assert.equal(new Set(pictures.map((p) => [p.craft, p.mode, p.a, p.b, p.mode === MANY ? p.count : 0].join())).size, pictures.length);
});

test("neighbours differ in craft, in what they show and in the colour of their page", () => {
  for (const [a, b] of pairs(1)) {
    assert.notEqual(a.craft, b.craft);
    assert.notEqual(a.page[0], b.page[0]);
    assert.notEqual(a.page[1], b.page[1]);
  }
  for (let i = 1; i < N; i++) assert.notEqual(ofLinks[i]!.b, ofLinks[i - 1]!.b, links[i]!.headline);
  for (const away of [2, 3]) assert.deepEqual(pairs(away).flatMap(([a, b], i) => (a.craft === b.craft ? [i] : [])), [], away + " apart");
});

test("a picture comes from the words of its own headline", () => {
  const share = (ok: (p: Picture) => boolean) => ofLinks.filter(ok).length / N;
  assert.ok(share((p) => p.noun >= 0) > 0.99, "the thing");
  assert.ok(share((p) => p.deed >= 0) > 0.95, "the craft");
  assert.equal(share((p) => p.noun >= 0 || p.deed >= 0), 1);
});

test("every craft is in use, and none takes over", () => {
  const times = CRAFT_NAMES.map((_, k) => ofLinks.filter((p) => p.craft === k).length);
  assert.ok(Math.min(...times) > N / 200, "rarest " + Math.min(...times));
  assert.ok(Math.max(...times) < N / 9, "commonest " + Math.max(...times));
});

test("a number in a headline is counted, a number in a name is not", () => {
  const count = (headline: string) => { const p = compose([{ headline, topic: 0 }]).pictures[0]!; return p.mode === MANY ? [p.count, p.lit] : undefined; };
  assert.deepEqual(count("Kakao releases three open guard models for harmful prompts"), [3, 0]);
  assert.deepEqual(count("Nine Claude copies spent five days doing alignment research alone"), [9, 0]);
  assert.deepEqual(count("Agents should combine at most two of three risky traits"), [3, 2]);
  for (const name of ["Hermes 3 follows its user instead of built-in refusals", "RewardBench 2 updates how reward models are tested", "Coding agents can now train for Connect Four", "China issues version two of its rules"]) assert.equal(count(name), undefined, name);
});

test("words can be read on every page, by day and by night", () => {
  const colour = (nm: number, plain: RGB) => (nm ? film(nm) : plain);
  for (const p of pictures) {
    assert.ok(contrast(INK_RGB, colour(p.page[0], AMBER_RGB)) >= 5.5);
    assert.ok(contrast(AMBER_RGB, colour(p.page[1], INK_RGB)) >= 5.5);
  }
});

test("a drawing stands out from its ground", () => {
  for (const p of pictures) {
    const tone = (k: 0 | 1) => [film(p.films[0]), INK_RGB, AMBER_RGB, film(p.films[1])][WEAR[p.wear]![k]!]!;
    assert.ok(contrast(tone(0), tone(1)) >= 3);
  }
});

test("the films have the colours of glass on silicon", () => {
  // what a wafer looks like at each thickness, from the chart people in chip factories read by eye (Pliskin and Conrad, 1964)
  const chart: [number, string][] = [[100, "violet"], [120, "blue"], [150, "blue"], [220, "gold"], [270, "violet"], [310, "blue"], [350, "green"], [390, "yellow"], [420, "pink"], [490, "blue"], [520, "green"]];
  const is: Record<string, (c: RGB) => boolean> = {
    violet: ([r, g, b]) => b > r && r > g, blue: ([r, g, b]) => b > r && b > g, gold: ([r, g, b]) => r >= g && g > b * 1.4, green: ([r, g, b]) => g > r && g > b,
    yellow: ([r, g, b]) => Math.min(r, g) > b * 1.4, pink: ([r, g, b]) => r > b && b > g,
  };
  // the light over a wafer differs from room to room, which moves the chart by a step
  for (const [nm, name] of chart) assert.ok([-14, 0, 14].some((d) => is[name]!(film(nm + d))), `${nm} nm should be ${name}, is ${film(nm)}`);
  for (let t = 1; t < TOPICS.length; t++) assert.ok(TOPICS[t]!.film > TOPICS[t - 1]!.film, "the topics run through the films in order");
});
