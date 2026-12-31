/** The same line, unrolled straight down. The row on the reading line is the card at the mark of the ring. Only rows in view exist. */
import { dateText, KINDS, type Link, number, siteOf } from "./data.ts";
import { h, icon } from "./dom.ts";
import { flush } from "./flush.ts";
import type { Line } from "./line.ts";
import { TILE } from "./stage/stage.ts";
import { lines } from "./lines.ts";
import { TOPICS } from "./topics.ts";

interface Slot { el: HTMLElement; go: HTMLButtonElement; name: HTMLElement; small: HTMLElement; out: HTMLAnchorElement; item: number; y: number }

export class List {
  /** Place on the line of the first row: the cover has none. */
  first = 0;
  /** The link that a line of thought is about, or -1. */
  root = -1;
  private stops: readonly number[] = [];
  private counts: readonly number[] = [];
  private readonly slots: Slot[] = [];
  private row = 64;
  /** Height of the reading line inside the list. */
  private mark = 0;
  /** Size of a small picture, and the empty edge before it. */
  private pic = 44;
  private left = 8;
  /** True while the page itself moves the list. */
  /** Where the list goes by itself, and until when that may take. */
  private own = 0;
  private quiet = 0;
  private now = -1;
  private readonly line: Line;
  private readonly links: readonly Link[];
  private readonly scroller: HTMLElement;
  private readonly rows: HTMLElement;
  private readonly title = h("h2", { class: "head" });

  constructor(scroller: HTMLElement, rows: HTMLElement, line: Line, moved: () => void) {
    this.scroller = scroller;
    this.rows = rows;
    this.line = line;
    this.links = line.links;
    rows.append(this.title);
    scroller.addEventListener("scroll", () => {
      this.fill();
      const now = performance.now();
      if (now > this.quiet) return moved();
      // it is there: whatever still moves after the last small step is the reader
      if (Math.abs(scroller.scrollTop - this.own) < 2) this.quiet = Math.min(this.quiet, now + 120);
    }, { passive: true });
    // a hand on the list always has the last word
    for (const hand of ["wheel", "pointerdown", "touchstart"]) scroller.addEventListener(hand, () => { this.quiet = 0; }, { passive: true });
  }

  /** `mark` is where the reading line is, from the top of the list. */
  resize(row: number, mark: number, pic: number, left: number) {
    this.row = row; this.mark = mark; this.pic = pic; this.left = left;
    this.high();
  }
  private high() {
    const below = Math.max(0, this.scroller.clientHeight - this.mark - this.row / 2);
    this.rows.style.height = this.mark - this.row / 2 + this.stops.length * this.row + below + "px";
  }
  /** Room above the first row. */
  get lead() { return this.mark - this.row / 2; }

  /** Large words above the first row, when there is room for them. They end where every other page ends. */
  open(text: string, edge: number) {
    const wide = this.scroller.clientWidth - 12 - edge, high = this.lead - 46;
    const room = high >= 60 && wide >= 120;
    this.title.hidden = !text;
    // where there is no room to show it, it is still said
    this.title.classList.toggle("heard", !room);
    if (!room) { this.title.style.cssText = ""; this.title.textContent = text; }
    if (!text || !room) return;
    const set = flush(text.split(" "), wide, high, Math.max(132, wide * 0.17));
    lines(this.title, set, high, (t) => [document.createTextNode(t)]);
    this.title.style.cssText = `left:12px;top:10px;width:${wide}px;height:${high}px`;
  }

  set(counts: readonly number[]) {
    this.first = this.line.side(this.line.stops[0] ?? 0) === 0 ? 2 : 0;
    this.stops = this.line.stops.slice(this.first);
    this.counts = counts;
    for (const s of this.slots) s.item = NaN;
    this.high();
    this.fill();
  }

  /** The place on the line that stands on the reading line now. Can be between two. */
  get dial() { return this.first + Math.max(0, Math.min(this.stops.length - 1, this.scroller.scrollTop / this.row)); }

  /** Bring a place to the reading line. */
  show(place: number, smooth = false) {
    const { scroller } = this, top = Math.max(0, place - this.first) * this.row;
    this.own = Math.min(top, scroller.scrollHeight - scroller.clientHeight);
    this.quiet = performance.now() + (smooth ? 2000 : 120);
    scroller.scrollTo({ top, behavior: smooth ? "smooth" : "instant" });
    this.fill();
  }

  /** Which row is lit. */
  light(place: number) {
    this.now = place - this.first;
    for (const s of this.slots) s.el.classList.toggle("now", s.item === this.now);
  }

  fill() {
    const high = this.scroller.clientHeight, top = this.scroller.scrollTop - this.lead;
    if (!high) return;
    // the large words belong to the beginning: they go as soon as the rows start to move under the edge
    this.title.style.opacity = String(Math.max(0, 1 - this.scroller.scrollTop / (this.row * 0.5)));
    const first = Math.max(0, Math.floor(top / this.row) - 2), count = Math.ceil(high / this.row) + 5;
    while (this.slots.length < count) this.slots.push(this.make());
    this.slots.forEach((s, k) => {
      // each slot keeps the row that falls to it, so rows in view are not rebuilt while scrolling
      const item = first + ((((k - first) % this.slots.length) + this.slots.length) % this.slots.length), stop = this.stops[item];
      s.el.hidden = stop === undefined;
      if (stop === undefined) { s.item = NaN; return; }
      if (s.item === item) return;
      s.item = item;
      s.y = NaN;
      s.el.style.transform = `translateY(${this.lead + item * this.row}px)`;
      s.el.classList.toggle("now", item === this.now);
      s.el.classList.toggle("root", stop === this.root);
      const t = this.line.topic(stop), topic = this.line.isTopic(stop), l = this.links[stop];
      s.el.classList.toggle("open", topic);
      s.go.dataset.go = String(stop);
      s.name.textContent = topic ? TOPICS[t]!.question : l!.headline;
      s.small.textContent = topic ? `${TOPICS[t]!.name}, ${number(this.counts[t]!)}` : [l!.source, KINDS[l!.kind], dateText(l!.date, true)].filter(Boolean).join(", ");
      s.out.hidden = topic;
      if (l) { s.out.href = l.url; s.out.setAttribute("aria-label", `Read at ${siteOf(l.url)}: ${l.headline}`); }
      s.el.setAttribute("aria-posinset", String(item + 1));
      s.el.setAttribute("aria-setsize", String(this.stops.length));
    });
  }

  /** The small pictures of the rows. They trail a little behind and then fall in line. Returns the next free place in `out`, and whether any still moves. */
  tiles(out: Float32Array, at: number, seconds: number, folded: (stop: number) => boolean, still: boolean): [at: number, moving: boolean] {
    const box = this.scroller.getBoundingClientRect(), top = this.scroller.scrollTop, soft = still ? 1 : 1 - Math.exp(-seconds * 16);
    let moving = false;
    for (const s of this.slots) {
      if (Number.isNaN(s.item)) continue;
      const goal = box.y + this.lead + (s.item + 0.5) * this.row - top;
      s.y = Number.isNaN(s.y) || Math.abs(goal - s.y) > this.row * 3 ? goal : s.y + (goal - s.y) * soft;
      if (Math.abs(goal - s.y) > 0.2) moving = true; else s.y = goal;
      // shrink away under the edge above
      const size = this.pic * Math.min(1, Math.max(0, (s.y - box.y) / (this.pic / 2)));
      if (size < 1 || s.y > box.bottom + this.pic) continue;
      const lean = Math.max(-0.5, Math.min(0.5, (goal - s.y) * 0.012));
      out.set([box.x + this.left + this.pic / 2, s.y, size, lean, this.stops[s.item]!, 0, 0, folded(this.stops[s.item]!) ? 0.34 : 0], at++ * TILE);
    }
    return [at, moving];
  }

  private make(): Slot {
    const name = h("b"), small = h("small"), go = h("button", {}, name, small), out = h("a", { target: "_blank", rel: "noopener" }, icon("out")), el = h("div", { class: "item", role: "listitem" }, go, out);
    this.rows.append(el);
    return { el, go, name, small, out, item: NaN, y: NaN };
  }
}
