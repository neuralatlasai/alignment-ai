/**
 * All lines at once. Every answer is a card in one ball that has grown from its core out, and every question is a line that holds its slice of it.
 * People have the round end of a line, the ball has the square end. The lines are strings: they swing, they can be plucked, and they go slack when nobody is there.
 */
import { fan, upright } from "./arrange.ts";
import { dateText, type Link, number } from "./data.ts";
import { $, h, wide } from "./dom.ts";
import { flush, stack } from "./flush.ts";
import type { Layout, Ring } from "./layout.ts";
import { lines } from "./lines.ts";
import { TOPICS } from "./topics.ts";

export const ASK = "Which line will you hold?";
const COUNT = TOPICS.length, TAU = Math.PI * 2;
/** Topics on the left of a wide page. The rest are on the right. */
const LEFT = 10;
/** The hole in the middle, as a share of the ball, and how far a held slice comes out. */
const CORE = 0.17, OUT = 0.055;
/** The largest a card gets when there are few. */
const LARGE = 44;
/** How far a string gives before it slips off the hand. */
const GIVE = 15;

const clamp = (low: number, v: number, high: number) => Math.max(low, Math.min(high, v));
const smooth = (t: number) => { const v = clamp(0, t, 1); return v * v * (3 - 2 * v); };

/** One line, from a name to a slice. */
interface Rein {
  /** Where people have it. */
  x: number; y: number;
  /** The middle of its slice. */
  angle: number;
  /** When each of its cards came, and how far out it is. The oldest first. */
  when: number[]; far: number[];
  /** How far its cards reach now. */
  reach: number;
  /** How far its slice is out, and how fast that changes. */
  out: number; speed: number;
  /** How wide it swings, and where in the swing it is. */
  wide: number; swing: number;
  /** Where a hand has hold of it. */
  hand: { x: number; y: number } | undefined;
  /** The side of it the pointer was on. 0 when it was past one of the ends. */
  side: number;
  /** Where its square end is. */
  kx: number; ky: number;
}

/** Stretches of time on the rule: no date at all, everything up to 2022, and one for each year since. */
const YEARS = ["No date", "to 2022", "2023", "2024", "2025", "2026"], SHORT = ["?", "to ’22", "’23", "’24", "’25", "’26"];
const yearOf = (date: string) => (date ? clamp(1, Number(date.slice(0, 4)) - 2021, YEARS.length - 1) : 0);

export class Field {
  /** Four numbers a card, in radii of this ball: x, y, the way it stands, its side. */
  readonly slots: Float32Array;
  /** When each card came, as a share of all that are shown. */
  readonly when: Float32Array;
  /** For the stage: how far each slice is out, x and y, and how much it is lit. */
  readonly parts = new Float32Array(COUNT * 3);
  /** The topic whose line is held, or -1. */
  held = -1;
  /** How much of the ball is there: 1 is today. */
  until = 1;
  /** Something was plucked: which line, and how hard from 0 to 1. */
  onpluck: (topic: number, hard: number) => void = () => {};

  private readonly links: readonly Link[];
  private readonly byDate: readonly number[];
  private shown: number[] = [];
  private box: Layout["hold"] | undefined;
  private side = 1;
  private readonly reins: Rein[] = TOPICS.map(() => ({ x: 0, y: 0, angle: 0, when: [], far: [], reach: 0, out: 0, speed: 0, wide: 0, swing: 0, hand: undefined, side: 0, kx: 0, ky: 0 }));
  /** Where the ball is on its lines, where the hand pulls it, how much the lines are drawn, and how tight they are. */
  private readonly at = { x: 0, y: 0, lean: 0, vx: 0, vy: 0, vl: 0 };
  private pull: { x: number; y: number } | undefined;
  private tight = 1;
  private gaze = { x: 0, y: 0 };
  private look = { x: 0, y: 0 };
  private wink = 3;
  private wideEye = 0;
  /** The card under the pointer, or -1. */
  over = -1;
  /** For how long it has been, and the card whose headline is along the bottom. Without `reads` that never happens. */
  private rested = 0;
  private read = -1;
  private reads = false;
  /** Whether a hand is near a line, and for how long it has not been. */
  private near = false;
  private idle = 0;
  private said = "";
  private readonly rows = $("#reins-rows");
  private readonly years = $("#years");
  private readonly words = $("#ask");
  private readonly made = new Map<string, HTMLElement>();
  private readonly paths = [...document.querySelectorAll<SVGPathElement>("#reins path")] as [thin: SVGPathElement, thick: SVGPathElement, blur: SVGPathElement, ends: SVGPathElement, way: SVGPathElement, dots: SVGPathElement, white: SVGPathElement, black: SVGPathElement];
  private kept: readonly number[] = [];
  /** Something about the still parts changed. */
  private stale = true;

  constructor(links: readonly Link[]) {
    this.links = links;
    this.slots = new Float32Array(links.length * 4);
    this.when = new Float32Array(links.length);
    this.byDate = links.map((_, i) => i).sort((a, b) => (links[a]!.date < links[b]!.date ? -1 : links[a]!.date > links[b]!.date ? 1 : a - b));
  }

  /** Make the ball and its lines for a window. `on` says which links are in it, `title` what stands below when no line is held. */
  lay(L: Layout, on: (link: number) => boolean, title: string) {
    const box = this.box = L.hold, { eye, rows, half } = box, n = COUNT, small = L.W < 600;
    const groups = TOPICS.map((): number[] => []), shown = this.shown = this.byDate.filter(on);
    this.slots.fill(0);
    this.when.fill(0);
    shown.forEach((i, k) => { groups[this.links[i]!.topic]!.push(i); this.when[i] = (k + 0.5) / shown.length; });

    /* the ball */
    const core = eye.r * CORE, gap = small ? 1.5 : L.vast ? 4 : 2.5, area = (eye.r ** 2 - core ** 2) / 2, top = -Math.PI / 2;
    const sum = (g: readonly number[][]) => g.reduce((s, v) => s + v.length, 0), pitch = (sweep: number, g: readonly number[][]) => (sum(g) ? Math.sqrt((sweep * area) / sum(g)) : LARGE);
    const a = groups.slice(0, half ? n : LEFT), b = groups.slice(half ? n : LEFT), left = half ? Math.PI : clamp(0.97 * Math.PI, (TAU * sum(a)) / Math.max(1, shown.length), 1.03 * Math.PI), start = half ? top : top + (left - Math.PI) / 2;
    const most = Math.min(LARGE, pitch(left, a), half ? LARGE : pitch(TAU - left, b)), fans = [fan(a, start, -left, core, eye.r, gap, most), ...(half ? [] : [fan(b, start, TAU - left, core, eye.r, gap, most)])];
    for (const r of this.reins) { r.when = []; r.far = []; }
    for (const f of fans) for (const c of f.cards) {
      const r = this.reins[this.links[c.id]!.topic]!;
      this.slots.set([(Math.cos(c.angle) * c.away) / eye.r, (Math.sin(c.angle) * c.away) / eye.r, upright(c.angle), c.side / eye.r], c.id * 4);
      r.when.push(this.when[c.id]!);
      r.far.push(c.away + f.deep / 2);
    }
    fans.flatMap((f) => f.slices).forEach((s, t) => { this.reins[t]!.angle = (s.from + s.to) / 2; });
    this.side = most;

    /* the names: one block at each edge, as high as the ball */
    const sideRows = half ? n : LEFT, tag = small ? 32 : L.vast ? 50 : 38, least = small ? 26 : L.low ? 50 : 92;
    const room = Math.max(60, (half ? eye.x - eye.r - rows.x : eye.x - eye.r - rows.x) - tag - least), step = rows.h / sideRows, cap = step * (small ? 0.56 : 0.66);
    const set = stack(TOPICS.map((t) => t.short), room, cap * n, 0, false), high = set.up * set.size, place = (k: number, of: number) => rows.y + high / 2 + (k * (rows.h - high)) / (of - 1);
    this.rows.replaceChildren(...TOPICS.map((t, k) => {
      const right = !half && k >= LEFT, y = right ? place(k - LEFT, n - LEFT) : place(k, sideRows), tall = right ? rows.h / (n - LEFT) : step, r = this.reins[k]!, many = groups[k]!.length;
      const name = h("span", { class: "head", "aria-hidden": "true" }), li = h("li", { class: right ? "right" : "" }, h("button", { "data-go": this.links.length + k, "data-line": k, "aria-label": `${t.name}, ${number(many)}. ${t.question}` }, name), h("small", { "aria-hidden": "true" }, number(many)));
      li.style.cssText = `top:${(y - tall / 2).toFixed(1)}px;height:${tall.toFixed(1)}px;--wide:${set.wide.toFixed(1)}px;--high:${high.toFixed(1)}px`;
      lines(name, { ...set, lines: [set.lines[k]!] }, high, (s) => [document.createTextNode(s)]);
      li.classList.toggle("none", !many);
      r.x = right ? rows.x + rows.w - set.wide - tag : rows.x + set.wide + tag;
      r.y = y;
      r.side = 0;
      r.hand = undefined;
      return li;
    }));

    /* the rule of time and the large words */
    this.years.style.cssText = `left:${box.years.x}px;top:${box.years.y - 22}px;width:${box.years.w}px`;
    this.years.replaceChildren(h("i"), ...(small ? SHORT : YEARS).map((y) => h("span", {}, y)), h("b"));
    this.words.style.cssText = `left:${box.ask.x}px;top:${box.ask.y}px;width:${box.ask.w}px;height:${box.ask.h}px`;
    this.words.replaceChildren();
    this.made.clear();
    this.title = title;
    this.said = "";
    this.held = this.over = this.read = -1;
    this.speak();
    this.stretch();
    this.stale = true;
  }
  private title = ASK;

  /** Where the middle of this ball is right now, as seen from another. For the stage. */
  from(ball: Ring): [number, number, number, number] {
    const { eye } = this.box!;
    return [(eye.x + this.at.x - ball.x) / ball.r, (eye.y + this.at.y - ball.y) / ball.r, eye.r / ball.r, this.at.lean];
  }
  get card() { return this.side; }

  /* ---------- words ---------- */

  /** Put the right words along the bottom: what a card found, the question of a line, or how far things had come. */
  private speak() {
    const card = this.read, rest = this.until < 0.995 ? this.then() : this.title, text = card >= 0 ? this.links[card]!.headline : this.held >= 0 ? TOPICS[this.held]!.question : rest;
    if (text === this.said) return;
    this.said = text;
    // questions come back all the time, headlines hardly ever do
    const key = card >= 0 ? "" : text;
    let el = this.made.get(key);
    if (!el || !key) {
      const { w, h: high } = this.box!.ask;
      if (!el) this.words.append(el = h("p", { class: key ? "head" : "head card" }));
      lines(el, flush(text.split(" "), w, high, 260, this.box!.half ? 2 : 1), high, (s) => [document.createTextNode(s)]);
      this.made.set(key, el);
    }
    for (const e of this.words.children) e.classList.toggle("on", e === el);
  }
  /** The day the ball had grown this far. */
  private then() {
    const i = this.shown[clamp(0, Math.floor(this.until * this.shown.length) - 1, this.shown.length - 1)], date = i === undefined ? "" : this.links[i]!.date;
    return date ? `This far by ${dateText(date)}` : "Before anyone wrote the date";
  }

  /** Where each year begins on the rule: for all, or for the line that is held. */
  private stretch() {
    const own = this.held >= 0 ? this.shown.filter((i) => this.links[i]!.topic === this.held) : this.shown, starts = YEARS.map(() => 0), all = Math.max(1, own.length);
    for (const i of own) for (let y = yearOf(this.links[i]!.date) + 1; y < YEARS.length; y++) starts[y]!++;
    [...this.years.querySelectorAll<HTMLElement>("span")].forEach((s, y) => {
      const from = starts[y]! / all, to = y + 1 < YEARS.length ? starts[y + 1]! / all : 1;
      s.style.transform = `translateX(${(from * this.box!.years.w).toFixed(1)}px)`;
      s.classList.toggle("tight", this.box!.bare || (to - from) * this.box!.years.w < wide(s.textContent!) * (this.box!.years.w > 2000 ? 18 : 13) + 12);
    });
  }

  /* ---------- the hand ---------- */

  /** Take hold of a line, or let go of it. */
  hold(t: number, pluck = true) {
    this.idle = 0;
    if (t >= 0) this.near = true;
    if (t === this.held) return;
    if (t >= 0 && !this.reins[t]!.when.length) t = -1;
    this.held = t;
    if (t >= 0 && pluck && this.reins[t]!.wide < 3 && !this.reins[t]!.hand) this.twang(t, 6);
    for (const li of this.rows.children) li.classList.toggle("on", li === this.rows.children[t]);
    this.speak();
    this.stretch();
  }
  private twang(t: number, by: number) {
    const r = this.reins[t]!;
    r.wide = clamp(-GIVE, by, GIVE);
    r.swing = 0;
    r.hand = undefined;
    this.onpluck(t, Math.abs(r.wide) / GIVE);
  }

  /** The pointer is here. It plucks what it crosses and holds what it is nearest to. With `aloud` the headline of the card under it goes along the bottom. */
  touch(x: number, y: number, aloud: boolean) {
    this.look = { x, y };
    this.reads = aloud;
    this.reins.forEach((r, t) => {
      if (!r.when.length) return;
      const s = (x - r.x) / (r.kx - r.x || 1), inside = s > 0.02 && s < 0.98, d = y - (r.y + (r.ky - r.y) * s), side = inside ? Math.sign(d) || 1 : 0;
      if (r.hand) { if (!inside || Math.abs(d) > GIVE) this.twang(t, d); else r.hand = { x, y }; } else if (inside && r.side && side !== r.side) { if (Math.abs(d) > GIVE) this.twang(t, d); else r.hand = { x, y }; }
      r.side = side;
    });
    this.pick();
  }
  /** What is under the pointer. The ball moves by itself, so this can change while the pointer rests. */
  private pick() {
    const { eye, rows } = this.box!, { x, y } = this.look;
    const dx = x - eye.x - this.at.x, dy = y - eye.y - this.at.y, away = Math.hypot(dx, dy), card = away < eye.r * (1 + OUT) ? this.under(x, y) : -1;
    let t = card >= 0 ? this.links[card]!.topic : this.reins.findIndex((r) => r.hand);
    if (t < 0 && away > eye.r * 0.5 && y > rows.y - 6 && y < rows.y + rows.h + 6) {
      let least = Infinity;
      this.reins.forEach((r, k) => {
        if ((r.x < eye.x) !== (x < eye.x) || !r.when.length) return;
        const s = clamp(0, (x - r.x) / (r.kx - r.x || 1), 1), d = Math.abs(y - (r.y + (r.ky - r.y) * s));
        if (d < least) { least = d; t = k; }
      });
      if (least > (rows.h / LEFT) * 0.75) t = -1;
    }
    if (card !== this.over) { this.over = card; this.rested = 0; }
    this.near = t >= 0;
    if (this.near) this.hold(t);
  }
  /** The pointer is somewhere else on the page. The line stays in the hand a moment longer. */
  away() { this.near = false; this.over = -1; }
  /** The pointer has gone. */
  leave() {
    this.reins.forEach((r, t) => { if (r.hand) this.twang(t, GIVE * 0.8); r.side = 0; });
    this.away();
    this.hold(-1);
  }
  /** Pull the ball. Without a place it is let go. */
  drag(to: { x: number; y: number } | undefined) {
    if (!to && this.pull) for (const r of this.reins) { r.wide = 7; r.swing = 0; }
    this.pull = to;
  }
  inside(x: number, y: number) { const { eye } = this.box!; return Math.hypot(x - eye.x - this.at.x, y - eye.y - this.at.y) < eye.r * 1.02; }

  /** Go to a day: a share of all there is. */
  back(share: number) {
    this.until = clamp(0.004, share, 1);
    this.speak();
    this.stale = true;
    const at = Math.round(this.until * 100);
    this.years.setAttribute("aria-valuenow", String(at));
    this.years.setAttribute("aria-valuetext", at >= 100 ? "Today" : this.then());
  }

  /** The link under a point, or -1. */
  private under(px: number, py: number): number {
    const { eye } = this.box!, { slots, parts, when } = this, c = Math.cos(-this.at.lean), s = Math.sin(-this.at.lean), dx = (px - eye.x - this.at.x) / eye.r, dy = (py - eye.y - this.at.y) / eye.r, x = dx * c - dy * s, y = dx * s + dy * c;
    let best = -1, least = Math.max(this.side * 0.8, 7) / eye.r;
    for (let i = 0; i < this.links.length; i++) {
      if (!slots[i * 4 + 3] || when[i]! > this.until) continue;
      // a slice that is held comes out a little, and must not slip from under the pointer because of that
      const t = this.links[i]!.topic * 3, d = Math.hypot(slots[i * 4]! + parts[t]! - x, slots[i * 4 + 1]! + parts[t + 1]! - y) * (t === this.held * 3 ? 0.4 : 1);
      if (d < least) { least = d; best = i; }
    }
    return best;
  }
  /** Where a card is on the page. */
  spot(i: number): [number, number] {
    const { eye } = this.box!, t = this.links[i]!.topic * 3, x = this.slots[i * 4]! + this.parts[t]!, y = this.slots[i * 4 + 1]! + this.parts[t + 1]!, c = Math.cos(this.at.lean), s = Math.sin(this.at.lean);
    return [eye.x + this.at.x + (x * c - y * s) * eye.r, eye.y + this.at.y + (x * s + y * c) * eye.r];
  }

  /** The reader's own way through it. */
  trace(kept: readonly number[]) { this.kept = kept; this.stale = true; }

  /* ---------- one moment ---------- */

  /**
   * `there`: how much of the ball has arrived. `lone`: for how many seconds nobody has been watching. `calm`: nothing swings.
   * True while anything moves.
   */
  step(dt: number, there: number, lone: number, calm: boolean): boolean {
    if (!this.box) return false;
    const { eye, half } = this.box, { at, reins, parts } = this, slow = (rate: number) => 1 - Math.exp(-dt * rate), held = this.held >= 0;
    let more = this.stale;
    this.stale = false;
    if (!this.near && this.held >= 0) { this.idle += dt; more = true; if (this.idle > 0.42) this.leave(); }
    // the headline follows once the glass comes to rest on a card
    if (this.over < 0 ? this.read >= 0 : this.reads && this.read !== this.over) { this.rested += dt; more = true; if (this.over < 0 || this.rested > 0.05) { this.read = this.over; this.speak(); } }

    // left alone, the lines go slack and the ball drifts off. The moment someone is back they are tight again
    const want = lone > 0 && !calm && there >= 1 ? 0 : 1, was = this.tight;
    this.tight += (want - this.tight) * slow(want ? 16 : 0.9);
    if (Math.abs(want - this.tight) < 0.004) this.tight = want; else more = true;
    if (want && was < 0.8 && this.tight >= 0.8) for (const [t, r] of reins.entries()) { r.wide = 9; r.swing = t; }

    // the ball hangs on all lines at once: a spring
    // a card must stay where it is while someone reads it, so inside the ball nothing gives
    const taken = this.over < 0 ? this.held : -1, mine = taken >= 0 ? reins[taken]! : undefined, slack = 1 - this.tight, pull = this.pull, stretch = pull ? 0.42 / (1 + Math.hypot(pull.x, pull.y) / (eye.r * 1.6)) : 0;
    const to = { x: pull ? pull.x * stretch : mine ? Math.cos(mine.angle) * eye.r * 0.02 : 0, y: (pull ? pull.y * stretch : mine ? Math.sin(mine.angle) * eye.r * 0.02 : 0) + slack * eye.r * 0.07, lean: slack * 0.1 * (half ? 0.5 : 1) };
    if (calm) { at.x = at.y = at.lean = at.vx = at.vy = at.vl = 0; } else {
      const stiff = pull ? 420 : 170, damp = pull ? 30 : 9.5;
      at.vx += ((to.x - at.x) * stiff - at.vx * damp) * dt; at.x += at.vx * dt;
      at.vy += ((to.y - at.y) * stiff - at.vy * damp) * dt; at.y += at.vy * dt;
      at.vl += ((to.lean - at.lean) * stiff - at.vl * damp) * dt; at.lean += at.vl * dt;
      if (Math.abs(at.vx) + Math.abs(at.vy) + Math.abs(at.vl) * 99 + Math.abs(to.x - at.x) + Math.abs(to.y - at.y) > 0.06) more = true; else { at.x = to.x; at.y = to.y; at.lean = to.lean; at.vx = at.vy = at.vl = 0; }
    }

    const c = Math.cos(at.lean), s = Math.sin(at.lean), mx = eye.x + at.x, my = eye.y + at.y, now = Math.min(this.until, there), drawn = smooth(there * 5);
    let thin = "", thick = "", blur = "", ends = "";
    reins.forEach((r, t) => {
      const goal = t === taken ? 1 : 0;
      if (calm) { r.out = goal; r.speed = r.wide = 0; } else {
        r.speed += ((goal - r.out) * 330 - r.speed * 17) * dt; r.out += r.speed * dt;
        if (Math.abs(r.speed) + Math.abs(goal - r.out) > 0.004) more = true; else { r.out = goal; r.speed = 0; }
        if (r.wide) { r.swing += dt * TAU * 8.5; r.wide *= Math.exp(-dt * 4.6); if (Math.abs(r.wide) < 0.25) r.wide = 0; more = true; }
      }
      const lit = held && t !== this.held ? 0.34 : 1, i = t * 3, out = r.out * OUT;
      const shade = calm ? lit : parts[i + 2]! + (lit - parts[i + 2]!) * slow(13);
      if (Math.abs(shade - lit) > 0.004) more = true;
      parts[i] = Math.cos(r.angle) * out; parts[i + 1] = Math.sin(r.angle) * out; parts[i + 2] = shade;
      if (!r.when.length) return;
      // the square end sits on the last ring that is there
      let a = 0, b = r.when.length;
      while (a < b) { const m = (a + b) >> 1; if (r.when[m]! <= now) a = m + 1; else b = m; }
      const reach = a ? r.far[a - 1]! : eye.r * CORE;
      r.reach = calm || !r.reach ? reach : r.reach + (reach - r.reach) * slow(20);
      if (Math.abs(r.reach - reach) > 0.3) more = true;
      const d = r.reach + 4 + out * eye.r, x = Math.cos(r.angle) * d, y = Math.sin(r.angle) * d;
      r.kx = mx + x * c - y * s; r.ky = my + x * s + y * c;

      const x1 = r.x + (r.kx - r.x) * drawn, y1 = r.y + (r.ky - r.y) * drawn, dx = x1 - r.x, dy = y1 - r.y, long = Math.hypot(dx, dy) || 1, nx = -dy / long, ny = dx / long, sag = slack * Math.min(long * 0.13, Math.max(5, this.box!.years.y - 8 - Math.max(r.y, y1)));
      const p = (v: number) => v.toFixed(1), bent = (by: number) => `Q${p((r.x + x1) / 2 + nx * by * 2)} ${p((r.y + y1) / 2 + ny * by * 2 + sag * 2)}`;
      const line = r.hand ? `M${p(r.x)} ${p(r.y)}L${p(r.hand.x)} ${p(r.hand.y)}L${p(x1)} ${p(y1)}` : `M${p(r.x)} ${p(r.y)}${bent(r.wide * Math.cos(r.swing))} ${p(x1)} ${p(y1)}`;
      if (t === this.held) thick = line; else thin += line;
      if (Math.abs(r.wide) > 0.8) blur += `M${p(r.x)} ${p(r.y)}${bent(r.wide)} ${p(x1)} ${p(y1)}${bent(-r.wide)} ${p(r.x)} ${p(r.y)}`;
      const k = this.dot, q = this.dot * 0.9;
      ends += `M${p(r.x - k)} ${p(r.y)}a${k} ${k} 0 1 0 ${2 * k} 0a${k} ${k} 0 1 0 ${-2 * k} 0` + `M${p(x1 - q)} ${p(y1 - q)}h${2 * q}v${2 * q}h${-2 * q}z`;
    });
    const [thinPath, thickPath, blurPath, endsPath] = this.paths;
    thinPath.setAttribute("d", thin); thickPath.setAttribute("d", thick); blurPath.setAttribute("d", blur); endsPath.setAttribute("d", ends);
    if (this.eye(dt, mx, my, there, lone, calm)) more = true;
    this.own(there);
    if (more && this.over >= 0) this.pick();
    this.years.style.setProperty("--at", `${(now * (this.box.years.w - 18)).toFixed(1)}px`);
    return more;
  }
  private get dot() { return this.box!.eye.r < 215 && this.box!.half ? 3 : this.box!.eye.r > 450 ? 6 : 4; }

  /** What is in the middle: it looks at you, more closely when you take a line, and blinks. */
  private eye(dt: number, x: number, y: number, there: number, lone: number, calm: boolean): boolean {
    const { eye } = this.box!, r = eye.r * CORE * 0.86 * smooth(there * 4), away = lone > 0 && !calm, k = 1 - Math.exp(-dt * 12);
    const dx = this.look.x - x, dy = this.look.y - y, far = Math.hypot(dx, dy) || 1, much = Math.min(1, far / (eye.r * 0.9)), goal = away ? { x: 0.2, y: 1 } : { x: (dx / far) * much, y: (dy / far) * much };
    this.gaze.x += (goal.x - this.gaze.x) * k; this.gaze.y += (goal.y - this.gaze.y) * k;
    const big = this.held >= 0 ? 1 : 0;
    this.wideEye += (big - this.wideEye) * k;
    let shut = 0;
    if (!calm) { this.wink -= dt; if (this.wink < -0.18) this.wink = 2.6 + Math.random() * 4; if (this.wink < 0) shut = 1 - Math.abs(this.wink + 0.09) / 0.09; if (away) shut = Math.max(shut, 0.52 * (1 - this.tight)); }
    const side = r * (0.44 + 0.1 * this.wideEye), room = r * 0.97 - side * 1.3, px = x + this.gaze.x * room, py = y + this.gaze.y * room, lid = y - r + 2 * r * shut, white = this.paths[6], black = this.paths[7], p = (v: number) => v.toFixed(1);
    const half = Math.sqrt(Math.max(0, r * r - (lid - y) ** 2));
    white.setAttribute("d", shut > 0.985 || r < 1 ? "" : shut > 0.01 ? `M${p(x + half)} ${p(lid)}A${p(r)} ${p(r)} 0 ${shut < 0.5 ? 1 : 0} 1 ${p(x - half)} ${p(lid)}z` : `M${p(x - r)} ${p(y)}a${p(r)} ${p(r)} 0 1 0 ${p(2 * r)} 0a${p(r)} ${p(r)} 0 1 0 ${p(-2 * r)} 0`);
    const top = Math.max(py - side, lid);
    black.setAttribute("d", top < py + side && shut < 0.985 && r >= 1 ? `M${p(px - side)} ${p(top)}H${p(px + side)}V${p(py + side)}H${p(px - side)}z` : "");
    return shut > 0 || Math.abs(goal.x - this.gaze.x) + Math.abs(goal.y - this.gaze.y) + Math.abs(big - this.wideEye) > 0.01;
  }

  /** The reader's own line: a circle around everything they kept, joined in the order they kept it. */
  private own(there: number) {
    const [, , , , way, dots] = this.paths, spots = there < 1 ? [] : this.kept.filter((i) => this.slots[i * 4 + 3]! && this.when[i]! <= this.until).map((i) => this.spot(i)), r = Math.max(5, this.side * 0.8);
    way.setAttribute("d", spots.length > 1 ? "M" + spots.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") : "");
    dots.setAttribute("d", spots.map(([x, y]) => `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`).join(""));
  }
}
