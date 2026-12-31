/** The ring of neighbours around the ball. The present card stands at the mark, the ones before and after it go around. */
import type { Layout } from "./layout.ts";
import { shortest, TAU } from "./spiral.ts";
import { TILE } from "./stage/stage.ts";

export interface Hover { place: number; much: number }
/** A card that has left the line: which place, how far it has gone (0 to 1), and the way it leans. */
export interface Stray { place: number; much: number; lean: number }

/** How many cards go around, and the angle from one to the next. */
const many = (L: Layout) => Math.floor((TAU * (L.ball.r - L.card / 2)) / (L.card + L.gap));
export const stepOf = (L: Layout) => TAU / many(L);

/** Lay the ring out. `dial` is the place at the mark and can lie between two cards. `open` is how much of a ring there is. */
export function ring(out: Float32Array, at: number, L: Layout, ball: { x: number; y: number; r: number }, stops: readonly number[], dial: number, open: number, hover: Hover, strays: readonly Stray[], folded: (stop: number) => boolean): number {
  const n = many(L), step = TAU / n, half = (n - 1) / 2, s = L.card, from = Math.max(0, Math.ceil(dial - half)), to = Math.min(stops.length - 1, Math.floor(dial + half));
  const put = (k: number) => {
    const d = k - hover.place, bump = hover.much * Math.exp((-d * d) / 2.6), push = hover.much * Math.sign(d) * (1 - Math.exp(-Math.abs(d) / 1.3)) * 0.62;
    // the two ends of the visible stretch taper off, so the line never seems to close
    const end = Math.min(1, 0.3 + (half + 0.5 - Math.abs(k - dial)) * 0.24), size = s * end * open * (1 + bump * 0.95), a = L.mark + (k - dial + push * end) * step;
    const stray = strays.find((v) => v.place === k), gone = stray?.much ?? 0;
    const r = ball.r - s / 2 + (1 - open) * s * 0.5 + bump * s * 0.42 + gone * s * 0.24;
    out.set([ball.x + Math.cos(a) * r, ball.y + Math.sin(a) * r, size, a - L.mark + gone * (stray?.lean ?? 0), stops[k]!, 0, 0, folded(stops[k]!) ? 0.36 : 0], at++ * TILE);
  };
  // whatever is out of line, and then whatever is under the hand, is drawn on top of its neighbours
  const last = hover.much > 0.01 ? Math.round(hover.place) : -9, loose = strays.map((v) => v.place).filter((k) => k >= from && k <= to && Math.abs(k - last) > 1);
  for (let k = from; k <= to; k++) if (Math.abs(k - last) > 1 && !loose.includes(k)) put(k);
  for (const k of loose) put(k);
  for (const k of [last - 1, last + 1, last]) if (last >= 0 && k >= from && k <= to) put(k);
  return at;
}

/** The place on the ring under a point, or undefined when the point is not on the ring. `slack` widens the band. */
export function placeUnder(L: Layout, dial: number, x: number, y: number, slack: number): number | undefined {
  const dx = x - L.ball.x, dy = y - L.ball.y, d = Math.hypot(dx, dy);
  if (d < L.ball.r - L.card - slack || d > L.ball.r + slack) return undefined;
  return dial + shortest(L.mark, Math.atan2(dy, dx)) / stepOf(L);
}
export const angleTo = (L: Layout, x: number, y: number) => Math.atan2(y - L.ball.y, x - L.ball.x);
