/**
 * Sets a headline in lines that all share both edges, using nothing but the width axis of the typeface.
 * How wide a word is at five widths the build has read from the typeface, so fitting is arithmetic.
 * A browser builds a new cut of the typeface for every width it meets, so only whole widths are used and a hair of scaling makes up the rest.
 */
const WIDTHS = [50, 75, 100, 125, 150] as const;
/** Room between baselines, as a share of the type size: never less than this, and more only where a tail would touch a letter below it. */
const LEADING = 0.92, AIR = 0.035;

export interface Line {
  text: string;
  /** Width setting, a whole number from 50 to 150. */
  width: number;
  /** What is left to reach the edge exactly: never more than a hundredth or so. */
  scale: number;
  /** How far to pull the line left so its ink, not its box, touches the edge. In shares of the type size. */
  pull: number;
}
export interface Setting {
  /** Width of the ink of every line. */
  wide: number;
  size: number;
  leading: number;
  lines: Line[];
  /** How far the ink reaches above the first baseline and below the last, in shares of the type size. */
  up: number;
  down: number;
}
/** Height of the ink. */
export const inkHeight = (s: Setting) => s.size * (s.up + (s.lines.length - 1) * s.leading + s.down);

type Measures = readonly number[];

/** What the build read from the outlines of the typeface, in its own units: see letters.mjs. */
export interface Face { em: number; letters: Record<string, number[]>; pairs: Record<string, number[]> }
/**
 * One letter: its set width and the empty space at its left and right at each of the five widths (for 100 px),
 * and in upright strips how far it stands over the baseline and hangs under it, in shares of the type size. `up` and `down` are the furthest of each.
 */
interface Letter { wide: Measures; before: Measures; after: Measures; over: Measures; under: Measures; up: number; down: number }
const NONE = [0, 0, 0, 0, 0], STRIPS = 6;
const letters = new Map<string, Letter>();
/** How much closer (below zero) or further apart two letters stand than their widths say. */
const pairs = new Map<string, Measures>();
/** A letter the typeface does not have, and a space. */
const blank: Letter = { wide: [30, 30, 30, 30, 30], before: NONE, after: NONE, over: [], under: [], up: 0, down: 0 };
const letter = (ch: string) => letters.get(ch) ?? blank;
export function learn({ em, letters: all, pairs: close }: Face) {
  for (const [ch, n] of Object.entries(all)) {
    const part = (from: number, count: number, unit: number) => n.slice(from, from + count).map((v) => v / unit), wide = part(0, 5, em / 100), over = part(15, STRIPS, em), under = part(15 + STRIPS, STRIPS, em);
    letters.set(ch, over.length ? { wide, before: part(5, 5, em / 100), after: part(10, 5, em / 100), over, under, up: Math.max(...over), down: Math.max(0, ...under) } : { ...blank, wide });
  }
  letters.set("\u00a0", letters.get(" ")!);
  for (const [two, n] of Object.entries(close)) pairs.set(two, n.map((v) => (v * 100) / em));
}
/** Set width, the empty space before the first and after the last bit of ink, the letters, and where each of them ends as a share of the width. */
interface Word { wide: Measures; before: Measures; after: Measures; of: readonly Letter[]; ends: Measures }
const known = new Map<string, Word>();
let bench: HTMLElement | undefined;
const sample = (text: string, stretch: number) => {
  const s = document.createElement("span");
  s.textContent = text;
  s.style.fontStretch = stretch + "%";
  return s;
};
/** Widths of some samples, all in one go. */
function weigh(spans: HTMLElement[][]): number[][] {
  if (!bench) {
    bench = document.createElement("div");
    bench.className = "bench";
    bench.setAttribute("aria-hidden", "true");
    document.body.append(bench);
  }
  bench.replaceChildren(...spans.flat());
  const wides = spans.map((row) => row.map((s) => s.getBoundingClientRect().width));
  bench.replaceChildren();
  return wides;
}

/** The commonest letters, in bites small enough to fit between two frames. */
const BITES = ["eta", "oin", "srh", "ldc", "ump", "gfy", "bwv"] as const;
/** Have every cut of the typeface built before a page needs it: a few letters at a time, whenever the browser has nothing else to do and nothing on the page moves. */
export function warm(still: () => boolean, step = 0) {
  const width = 50 + Math.floor(step / BITES.length);
  if (width > 150 || !("requestIdleCallback" in window)) return;
  requestIdleCallback((left) => {
    const room = left.timeRemaining() > 9 && still();
    if (room) weigh([[sample(BITES[step % BITES.length]!, width)]]);
    if (room) warm(still, step + 1); else setTimeout(warm, 200, still, step);
  });
}

/** Set width of a run of letters at 100 px, at each of the five widths. */
export const add = (word: string): number[] => {
  const all = [...word];
  return WIDTHS.map((_, k) => all.reduce((sum, ch, i) => sum + letter(ch).wide[k]! + (pairs.get(ch + (all[i + 1] ?? ""))?.[k] ?? 0), 0));
};
/** Learn some words. Only what a reader types can hold a letter the build has not read: such a word is weighed on the page. */
function measure(words: readonly string[]) {
  const fresh = [...new Set(words)].filter((w) => !known.has(w)), strange = fresh.filter((w) => [...w].some((ch) => !letters.has(ch)));
  const weighed = strange.length ? weigh(strange.map((w) => WIDTHS.map((stretch) => sample(w, stretch)))) : [];
  for (const w of fresh) {
    const of = [...w].map(letter), whole = of.reduce((sum, l) => sum + l.wide[2]!, 0), odd = strange.indexOf(w);
    let sum = 0;
    known.set(w, { wide: odd < 0 ? add(w) : weighed[odd]!, before: of[0]!.before, after: of[of.length - 1]!.after, of, ends: of.map((l) => (sum += l.wide[2]!) / whole) });
  }
}

const above = (words: readonly string[]) => Math.max(...words.flatMap((w) => [...w].map((ch) => letter(ch).up)));
/** Round letters dip under the baseline by a hair, which counts for nothing. */
const below = (words: readonly string[]) => Math.max(...words.flatMap((w) => [...w].map((ch) => { const d = letter(ch).down; return d < 0.03 ? 0 : d; })));

const COLUMNS = 128;
/** The outline of a whole line, seen from above and from below. */
function outline(ms: readonly Word[], from: number, to: number, space: Measures, width: number, ink: number) {
  const over = new Float32Array(COLUMNS).fill(-9), under = new Float32Array(COLUMNS).fill(-9);
  let x = -at(ms[from]!.before, width);
  for (let i = from; i < to; i++) {
    const w = ms[i]!, wide = at(w.wide, width);
    w.of.forEach((l, j) => {
      const a = x + wide * (j ? w.ends[j - 1]! : 0), step = (x + wide * w.ends[j]! - a) / STRIPS;
      for (let s = 0; s < STRIPS; s++) {
        const last = Math.min(COLUMNS - 1, Math.ceil(((a + step * (s + 1)) / ink) * COLUMNS));
        for (let c = Math.max(0, Math.floor(((a + step * s) / ink) * COLUMNS) - 1); c <= last; c++) {
          over[c] = Math.max(over[c]!, l.over[s]!);
          under[c] = Math.max(under[c]!, l.under[s]!);
        }
      }
    });
    x += wide + at(space, width);
  }
  return { over, under };
}

/** Value of a measure at any width setting. */
const at = (m: Measures, width: number) => {
  const i = Math.min(3, Math.floor((width - 50) / 25)), t = (width - WIDTHS[i]!) / 25;
  return m[i]! + (m[i + 1]! - m[i]!) * t;
};

/** The width setting that makes a line exactly `target` wide at 100 px, or the nearest there is. */
function solve(m: Measures, target: number): number {
  if (target <= m[0]!) return WIDTHS[0];
  for (let i = 1; i < m.length; i++)
    if (target <= m[i]!) return WIDTHS[i - 1]! + (25 * (target - m[i - 1]!)) / (m[i]! - m[i - 1]!);
  return WIDTHS[4];
}

/** Ink width of a run of words at each of the five settings. */
const total = (ms: readonly Word[], from: number, to: number, space: Measures) =>
  WIDTHS.map((_, k) => {
    let sum = 0;
    for (let i = from; i < to; i++) sum += ms[i]!.wide[k]!;
    return sum + space[k]! * (to - from - 1) - ms[from]!.before[k]! - ms[to - 1]!.after[k]!;
  });

/** A line at the nearest whole width, with what is missing as a scale. */
const settle = (text: string, ink: Measures, before: Measures, exact: number): Line => {
  const width = Math.round(exact), scale = at(ink, exact) / at(ink, width);
  return { text, width, scale, pull: (at(before, width) * scale) / 100 };
};

/** Best way to cut `words` into flush lines inside a box, in no fewer than `least` of them. */
export function flush(words: readonly string[], width: number, height: number, most = 200, least = 1): Setting {
  measure([...words, "\u00a0"]);
  const ms = words.map((w) => known.get(w)!), space = known.get("\u00a0")!.wide, n = words.length;
  let best: Setting | undefined, bestScore = -Infinity;
  const cuts: number[] = [];
  const consider = () => {
    const edges = [0, ...cuts, n], count = edges.length - 1;
    const rows = Array.from({ length: count }, (_, i) => total(ms, edges[i]!, edges[i + 1]!, space));
    // the size every line can reach, and the size no line may pass
    const small = Math.max(...rows.map((r) => width / r[4]!)) * 100, limit = Math.min(...rows.map((r) => width / r[0]!)) * 100;
    const up = above(words.slice(0, edges[1])), down = below(words.slice(edges[count - 1]));
    const attempt = (leading: number) => {
      const size = Math.min(limit, most, height / (up + (count - 1) * leading + down)), short = small > size ? small / size - 1 : 0;
      const widths = rows.map((r) => solve(r, (width / size) * 100)), spread = Math.max(...widths) - Math.min(...widths);
      return { size, leading, widths, score: size * (1 - spread / 420) * (1 - Math.min(0.9, short * 2.2)) };
    };
    let made = attempt(LEADING);
    if (made.score <= bestScore) return;
    // only a setting that could win is worth the closer look: do any two lines touch?
    const sky = made.widths.map((w, i) => outline(ms, edges[i]!, edges[i + 1]!, space, w, at(rows[i]!, w)));
    let need = LEADING;
    for (let i = 1; i < count; i++) for (let c = 0; c < COLUMNS; c++) need = Math.max(need, sky[i - 1]!.under[c]! + sky[i]!.over[c]! + AIR);
    if (need > LEADING) made = attempt(need);
    if (made.score <= bestScore) return;
    bestScore = made.score;
    best = { wide: width, size: made.size, leading: made.leading, up, down, lines: made.widths.map((w, i) => settle(words.slice(edges[i], edges[i + 1]).join(" "), rows[i]!, ms[edges[i]!]!.before, w)) };
  };
  const walk = (from: number, left: number) => {
    if (!left) return consider();
    for (let i = from; i <= n - left; i++) { cuts.push(i); walk(i + 1, left - 1); cuts.pop(); }
  };
  for (let lines = Math.min(least, n); lines <= Math.min(5, n); lines++) walk(1, lines - 1);
  return best!;
}

/** Fixed lines sharing both edges of a box: as tall as it allows, and as narrow as the widest line can go unless `fill` is set. */
export function stack(lines: readonly string[], width: number, height: number, gap: number, fill: boolean): Setting {
  measure(lines);
  const ms = lines.map((l) => known.get(l)!), ink = ms.map((m, i) => total(ms, i, i + 1, m.wide)), narrow = Math.max(...ink.map((m) => m[0]!)) / 100;
  const cap = letter("H").up, size = Math.min((height - gap * (lines.length - 1)) / lines.length / cap, width / narrow), wide = fill ? width : narrow * size;
  return { wide, size, leading: LEADING, up: cap, down: 0, lines: lines.map((text, i) => settle(text, ink[i]!, ms[i]!.before, solve(ink[i]!, (wide / size) * 100))) };
}
