/**
 * The line everything hangs on. A stop is a number, and the same number names its picture:
 * first every link, then every topic's question, then the two sides of the cover.
 */
import type { Link } from "./data.ts";
import { TOPICS } from "./topics.ts";

export class Line {
  readonly links: readonly Link[];
  /** Stops in reading order. */
  stops: readonly number[] = [];
  private readonly places = new Map<number, number>();

  constructor(links: readonly Link[]) { this.links = links; }

  get length() { return this.stops.length; }

  /** The cover, then each topic's question followed by its links. */
  static full(links: readonly Link[]): number[] {
    const N = links.length, stops = [N + TOPICS.length, N + TOPICS.length + 1];
    let topic = -1;
    links.forEach((l, i) => {
      if (l.topic !== topic) stops.push(N + (topic = l.topic));
      stops.push(i);
    });
    return stops;
  }

  set(stops: readonly number[]) {
    this.stops = stops;
    this.places.clear();
    stops.forEach((s, k) => this.places.set(s, k));
  }

  /** Where a stop is on the line, or the nearest place in reading order if it is not on it. */
  place(stop: number): number {
    const exact = this.places.get(stop);
    if (exact !== undefined) return exact;
    const key = this.key(stop);
    let best = 0, least = Infinity;
    this.stops.forEach((s, k) => { const d = Math.abs(this.key(s) - key); if (d < least) { least = d; best = k; } });
    return best;
  }
  has(stop: number) { return this.places.has(stop); }

  isLink(stop: number) { return stop >= 0 && stop < this.links.length; }
  isTopic(stop: number) { return stop >= this.links.length && stop < this.links.length + TOPICS.length; }
  /** 0 or 1 for the two sides of the cover, otherwise -1. */
  side(stop: number): -1 | 0 | 1 { const k = stop - this.links.length - TOPICS.length; return k === 0 ? 0 : k === 1 ? 1 : -1; }
  /** The topic a stop belongs to, or -1 on the cover. */
  topic(stop: number) { return this.isLink(stop) ? this.links[stop]!.topic : this.isTopic(stop) ? stop - this.links.length : -1; }

  private firsts: number[] | undefined;
  /** A number that grows along the full line. */
  private key(stop: number) {
    if (this.isLink(stop)) return stop;
    this.firsts ??= TOPICS.map((_, t) => this.links.findIndex((l) => l.topic === t));
    return this.isTopic(stop) ? this.firsts[this.topic(stop)]! - 0.5 : -3 + this.side(stop);
  }
}
