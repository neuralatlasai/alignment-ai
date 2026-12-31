/** Which colours a picture wears: in its topic's part of the rainbow, easy to read, and unlike its neighbours. Used while building the page. */
import { type RGB, contrast, decode, film } from "../film.ts";
import { AMBER_RGB, INK_RGB } from "../colours.ts";
import { TOPICS } from "../topics.ts";
import { WEAR } from "./recipe.ts";

const INK = INK_RGB, AMBER = AMBER_RGB;

/** Even steps for the eye (OKLab). */
function lab([r, g, b]: RGB): readonly [number, number, number] {
  const [R, G, B] = [decode(r / 255), decode(g / 255), decode(b / 255)];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
interface Colour { rgb: RGB; lab: readonly [number, number, number] }
const colour = (rgb: RGB): Colour => ({ rgb, lab: lab(rgb) });
const apart = (a: Colour, b: Colour) => Math.hypot(a.lab[0] - b.lab[0], a.lab[1] - b.lab[1], a.lab[2] - b.lab[2]);
const ink = colour(INK), amber = colour(AMBER);

/** The film nearest to a thickness that fits in one byte, and its colour. */
const films = new Map<number, Colour>();
const filmAt = (nm: number) => { const k = Math.max(86, Math.min(656, Math.round((nm - 80) / 3) * 3 + 80)); if (!films.has(k)) films.set(k, colour(film(k))); return [k, films.get(k)!] as const; };
const SECONDS = [98, 116, 140, 180, 236, 256, 276, 292, 310, 336, 362, 400, 420, 440, 458, 480, 500, 524, 560, 600, 630];

export interface Dress { wear: number; films: readonly [number, number]; colours: readonly Colour[] }

/** What some crafts need to look like what they are. */
const NEEDS: Record<string, (wear: readonly number[]) => number> = {
  xray: (w) => (w[0] === 1 ? 0.5 : -0.4), shards: (w) => (w[2] === 2 ? 0.45 : -0.2), engrave: (w) => (w[0] === 1 ? -0.2 : 0.15), ridges: (w) => (w[0] === 1 ? 0.25 : 0),
};

/** Everything a topic can wear that is easy to read. */
const wardrobes = new Map<number, (Dress & { step: number })[]>();
function wardrobe(topic: number) {
  let all = wardrobes.get(topic);
  if (all) return all;
  wardrobes.set(topic, all = []);
  for (const step of [-2, -1, 0, 1, 2]) {
    const [g, G] = filmAt(TOPICS[topic]!.film + step * 11);
    for (const second of SECONDS) {
      const [s, S] = filmAt(second);
      if (apart(G, S) < 0.13) continue;
      const four = [G, ink, amber, S];
      WEAR.forEach((w, wear) => {
        const c = w.map((k) => four[k]!), [back, front, detail, extra] = c as [Colour, Colour, Colour, Colour];
        if (contrast(front.rgb, back.rgb) < 3.8 || contrast(detail.rgb, front.rgb) < 2.8 || contrast(extra.rgb, front.rgb) < 1.8) return;
        if (apart(extra, back) < 0.12 || apart(detail, extra) < 0.1 || apart(detail, back) < 0.08) return;
        all!.push({ wear, films: [g, s], colours: c, step });
      });
    }
  }
  return all;
}

export function dress(topic: number, craft: string, before: readonly Dress[], chance: () => number): Dress {
  let best: Dress | undefined, top = -Infinity;
  for (const d of wardrobe(topic)) {
    let score = chance() * 0.5 - Math.abs(d.step) * 0.03 + (NEEDS[craft]?.(WEAR[d.wear]!) ?? 0);
    before.forEach((b, k) => {
      const near = 1 / (k + 1), [back, front, , extra] = d.colours;
      score += (Math.min(0.35, apart(back!, b.colours[0]!)) * 2.6 + Math.min(0.3, apart(front!, b.colours[1]!)) * 1.1 + Math.min(0.2, apart(extra!, b.colours[3]!))) * near;
    });
    if (score > top) { top = score; best = d; }
  }
  return best!;
}

/** Page colours that carry text: ink by day, amber by night. 0 is plain amber or plain ink. */
const pages = [[INK, amber, 5.6], [AMBER, ink, 6]].map(([text, plain, least]) => {
  const all: { nm: number; colour: Colour }[] = [{ nm: 0, colour: plain as Colour }];
  for (let k = 86; k <= 656; k += 6) { const [nm, colour] = filmAt(k); if (contrast(colour.rgb, text as RGB) >= (least as number)) all.push({ nm, colour }); }
  return all;
});

/** A page colour for every picture on the line: unlike the pages before it and unlike the picture's own ground, and best of all a colour the picture already wears. */
export function grounds(line: readonly { wear: number; films: readonly [number, number] }[]): [number, number][] {
  const out: [number, number][] = line.map(() => [0, 0]);
  pages.forEach((all, scheme) => {
    const used = new Map<number, number>();
    const past: Colour[] = [];
    line.forEach((p, i) => {
      const four = [filmAt(p.films[0])[1], ink, amber, filmAt(p.films[1])[1]], back = four[WEAR[p.wear]![0]]!;
      let best = all[0]!, top = -Infinity;
      for (const c of all) {
        if (c.colour === past[past.length - 1]) continue;
        const own = Math.min(...four.map((f) => (f === back ? 1 : apart(f, c.colour))));
        const score = Math.min(0.22, apart(c.colour, back)) * 3.2 + Math.max(0, 0.12 - own) * 3 - (used.get(c.nm) ?? 0) * 0.006
          + past.slice(-3).reverse().reduce((s, q, k) => s + (Math.min(0.24, apart(c.colour, q)) * 2.4) / (k * 1.4 + 1), 0);
        if (score > top) { top = score; best = c; }
      }
      past.push(best.colour);
      if (past.length > 3) past.shift();
      used.set(best.nm, (used.get(best.nm) ?? 0) + 1);
      if (i % 40 === 39) for (const [k, n] of used) used.set(k, n * 0.6);
      out[i]![scheme] = best.nm;
    });
  });
  return out;
}
