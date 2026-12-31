/**
 * From headlines to pictures. The noun is what is drawn, the verb is how it is made.
 * The whole line is composed in order, so a link never gets what its neighbours just had. Used while building the page.
 */
import { chances, hash } from "../hash.ts";
import { CRAFT_NAMES, type CraftName } from "../stage/crafts.ts";
import { CHAPTERS } from "./chapters.ts";
import { HOLDERS, type HolderName } from "./holders.ts";
import { DEEDS, NAMES, SCENE_WORDS, THING_WORDS } from "./lexicon.ts";
import { ALONE, HELD, HOLDER_NAMES, MANY, PAIR, type Picture, holderOf, shapeOf } from "./recipe.ts";
import { THINGS, THING_NAMES, type ThingName } from "./things.ts";
import { type Dress, dress, grounds } from "./wear.ts";

interface Entry { names: string[]; weight: number; stem: string; whole: boolean }

const parse = (text: string): Entry[] => text.trim().split("\n").flatMap((line) => {
  const [names, weight, ...stems] = line.trim().split(/\s+/);
  return stems.map((s) => ({ names: names!.split("|"), weight: Number(weight), stem: s.replace(/=$/, ""), whole: s.endsWith("=") }));
});
const deedEntries = parse(SCENE_WORDS), thingEntries = parse(THING_WORDS);
for (const e of deedEntries) if (!DEEDS[e.names[0]!]) throw new Error("no deed " + e.names);
for (const e of thingEntries) for (const n of e.names) if (!(n in THINGS)) throw new Error("no thing " + n);
for (const [d, { crafts, holders }] of Object.entries(DEEDS)) {
  for (const c of crafts) if (!CRAFT_NAMES.includes(c)) throw new Error(d + ": no craft " + c);
  for (const h of holders) if (!(h in HOLDERS)) throw new Error(d + ": no holder " + h);
}

/** Every entry a word fits, best first. */
const fits = (entries: Entry[], word: string) => entries
  .filter((e) => (e.whole ? word === e.stem : word.startsWith(e.stem)))
  .sort((a, b) => b.weight - a.weight || b.stem.length - a.stem.length);
const memo = new Map<string, readonly [Entry[], Entry[]]>();
const look = (word: string) => {
  let m = memo.get(word);
  if (!m) memo.set(word, m = [fits(deedEntries, word), fits(thingEntries, word)]);
  return m;
};

/** What each topic leans toward, and what it falls back on. */
const LEAN: ReadonlyArray<{ deeds: readonly string[]; things: readonly ThingName[] }> = [
  { deeds: ["together", "road", "read"], things: ["goal", "compass", "globe", "star", "arrow"] },
  { deeds: ["feed", "turn"], things: ["thumb", "coin", "heart", "bone", "carrot"] },
  { deeds: ["lure", "feed"], things: ["goal", "carrot", "stick", "gift"] },
  { deeds: ["watch", "debate", "pass"], things: ["eye", "scales", "owl", "scope"] },
  { deeds: ["weigh", "together", "read"], things: ["tablet", "heart", "yin", "star"] },
  { deeds: ["echo", "bow", "talk"], things: ["lips", "thumb", "heart", "ask"] },
  { deeds: ["open"], things: ["net", "brain", "orbit", "cog", "web"] },
  { deeds: ["chain"], things: ["links", "steps", "ask", "quote", "domino"] },
  { deeds: ["mask", "watch"], things: ["fox", "mask", "snake", "specs", "ghost"] },
  { deeds: ["crowd", "turn"], things: ["spread", "domino", "shroom", "butterfly"] },
  { deeds: ["box", "watch"], things: ["lock", "power", "stop", "fence", "ai"] },
  { deeds: ["reach"], things: ["arm", "finger", "cursor", "check", "wrench"] },
  { deeds: ["pact", "crowd"], things: ["hands", "bee", "venn", "links"] },
  { deeds: ["break", "shield"], things: ["key", "lock", "sword", "wrong"] },
  { deeds: ["shield", "erase"], things: ["bomb", "lock", "bin", "hazard"] },
  { deeds: ["gauge", "watch"], things: ["check", "bars", "ruler", "percent"] },
  { deeds: ["proof", "road"], things: ["proof", "goal", "same", "cube"] },
  { deeds: ["hall", "read"], things: ["scales", "seal", "gavel", "globe"] },
  { deeds: ["hold"], things: ["heart", "drop", "bulb", "aiShut"] },
];

const NUMBERS: Record<string, number> = {
  two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, twenty: 20,
};
const NAMED = /^(claude|opus|sonnet|haiku|fable|mythos|gpt|gemini|gemma|llama|grok|kimi|k|qwen|glm|deepseek|version|part|chapter|episode|astra|sol|muse|inkling|shieldgemma|january|february|march|april|may|june|july|august|september|october|november|december|v|phase|level|day|week)$/;
const PAIRED = /^(vs|versus|not|but|or|over|than|between|against|without|beats|beat|and)$/;
/** Holders that say nothing about a deed and suit anything. */
const SPARE: readonly HolderName[] = ["stamp", "frame", "planet", "tag", "gear", "goal", "drop", "moon", "watch", "scroll", "case", "balloon"];

export const wordsOf = (headline: string) => headline.split(/\s+/).filter(Boolean);
const plain = (w: string) => w.toLowerCase().replace(/[’']s$/, "").replace(/^[^a-z0-9$%]+|[^a-z0-9%]+$/g, "");

/** Remembers when something was last used, and how much it should be avoided now. */
class Recent {
  private readonly at = new Map<string, number>();
  private readonly times = new Map<string, number>();
  private readonly span: number;
  constructor(span: number) { this.span = span; }
  cost(name: string, now: number) {
    const last = this.at.get(name);
    return (last === undefined ? 0 : Math.max(0, 1 - (now - last) / this.span)) + (this.times.get(name) ?? 0) * 0.0012;
  }
  use(name: string, now: number) { this.at.set(name, now); this.times.set(name, (this.times.get(name) ?? 0) + 1); }
}
const best = <T>(options: readonly T[], score: (o: T, k: number) => number): T => {
  let top = options[0] as T, high = -Infinity;
  options.forEach((o, k) => { const s = score(o, k); if (s > high) { high = s; top = o; } });
  return top;
};

/** Pictures for every link, then for every topic, then for the two sides of the cover. */
export interface Composed { pictures: Picture[]; says: string[] }

export function compose(links: readonly { headline: string; topic: number }[]): Composed {
  const says: string[] = [], pictures: Picture[] = [], dresses: Dress[] = [];
  const say = (text: string) => { let k = says.indexOf(text); if (k < 0) k = says.push(text) - 1; return HOLDER_NAMES.length + THING_NAMES.length + k; };
  /** Every drawing with the craft it is made in. No two links share one. */
  const made = new Set<string>(), named = (craft: string, mode: number, a: number, b: number, count: number) => [craft, mode, a, b, mode === MANY ? count : 0].join();
  const chapters = CHAPTERS.map((h) => {
    const [one, two] = h.things.map(shapeOf), mode = h.holder ? HELD : h.count ? MANY : two === undefined ? ALONE : PAIR, a = h.holder ? holderOf(h.holder) : one!, b = h.holder ? one! : (two ?? one!);
    made.add(named(h.craft, mode, a, b, h.count ?? 0));
    return { h, mode, a, b };
  });
  const things = new Recent(60), holders = new Recent(26), crafts = new Recent(13), deeds = new Recent(5), drops = new Recent(6), tags = new Recent(30);

  links.forEach(({ headline, topic }, now) => {
    const written = wordsOf(headline), words = written.map(plain), lean = LEAN[topic]!, chance = chances(hash(headline)), seeds = [chance(), chance(), chance(), chance()] as const;

    // the deed, from the verb that says it best
    const did = words.flatMap((w, i) => look(w)[0].slice(0, 2).map((e, k) => ({ name: e.names[0]!, i, score: e.weight - k * 0.5 - i * 0.01 + (lean.deeds.includes(e.names[0]!) ? 0.4 : 0) })));
    lean.deeds.forEach((name, k) => did.push({ name, i: -1, score: 1.05 - k * 0.15 }));
    // the first and the last links of a topic have a question near them, whose picture is already chosen
    const beside = [links[now - 3]?.topic !== topic && CHAPTERS[topic]!.craft, links[now + 3]?.topic !== topic && CHAPTERS[topic + 1]!.craft, now < 2 && CHAPTERS[20]!.craft];
    const picks = did.flatMap((d) => DEEDS[d.name]!.crafts.map((craft, k) => ({ d, craft, score: d.score * 0.8 - k * 0.22 - deeds.cost(d.name, now) * 0.25 - crafts.cost(craft, now) * 5 - (beside.includes(craft) ? 9 : 0) })));
    const { d: deed, craft } = best(picks, (p) => p.score);

    // the noun
    const found = words.flatMap((w, i) => {
      const e = look(w)[1][0];
      return e ? e.names.map((n, k) => ({ shape: shapeOf(n as ThingName), key: n, i, score: e.weight - k * 0.09 - (i === deed.i ? 0.8 : 0) + i * 0.012 })) : [];
    });
    let count = 0, lit = 0;
    words.forEach((w, i) => {
      const tag = NAMES.find(([re]) => re.test(w));
      if (tag) found.push({ shape: say(tag[1]), key: "tag:" + tag[1], i, score: 2.15 - tags.cost(tag[1], now) * 1.6 });
      const before = words[i - 1] ?? "", after = words[i + 1] ?? "", raw = written[i]!.replace(/^[^\d$]+|[^\d%xkKmMbB×]+$/g, "");
      // "Hermes 3" and "Connect Four" are names, "three models" and "19 attacks" are counts
      const share = /^\d+(\.\d+)?%$/.test(w), name = NAMED.test(before.replace(/[\d.\-]+$/, "")) || (i > 0 && /^[A-Z]/.test(written[/^\d/.test(w) ? i - 1 : i]!)), n = name ? undefined : NUMBERS[w] ?? (/^\d{1,2}$/.test(w) && !/^(million|billion|percent|years?|b)$/.test(after) ? Number(w) : undefined);
      if (share && raw.length <= 5) found.push({ shape: say(raw), key: "say:" + raw, i, score: 3.1 });
      else if (n !== undefined && n >= 2 && n <= 12 && !count) {
        const of = after === "of" || after === "in" ? words.slice(i + 2, i + 5).map((x) => NUMBERS[x] ?? Number(x.replace(/,/g, ""))).find((x) => x > n && x <= 16) : undefined;
        count = of ?? n; lit = of ? n : 0;
      } else if (n !== undefined && n > 12 && n < 100 && !/20[0-9]{2}/.test(w)) found.push({ shape: say(String(n)), key: "say:" + n, i, score: 2.7 });
    });
    const own = found.length > 0;
    if (!own) lean.things.forEach((n, k) => found.push({ shape: shapeOf(n), key: n, i: -1, score: 1 - k * 0.05 }));
    const cost = (f: { key: string }) => things.cost(f.key, now) * 1.9;
    const noun = best(found, (f) => f.score - cost(f));
    const second = found.filter((f) => f.i !== noun.i && f.key !== noun.key), used = (mode: number, a: number, b: number) => made.has(named(craft, mode, a, b, count));

    // how they stand together
    const joined = words.some((w) => PAIRED.test(w)), roll = chance();
    let mode = HELD, a = 0, b = noun.shape;
    if (count) { mode = MANY; a = noun.shape; }
    else if (second.length && joined && roll < 0.5) {
      const other = best(second, (f) => f.score - cost(f));
      things.use(other.key, now);
      mode = PAIR; [a, b] = other.i < noun.i ? [other.shape, noun.shape] : [noun.shape, other.shape];
    } else if (own && !used(ALONE, noun.shape, noun.shape) && roll > (craft === "script" || craft === "contour" ? 0.55 : 0.72)) { mode = ALONE; a = b = noun.shape; }
    if (mode === HELD) {
      const options = [...DEEDS[deed.name]!.holders.map((h, k) => ({ h, s: 1 - k * 0.05 })), ...SPARE.map((h) => ({ h, s: 0.45 }))].filter((o) => (o.h as string) !== noun.key && !used(HELD, holderOf(o.h), noun.shape));
      const h = best(options, (o) => o.s - holders.cost(o.h, now) * 1.5 + chance() * 0.12).h;
      holders.use(h, now);
      a = holderOf(h);
    }
    made.add(named(craft, mode, a, b, count));
    crafts.use(craft, now); deeds.use(deed.name, now); things.use(noun.key, now);
    if (noun.key.startsWith("tag:")) tags.use(noun.key.slice(4), now);

    const kinds = ["0", "1", "2", "3", "4", "5", "6", "7"], drop = Number(best(kinds, (k) => chance() * 0.6 - drops.cost(k, now)));
    drops.use(String(drop), now);
    const look_ = dress(topic, craft, dresses.slice(-3).reverse(), chance);
    dresses.push(look_);
    const level = craft === "chart" || craft === "mirror" || craft === "pixel" || mode === MANY, close = mode === ALONE && !level && chance() < 0.4;
    pictures.push({
      a, b, mode, count, lit, craft: CRAFT_NAMES.indexOf(craft as CraftName), drop, wear: look_.wear, films: look_.films,
      tilt: level ? 0 : (chance() - 0.5) * (close ? 0.9 : 0.5), size: close ? 1.45 : mode === MANY ? 0.94 : (craft === "contour" ? 0.76 : 0.92) + chance() * 0.1,
      x: close ? (chance() - 0.5) * 0.5 : 0, y: close ? (chance() - 0.5) * 0.4 : 0, way: Math.floor(chance() * 4), seeds, deed: deed.i, noun: noun.i, page: [0, 0],
    });
  });

  chapters.forEach(({ h, mode, a, b }, k) => {
    const topic = Math.min(k, 18), chance = chances(hash("chapter " + k)), look_ = dress(topic, h.craft, k < 19 ? dresses.slice(-2) : [], chance);
    dresses.push(look_);
    pictures.push({
      a, b, mode, count: h.count ?? 0, lit: h.lit ?? 0,
      craft: CRAFT_NAMES.indexOf(h.craft), drop: k % 8, wear: look_.wear, films: look_.films, tilt: h.tilt ?? (chance() - 0.5) * 0.2, size: h.size ?? 1, x: 0, y: 0, way: 0,
      seeds: [chance(), chance(), chance(), chance()], deed: -1, noun: -1, page: [0, 0],
    });
  });

  // pages take their colours in reading order: cover, then each topic followed by its links
  const order = [links.length + 19, links.length + 20];
  for (let topic = 0; topic < 19; topic++) order.push(links.length + topic, ...links.flatMap((l, i) => (l.topic === topic ? [i] : [])));
  grounds(order.map((i) => pictures[i]!)).forEach((page, k) => { pictures[order[k]!]!.page = page; });
  return { pictures, says };
}
