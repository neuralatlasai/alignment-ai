// What the page needs to know about the headline typeface, read from its outlines when the page is built.
// A browser reports where the ink of a letter starts only in steps of 1/64 of the type size: five pixels on the cover.
import { create } from "fontkit";

const WIDTHS = [50, 75, 100, 125, 150], STRIPS = 6, STEPS = 16;
/** Widths add up over a long word, so they keep a tenth of a unit. */
const fine = (v) => Math.round(v * 10) / 10;

/** Points along a letter's outline, close enough together that no strip of it is missed. */
function* walk(commands) {
  let x = 0, y = 0, first = [0, 0];
  for (const { command, args: a } of commands) {
    const from = [x, y], to = command === "closePath" ? first : a.slice(-2);
    if (command === "moveTo") first = to;
    else for (let i = 0; i <= STEPS; i++) {
      const t = i / STEPS, u = 1 - t;
      yield [0, 1].map((k) =>
        command === "quadraticCurveTo" ? u * u * from[k] + 2 * u * t * a[k] + t * t * to[k]
        : command === "bezierCurveTo" ? u ** 3 * from[k] + 3 * u * u * t * a[k] + 3 * u * t * t * a[2 + k] + t ** 3 * to[k]
        : u * from[k] + t * to[k]);
    }
    [x, y] = to;
  }
}

/**
 * For each letter: its set width at five widths, the empty space at its left and at its right at the same five,
 * then how far it reaches over the baseline and under it in six upright strips. A space has only its widths.
 * For each pair of letters that stand closer or further apart than their widths say: by how much, at five widths.
 * All in units of the typeface.
 */
export function letters(files, text) {
  const faces = files.map((file) => create(file)), sets = faces.map((face) => WIDTHS.map((wdth) => face.getVariation({ wght: 900, wdth }))), out = {}, pairs = {}, home = new Map();
  for (const ch of [...new Set(text)].sort()) {
    const code = ch.codePointAt(0), cuts = sets[faces.findIndex((face) => face.hasGlyphForCodePoint(code))];
    if (!cuts) throw new Error(`The headline typeface has no ${ch}`);
    const of = cuts.map((cut) => cut.glyphForCodePoint(code)), normal = of[2], { minX, maxX } = normal.bbox, wides = of.map((g) => g.advanceWidth);
    home.set(ch, { cuts, wides });
    if (!(maxX > minX)) { out[ch] = wides.map(fine); continue; }
    const over = Array(STRIPS).fill(-9999), under = Array(STRIPS).fill(-9999), wide = normal.advanceWidth;
    for (const [x, y] of walk(normal.path.commands)) {
      const s = Math.max(0, Math.min(STRIPS - 1, Math.floor((x / wide) * STRIPS)));
      over[s] = Math.max(over[s], y);
      under[s] = Math.max(under[s], -y);
    }
    out[ch] = [...wides.map(fine), ...of.map((g) => g.bbox.minX), ...of.map((g) => g.advanceWidth - g.bbox.maxX), ...over, ...under].map((v, i) => (i < 5 ? v : Math.round(v)));
  }
  for (const [a, x] of home) for (const [b, y] of home) {
    if (x.cuts !== y.cuts) continue;
    const by = (k) => Math.round(x.cuts[k].layout(a + b).advanceWidth - x.wides[k] - y.wides[k]);
    if (by(0) || by(4)) pairs[a + b] = WIDTHS.map((_, k) => by(k));
  }
  return { em: faces[0].unitsPerEm, letters: out, pairs };
}
