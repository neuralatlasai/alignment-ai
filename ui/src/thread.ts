/** What a piece of work stands on, and what was built on it: the closest links before and after it. `pipeline/close.py` finds them by comparing the full texts. */
import type { Link } from "./data.ts";

/** How many there can be on each side, and what stands for none. The build uses the same two numbers. */
export const EACH = 6, NONE = 0xffff;

export interface Thread {
  /** The closest first. A link without a date has no before and after, only what is near it. */
  until: number[];
  since: number[];
  near: number[];
}

export class Threads {
  private readonly links: readonly Link[];
  private readonly ids: Uint16Array;

  constructor(links: readonly Link[], packed: Uint8Array) {
    this.links = links;
    this.ids = new Uint16Array(packed.buffer, packed.byteOffset, packed.byteLength / 2);
  }

  of(link: number): Thread {
    const part = (side: number) => [...this.ids.subarray((link * 2 + side) * EACH, (link * 2 + side + 1) * EACH)].filter((i) => i !== NONE), first = part(0);
    return this.links[link]!.date ? { until: first, since: part(1), near: [] } : { until: [], since: [], near: first };
  }

  /** All of it as one line through time, with the link itself in its place. */
  line(link: number): number[] {
    const { until, since, near } = this.of(link), inTime = (of: number[]) => of.sort((a, b) => (this.links[a]!.date < this.links[b]!.date ? -1 : this.links[a]!.date > this.links[b]!.date ? 1 : a - b));
    return [...inTime(until), link, ...inTime(since), ...inTime(near)];
  }
}
