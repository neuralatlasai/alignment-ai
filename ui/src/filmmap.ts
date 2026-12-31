/** A lookup table of film colours: viewing angle across, thickness down. Built once, stored in the page. */
import { film } from "./film.ts";

export const FILM_MAP = { thin: 80, thick: 660, step: 5, slant: 0.55, across: 24 } as const;
export const FILM_ROWS = (FILM_MAP.thick - FILM_MAP.thin) / FILM_MAP.step + 1;

export function filmMap(): Uint8Array {
  const { thin, step, slant, across } = FILM_MAP;
  const out = new Uint8Array(across * FILM_ROWS * 3);
  let at = 0;
  for (let row = 0; row < FILM_ROWS; row++)
    for (let col = 0; col < across; col++)
      for (const v of film(thin + row * step, slant + ((1 - slant) * col) / (across - 1))) out[at++] = v;
  return out;
}
