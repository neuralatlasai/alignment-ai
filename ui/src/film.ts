/**
 * Colour of a glass (SiO2) film on a silicon wafer, from its thickness and the angle you see it at.
 *
 * Light reflects off the top and the bottom of the film. The two reflections add up for some colours
 * and cancel for others, so thickness alone decides the colour. Nothing here is a chosen swatch.
 */

export type RGB = [number, number, number];

/** Daylight (CIE D65), relative power every 10 nm from 380 to 780 nm. */
const DAYLIGHT = [
  49.98, 54.65, 82.75, 91.49, 93.43, 86.68, 104.86, 117.01, 117.81, 114.86, 115.92, 108.81, 109.35, 107.8, 104.79,
  107.69, 104.41, 104.05, 100, 96.33, 95.79, 88.69, 90.01, 89.6, 87.7, 83.29, 83.7, 80.03, 80.21, 82.28, 78.28,
  69.72, 71.61, 74.35, 61.6, 69.89, 75.09, 63.59, 46.42, 66.81, 63.38,
];

/** Silicon at room temperature, approximate published values: [nm, n, k]. */
const SILICON: ReadonlyArray<readonly [number, number, number]> = [
  [380, 6.5, 0.9], [400, 5.59, 0.3], [420, 5.09, 0.17], [440, 4.79, 0.11], [460, 4.58, 0.077], [480, 4.42, 0.057],
  [500, 4.29, 0.045], [520, 4.19, 0.036], [550, 4.08, 0.028], [600, 3.94, 0.02], [650, 3.84, 0.015],
  [700, 3.77, 0.011], [780, 3.69, 0.007],
];

function silicon(nm: number): [number, number] {
  const last = SILICON.length - 1;
  for (let i = 0; i < last; i++) {
    const a = SILICON[i]!, b = SILICON[i + 1]!;
    if (nm <= b[0]) {
      const t = (nm - a[0]) / (b[0] - a[0]);
      return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    }
  }
  return [SILICON[last]![1], SILICON[last]![2]];
}

/** Refractive index of fused silica (Malitson's formula, wavelength in micrometres). */
function glass(nm: number): number {
  const l2 = (nm / 1000) ** 2;
  return Math.sqrt(
    1 + (0.6961663 * l2) / (l2 - 0.0684043 ** 2) + (0.4079426 * l2) / (l2 - 0.1162414 ** 2) +
      (0.8974794 * l2) / (l2 - 9.896161 ** 2),
  );
}

const lobe = (x: number, mid: number, left: number, right: number) =>
  Math.exp(-0.5 * ((x - mid) / (x < mid ? left : right)) ** 2);

/** The eye's response (CIE 1931), as the curve fit by Wyman, Sloan and Shirley (2013). */
function eye(nm: number): RGB {
  return [
    1.056 * lobe(nm, 599.8, 37.9, 31) + 0.362 * lobe(nm, 442, 16, 26.7) - 0.065 * lobe(nm, 501.1, 20.4, 26.2),
    0.821 * lobe(nm, 568.8, 46.9, 40.5) + 0.286 * lobe(nm, 530.9, 16.3, 31.1),
    1.217 * lobe(nm, 437, 11.8, 36) + 0.681 * lobe(nm, 459, 26, 13.8),
  ];
}

type Complex = [number, number];
const add = (a: Complex, b: Complex): Complex => [a[0] + b[0], a[1] + b[1]];
const sub = (a: Complex, b: Complex): Complex => [a[0] - b[0], a[1] - b[1]];
const mul = (a: Complex, b: Complex): Complex => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const div = (a: Complex, b: Complex): Complex => {
  const d = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
};
const root = (a: Complex): Complex => {
  const m = Math.hypot(a[0], a[1]);
  const re = Math.sqrt((m + a[0]) / 2);
  return [re, (a[1] < 0 ? -1 : 1) * Math.sqrt(Math.max(0, (m - a[0]) / 2))];
};

/** Share of light of one wavelength that comes back, averaged over both polarisations. */
export function reflectance(nm: number, thickness: number, cosAir: number): number {
  const n1 = glass(nm);
  const [n, k] = silicon(nm);
  const n2: Complex = [n, -k];
  const sin2 = 1 - cosAir * cosAir;
  const cosGlass = Math.sqrt(1 - sin2 / (n1 * n1));
  const cosWafer = root(sub([1, 0], div([sin2, 0], mul(n2, n2))));
  const phase = (4 * Math.PI * n1 * thickness * cosGlass) / nm;
  const turn: Complex = [Math.cos(phase), -Math.sin(phase)];
  let total = 0;
  for (const polarisation of ["s", "p"] as const) {
    const s = polarisation === "s";
    const top = s
      ? (cosAir - n1 * cosGlass) / (cosAir + n1 * cosGlass)
      : (n1 * cosAir - cosGlass) / (n1 * cosAir + cosGlass);
    const near: Complex = s ? [n1 * cosGlass, 0] : mul(n2, [cosGlass, 0]);
    const far: Complex = s ? mul(n2, cosWafer) : [n1 * cosWafer[0], n1 * cosWafer[1]];
    const bottom = mul(div(sub(near, far), add(near, far)), turn);
    const r = div(add([top, 0], bottom), add([1, 0], [top * bottom[0], top * bottom[1]]));
    total += (r[0] * r[0] + r[1] * r[1]) / 2;
  }
  return total;
}

/** Camera settings for the "photograph": light level and black point. One pair for every colour on the page. */
export const EXPOSURE = 2.15;
export const BLACK = 0.092;

/** Linear sRGB of the film. */
export function filmLinear(thickness: number, cosAir = 1): RGB {
  let x = 0, y = 0, z = 0, white = 0;
  for (let i = 0; i < DAYLIGHT.length; i++) {
    const nm = 380 + i * 10;
    const light = DAYLIGHT[i]!;
    const seen = eye(nm);
    const back = (reflectance(nm, thickness, cosAir) - BLACK) * EXPOSURE * light;
    x += back * seen[0];
    y += back * seen[1];
    z += back * seen[2];
    white += light * seen[1];
  }
  x /= white; y /= white; z /= white;
  return [
    3.2406 * x - 1.5372 * y - 0.4986 * z,
    -0.9689 * x + 1.8758 * y + 0.0415 * z,
    0.0557 * x - 0.204 * y + 1.057 * z,
  ].map((v) => Math.min(1, Math.max(0, v))) as RGB;
}

export const encode = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
export const decode = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

/** sRGB of the film, 0 to 255. */
export function film(thickness: number, cosAir = 1): RGB {
  return filmLinear(thickness, cosAir).map((v) => Math.round(encode(v) * 255)) as RGB;
}

export const hex = (c: RGB) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");

/** Relative luminance of an sRGB colour (WCAG). */
export const luminance = (c: RGB) =>
  0.2126 * decode(c[0] / 255) + 0.7152 * decode(c[1] / 255) + 0.0722 * decode(c[2] / 255);

export function contrast(a: RGB, b: RGB): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}
