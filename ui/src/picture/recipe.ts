/** A picture as a few numbers: what is in it, how it stands, what it is made with, which colours it wears. */
import { HOLDERS, type HolderName } from "./holders.ts";
import type { Pen } from "./pen.ts";
import { THINGS, THING_NAMES, type ThingName } from "./things.ts";

export const HOLDER_NAMES = Object.keys(HOLDERS) as HolderName[];
/** One thing in a holder, one thing alone, two things, or a number of them. */
export const HELD = 0, ALONE = 1, PAIR = 2, MANY = 3;

export interface Picture {
  /** Numbers in the list of shapes: holders, then things, then words. */
  a: number;
  b: number;
  mode: number;
  /** How many, and how many of those stand out. */
  count: number;
  lit: number;
  craft: number;
  /** The shape of the second colour in the ground. */
  drop: number;
  /** Which row of WEAR it wears. */
  wear: number;
  /** Two films, as glass thickness in nanometres. */
  films: readonly [number, number];
  tilt: number;
  size: number;
  x: number;
  y: number;
  /** For two things: which way they stand. */
  way: number;
  seeds: readonly [number, number, number, number];
  /** The headline's words that picked the craft and the thing, or -1. */
  deed: number;
  noun: number;
  /** The film of its page by day and by night. 0 is plain amber by day and plain ink by night. */
  page: readonly [number, number];
}

/** What each of the four tones wears: 0 first film, 1 ink, 2 amber, 3 second film. In order: ground, symbol, what it holds, the rest. */
export const WEAR = [
  [0, 1, 2, 3], [2, 1, 0, 3], [2, 1, 3, 0], [1, 0, 2, 3], [1, 2, 0, 3], [3, 1, 2, 0], [0, 2, 1, 3], [0, 3, 1, 2], [2, 0, 3, 1], [1, 3, 2, 0], [3, 1, 0, 2],
] as const;

const WAYS = [[0.44, 0.06, 0.6], [0.06, 0.46, 0.6], [0.4, 0.36, 0.66], [0.4, -0.36, 0.66]] as const;

export const shapeOf = (name: ThingName) => HOLDER_NAMES.length + THING_NAMES.indexOf(name);
export const holderOf = (name: HolderName) => HOLDER_NAMES.indexOf(name);

/** Everything that can be drawn, in the order the numbers mean. */
export const drawings = (says: readonly string[]): ((p: Pen) => unknown)[] => [
  ...HOLDER_NAMES.map((n) => HOLDERS[n][0] as (p: Pen) => unknown),
  ...THING_NAMES.map((n) => THINGS[n] as (p: Pen) => unknown),
  ...says.map((text) => (p: Pen) => p.tone(2).say(text, 13, text.length > 3 ? 7 : 11)),
];

/** What the press needs for one picture. The first four numbers say where it goes and are filled in later. */
export function recipe(p: Picture, into: Float32Array, at: number, reach: number) {
  const h = p.mode === HELD ? HOLDERS[HOLDER_NAMES[p.a]!] : undefined, w = WAYS[p.way]!;
  into.set([
    p.a, p.b, p.mode, p.count + p.lit * 64,
    ...(h ? [h[1] / reach, h[2] / reach, h[3]] : w), p.drop,
    p.x, p.y, p.size, p.tilt,
    ...WEAR[p.wear]!,
    ...p.seeds,
  ], at + 4);
}

export const BYTES = 25;
const byte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
/** A film in one byte, in steps of 3 nm. 0 stays 0. */
const nm = (v: number) => (v ? byte((v - 80) / 3) : 0), film = (b: number) => (b ? b * 3 + 80 : 0);

export const pack = (p: Picture): number[] => [
  p.a >> 8, p.a & 255, p.b >> 8, p.b & 255, p.mode, p.count, p.lit, p.craft, p.drop, p.wear,
  nm(p.films[0]), nm(p.films[1]), byte(p.tilt * 200 + 128), byte(p.size * 100), byte(p.x * 100 + 128), byte(p.y * 100 + 128), p.way,
  ...p.seeds.map((s) => byte(s * 255)), p.deed + 1, p.noun + 1, nm(p.page[0]), nm(p.page[1]),
];

export function unpackPicture(d: Uint8Array, i: number): Picture {
  const o = i * BYTES, at = (k: number) => d[o + k]!;
  return {
    a: at(0) * 256 + at(1), b: at(2) * 256 + at(3), mode: at(4), count: at(5), lit: at(6), craft: at(7), drop: at(8), wear: at(9),
    films: [film(at(10)), film(at(11))], tilt: (at(12) - 128) / 200, size: at(13) / 100, x: (at(14) - 128) / 100, y: (at(15) - 128) / 100, way: at(16),
    seeds: [at(17) / 255, at(18) / 255, at(19) / 255, at(20) / 255], deed: at(21) - 1, noun: at(22) - 1,
    page: [film(at(23)), film(at(24))],
  };
}
