/** Where every card stands. y grows downward. */
import { angleAt, radiusAt, spiral } from "./spiral.ts";

/** Every link on one line, wound from the centre out, in the order of the collection. Four numbers a card, in ball radii: x, y, the way it stands, its side. */
export function whole(count: number): Float32Array {
  const line = spiral(count, 0.012), slots = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const r = radiusAt(line, i), a = angleAt(line, i);
    slots.set([r * Math.cos(a), r * Math.sin(a), a, line.pitch], i * 4);
  }
  return slots;
}

/** A slice of a fan: where it begins and ends, and how far out each ring of its cards reaches. */
export interface Slice { from: number; to: number }
export interface Fan {
  /** Distance from the middle, angle and side of each card, in the same order as the cards that were given. */
  cards: { id: number; away: number; angle: number; side: number }[];
  slices: Slice[];
  /** How far the last ring reaches, and the depth of one ring. */
  reach: number;
  deep: number;
}

/**
 * Slices side by side, each as wide as its number of cards. A slice is filled in rings from the core to the rim, in the order given,
 * and every ring is full: its cards share the room between the two edges of the slice, so all slices have the same rings and nothing is ragged.
 * `sweep` is negative against the clock. `gap` is the room between two slices, the same at the core as at the rim. `most` is the largest a card may be.
 */
export function fan(groups: readonly (readonly number[])[], start: number, sweep: number, core: number, rim: number, gap: number, most: number): Fan {
  const n = groups.reduce((sum, g) => sum + g.length, 0), wide = Math.abs(sweep), cards: Fan["cards"] = [], slices: Slice[] = [];
  if (!n) return { cards, slices: groups.map(() => ({ from: start, to: start })), reach: core, deep: 0 };
  const loose = Math.sqrt((wide * (rim * rim - core * core)) / (2 * n)), few = loose > most * 1.01;
  const rings = Math.max(1, few ? Math.ceil((Math.sqrt(core * core + (2 * n * most * most) / wide) - core) / most) : Math.round((rim - core) / loose));
  const deep = few ? most : (rim - core) / rings, away = (k: number) => core + (k + 0.5) * deep;
  // how many of a slice's cards are used up after each ring, as a share: rings further out hold more
  const used = [0];
  for (let k = 0; k < rings; k++) used.push(used[k]! + away(k));
  let from = start;
  for (const g of groups) {
    const to = from + (sweep * g.length) / n, mid = (from + to) / 2;
    slices.push({ from, to });
    let i = 0;
    for (let k = 0; k < rings; k++) {
      const end = Math.round((g.length * used[k + 1]!) / used[rings]!), count = end - i, r = away(k), arc = Math.max(Math.abs(to - from) - gap / r, Math.abs(to - from) * 0.5), step = arc / count;
      for (let j = 0; j < count; j++, i++) cards.push({ id: g[i]!, away: r, angle: mid + Math.sign(sweep) * (j - (count - 1) / 2) * step, side: Math.min(deep, step * r) });
    }
    from = to;
  }
  return { cards, slices, reach: core + rings * deep, deep };
}

/** The same square, turned so that what is on it stays as upright as it can. */
export const upright = (angle: number) => { const q = Math.PI / 2, a = ((angle % q) + q) % q; return a > q / 2 ? a - q : a; };
