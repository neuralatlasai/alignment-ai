/**
 * One unbroken line, wound from the centre out. Every card takes the same length of line,
 * and the line is exactly one card wide, so nearly square cards fill the disc.
 * Lengths are in disc radii. Angles grow clockwise on screen.
 */
export const TAU = Math.PI * 2;

export interface Spiral { count: number; hole: number; pitch: number }

export const spiral = (count: number, hole: number): Spiral =>
  ({ count, hole, pitch: Math.sqrt((Math.PI * (1 - hole * hole)) / count) });

export const radiusAt = (s: Spiral, i: number) => Math.sqrt(s.hole * s.hole + ((i + 0.5) * s.pitch * s.pitch) / Math.PI);
export const angleAt = (s: Spiral, i: number) => (TAU * (radiusAt(s, i) - s.hole)) / s.pitch;

/** Shortest signed way from one angle to another. */
export const shortest = (from: number, to: number) => ((((to - from + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
