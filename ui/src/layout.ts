/** Where everything stands, for any window. The ball is beside the words when there is width, below them when there is height. */
export interface Box { x: number; y: number; w: number; h: number }
export interface Ring { x: number; y: number; r: number }

/** A phone held upright: the smaller sizes of text and keys. */
export const isSmall = (L: Pick<Layout, "W">) => L.W < 600;

export interface Layout {
  W: number;
  H: number;
  /** The ball is below the words. */
  tall: boolean;
  /** Very little height: a phone on its side. */
  low: boolean;
  /** So much room that ordinary text would look lost. */
  vast: boolean;
  /** Height of the top line, and the empty edge around everything. */
  top: number;
  edge: number;
  /** The ball with its ring of neighbours, and the side of one card in the ring. */
  ball: Ring;
  card: number;
  gap: number;
  /** Where on the ring the present card stands: beside the words, or right below them. */
  mark: number;
  /** The line through everything. Words above it are the headline, words below it the facts. On a tall page all words are above it. */
  rule: Box;
  /** All the words of a page. */
  words: Box;
  /** The cover: ball, big word, question, first step. */
  cover: Ring;
  title: Box;
  ask: Box;
  start: Box;
  list: Box;
  /** All lines at once. */
  hold: Hold;
}

/** The page where every question has a line to hold: names and ball share the height of `rows`, the rule of time is below them, the large words along the bottom. */
export interface Hold {
  eye: Ring;
  /** An upright page shows half of the ball, at its right edge. The names are all on the left. */
  half: boolean;
  /** No room for the years under the rule of time. */
  bare: boolean;
  rows: Box;
  years: Box;
  ask: Box;
}

const clamp = (low: number, v: number, high: number) => Math.max(low, Math.min(high, v));

function hold(W: number, H: number, tall: boolean, low: boolean, vast: boolean, top: number, edge: number): Hold {
  // a small phone needs its height for 19 names a finger can tell apart
  const tight = tall && H < 720, foot = low ? 12 : edge, h = tall ? clamp(92, H * (tight ? 0.15 : 0.17), 240) : low ? H * 0.13 : clamp(72, H * 0.125, 190), ask = { x: edge, y: H - foot - h, w: W - edge * 2, h };
  const years = { x: edge, y: ask.y - (tight ? 24 : low ? 27 : vast ? 58 : 42), w: ask.w, h: 0 }, y = top + (low || tight ? 4 : vast ? 14 : 10), rows = { x: edge, y, w: ask.w, h: years.y - (low || tight ? 14 : vast ? 30 : 22) - y };
  return { eye: { x: tall ? W : W / 2, y: rows.y + rows.h / 2, r: Math.min((rows.h / 2) * (tall ? 1 : 0.96), W * (tall ? 0.52 : 0.2)) }, half: tall, bare: tight, rows, years, ask };
}

export function layout(W: number, H: number): Layout {
  const tall = H > W * 1.12, low = !tall && H < 560, vast = !tall && W >= 2100 && H >= 1150;
  if (tall) {
    const wide = W >= 600, edge = wide ? 32 : 16, top = wide ? 64 : 52, r = Math.min(W / 2 - 6, (H - top) * 0.272), ball = { x: W / 2, y: H - r - 8, r };
    const rule = ball.y - r - 18, w = W - edge * 2;
    const big = Math.min(clamp(56, H * 0.135, 190), w * 0.212), titleY = H - big - edge, startY = titleY - 48 - clamp(12, H * 0.022, 30);
    const coverR = Math.min(W / 2 - 10, (startY - top - 116) / 2);
    const askY = top + coverR * 2 + 26;
    return {
      W, H, tall, low, vast, top, edge, ball, card: clamp(20, r * 0.142, 40), gap: 2, mark: -Math.PI / 2,
      rule: { x: edge, y: rule, w, h: 0 }, words: { x: edge, y: top + 14, w, h: rule - top - 14 },
      cover: { x: W / 2, y: top + coverR + 2, r: coverR }, title: { x: edge, y: titleY, w, h: big }, ask: { x: edge, y: askY, w, h: startY - askY - 14 }, start: { x: edge, y: startY, w, h: 48 },
      list: { x: 0, y: top, w: W, h: H - top }, hold: hold(W, H, tall, low, vast, top, edge),
    };
  }
  const edge = low ? 16 : clamp(20, W * 0.0225, vast ? 56 : 40), top = low ? 46 : vast ? 84 : 64, r = Math.min(H / 2 - (low ? 8 : 22), W * 0.275), ball = { x: edge + r, y: H / 2, r };
  const x = ball.x + r + clamp(24, W * 0.031, 56), w = W - edge - x;
  const big = low ? H * 0.24 : clamp(110, H * 0.225, 240), titleY = low ? top + 4 : H - edge - big;
  const coverR = low ? r : Math.min((titleY - 40) / 2, W * 0.24), cover = low ? ball : { x: W / 2, y: 18 + coverR, r: coverR };
  const side = W / 2 - coverR - edge - clamp(28, W * 0.035, 60);
  return {
    W, H, tall, low, vast, top, edge, ball, card: clamp(20, r * 0.103, vast ? 62 : 48), gap: 3, mark: 0,
    rule: { x: ball.x + r + 6, y: ball.y, w: W - edge - ball.x - r - 6, h: 0 }, words: { x, y: top + (low ? 6 : 14), w, h: H - edge - top - (low ? 6 : 14) },
    cover,
    title: low ? { x, y: titleY, w, h: big } : { x: edge, y: titleY, w: W - edge * 2, h: big },
    ask: low ? { x, y: titleY + big + 18, w, h: H * 0.24 } : { x: edge, y: cover.y - 120, w: side, h: 240 },
    start: low ? { x, y: H - 16 - 48, w, h: 48 } : { x: W - edge - side, y: cover.y - 60, w: side, h: 120 },
    list: { x: x - 12, y: top, w: W - x + 12, h: H - top }, hold: hold(W, H, tall, low, vast, top, edge),
  };
}
