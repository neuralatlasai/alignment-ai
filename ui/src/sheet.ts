/** A page of words. There are two of them: the one in front, and the one that comes in behind the edge as the ball turns. */
import { dateText, KINDS, type Link, number, siteOf } from "./data.ts";
import { h, icon, wide } from "./dom.ts";
import { flush, inkHeight, stack } from "./flush.ts";
import type { Kept } from "./kept.ts";
import { type Box, isSmall, type Layout } from "./layout.ts";
import type { Line } from "./line.ts";
import { apart, lines } from "./lines.ts";
import type { Picture } from "./picture/recipe.ts";
import type { Threads } from "./thread.ts";
import { TOPICS } from "./topics.ts";

/** What the words need to know. */
export interface World {
  line: Line;
  links: readonly Link[];
  pictures: readonly Picture[];
  kept: Kept;
  threads: Threads;
  /** For each topic, the links to start with, and the ones that say what is still unsolved. */
  way: readonly (readonly number[])[];
  open: readonly (readonly number[])[];
  L: Layout;
  /** How many links of each topic are on the line, and where the first one is. */
  counts: readonly number[];
  starts: readonly number[];
}

/** A small picture that belongs beside some words. */
export interface Spot { x: number; y: number; size: number; stop: number }

export const COVER = [
  { word: "ALIGNMENT", ask: "Does it want what you want?", step: "Look closer" },
  { word: "HUMANKIND", ask: "Do you know what you want?", step: "Find out" },
] as const;

export const place = (el: HTMLElement, b: Partial<Box>) => { for (const [k, name] of [["x", "left"], ["y", "top"], ["w", "width"], ["h", "height"]] as const) el.style[name] = b[k] === undefined ? "" : b[k] + "px"; };

/** A row with a small picture, a headline and where it is from. On a line through time the date comes first. */
export function row(l: Link, stop: number, inTime = false): HTMLElement {
  const from = [l.source, dateText(l.date, true)];
  return h("button", { class: "row", "data-go": stop }, h("span", { class: "pic", "data-stop": stop }), h("span", {}, h("b", {}, l.headline), h("small", {}, (inTime ? from.reverse() : from).filter(Boolean).join(", "))));
}

/** The end of an address that is nobody's name. */
const SUFFIX = /^(?:ac|co|com|edu|gov|net|or|org)\.[a-z]{2}$/;
/**
 * What the reading key says. On a phone it gets two lines at most: "Read at" and the site, broken where the site has a hyphen if that is shorter.
 * A site too long for that loses its first parts. If even its name does not fit, the source right above says the same.
 */
function readAt(url: string, L: Layout): (Node | string)[] {
  const site = siteOf(url), room = isSmall(L) ? L.words.w - 28 - 36 - (wide("Keep") + wide("Study it with AI")) * 16 : Infinity, fits = (s: string) => wide(s) * 16 <= room;
  if (fits("Read at " + site)) return ["Read at " + site];
  for (let s = site; s.includes(".") && !SUFFIX.test(s); s = s.slice(s.indexOf(".") + 1)) {
    const cut = s.indexOf("-") + 1, pairs = [["Read at", s], ...(cut ? [["Read at " + s.slice(0, cut), s.slice(cut)]] : [])] as [string, string][];
    for (const [a, b] of pairs) if (fits(a) && fits(b)) return [a, h("br"), b];
  }
  return ["Read it"];
}

/** Both sides of a thread get the same number of rows: as many as there is room for. */
function trim(thread: Element, end: number) {
  const sides = [...thread.children].map((s) => [...s.children].slice(1));
  for (let k = Math.max(...sides.map((s) => s.length)); k--;) {
    const level = sides.flatMap((s) => s[k] ?? []);
    if (level.some((e) => e.getBoundingClientRect().bottom > end)) { if (!k) return thread.remove(); for (const e of level) e.remove(); }
  }
}

export class Sheet {
  readonly el = h("article", { class: "sheet" });
  readonly spots: Spot[] = [];
  stop = -1;
  private close = false;
  private readonly head = h("h2", { class: "head" });
  private readonly where = h("p", { class: "where" });
  private readonly rule = h("div", { class: "rule", "aria-hidden": "true" });
  private readonly facts = h("div", { class: "facts" });
  private readonly marks: HTMLElement[];
  private readonly dot = h("b");

  constructor() {
    this.marks = TOPICS.map(() => h("i"));
    this.rule.append(...this.marks, this.dot);
  }

  /** Put a stop's words on this page. */
  fill(stop: number, w: World) {
    this.stop = stop;
    const side = w.line.side(stop);
    this.el.dataset.kind = side >= 0 ? "cover" : w.line.isTopic(stop) ? "topic" : "link";
    if (side >= 0) this.cover(side as 0 | 1, w);
    else {
      this.el.replaceChildren(this.head, this.facts, this.where, this.rule);
      this.locate(stop, w);
      if (w.line.isTopic(stop)) this.topic(w.line.topic(stop), w); else this.link(stop, w);
    }
    this.measure();
  }

  /** Where the page is on the line. Cheap, for when the line changes under it. */
  locate(stop: number, w: World) {
    const { L, line, counts, starts } = w, t = line.topic(stop), k = line.place(stop), whole = line.side(line.stops[0]!) === 0, n = counts[t]!;
    const nth = whole ? k - starts[t]! : k + 1, of = whole ? n : line.length;
    const count = line.isTopic(stop) ? `${number(n)} answers so far` : `${number(nth)} of ${number(of)}`, { name, short } = TOPICS[t]!;
    // the short name stands in only where the whole one would be cut off
    const fits = (wide(name) + wide(count)) * (isSmall(L) ? 15 : L.vast ? 20 : 16) + 22 <= L.words.w;
    this.where.replaceChildren(h("button", { "data-go": w.links.length + t }, fits ? name : short), h("span", {}, count));
    place(this.where, { x: L.words.x, y: L.rule.y - (L.low ? 28 : L.vast ? 42 : 34), w: L.words.w });
    place(this.rule, { x: L.rule.x, y: L.rule.y, w: L.rule.w });
    this.marks.forEach((m, i) => { m.style.flexGrow = String(counts[i]); m.hidden = !counts[i]; m.className = i === t ? "on" : ""; });
    // the mark stands inside its topic's part of the line, whatever room the gaps take
    const total = counts.reduce((a, b) => a + b, 0) || 1, before = counts.slice(0, t).reduce((a, b) => a + b, 0), within = whole ? Math.max(0, k - starts[t]! - 0.5) : k + 0.5 - before;
    this.dot.style.left = (100 * (before + within)) / total + "%";
  }

  private setHead(text: string, box: Box, most: number, words?: { deed: number; noun: number }) {
    const { head } = this, set = flush(text.split(/\s+/), box.w, box.h, most);
    let k = 0;
    lines(head, set, box.h, (line) => line.split(" ").flatMap((w, j) => {
      const at = k++, part = at === words?.noun ? "noun" : at === words?.deed ? "deed" : undefined, bit = part ? h("b", { "data-part": part }, w) : document.createTextNode(w);
      return j ? [document.createTextNode(" "), bit] : [bit];
    }));
    place(head, box);
  }

  private cover(side: 0 | 1, { L, links }: World) {
    const c = COVER[side], title = h("h1", { class: "head" }), ask = h("p", { class: "head ask" });
    const step = h("div", { class: "start" }, h("button", { class: "solid", "data-step": 1 }, c.step), h("p", {}, `${number(links.length)} answers so far`));
    lines(title, stack([c.word], L.title.w, L.title.h, 0, true), L.title.h, (t) => [document.createTextNode(t)]);
    title.setAttribute("aria-label", c.word[0] + c.word.slice(1).toLowerCase());
    place(title, L.title);
    const set = flush(c.ask.split(" "), L.ask.w, L.ask.h, 200), box = { ...L.ask, h: inkHeight(set) };
    // beside the ball the question is centred on the ball's middle line, elsewhere it hangs from the top
    if (!L.tall && !L.low) box.y = L.cover.y - box.h / 2;
    lines(ask, set, box.h, (t) => [document.createTextNode(t)]);
    place(ask, box);
    place(step, L.start);
    this.el.replaceChildren(title, ask, step);
    apart(title.firstElementChild as HTMLElement);
    this.close = L.tall || L.low;
  }

  /** One letter of the word leans against its neighbour, to the left (-1) or to the right (1). Where the letters stand too close for that, it steps up out of the line. 0: all stand straight. */
  lean(way: number) {
    const all = [...this.el.querySelectorAll<HTMLElement>("h1 i")];
    for (const i of all) i.classList.remove("out");
    if (!way || !all.length) return;
    const one = all[1 + Math.floor(Math.random() * (all.length - 2))]!;
    one.style.setProperty("--slip", this.close ? "translateY(-10px)" : `rotate(${way * 5.5}deg)`);
    one.style.setProperty("--side", way < 0 ? "0%" : "100%");
    one.classList.add("out");
  }

  private topic(t: number, w: World) {
    const { L, links } = w, room = L.tall ? L.words.h * 0.64 : L.H - L.edge - L.rule.y - 22, head = L.low ? 24 : L.tall ? 28 : L.vast ? 58 : 44, each = L.low ? 50 : L.tall ? 56 : L.vast ? 82 : 64;
    const most = Math.max(2, Math.floor((room - head * 2) / each)), later = w.open[t]!.slice(0, most > 3 ? 2 : 1), first = w.way[t]!.slice(0, most - later.length);
    const part = (name: string, of: readonly number[]) => [h("h3", {}, name), ...of.map((i) => row(links[i]!, i))];
    this.facts.className = "facts way";
    this.facts.replaceChildren(...part("Start here", first), ...part("Still open", later));
    this.stand(TOPICS[t]!.question, L, L.vast ? 210 : 150);
  }

  private link(stop: number, w: World) {
    const { L, kept } = w, l = w.links[stop]!, p = w.pictures[stop]!, held = kept.has(stop);
    const open = h("a", { class: "solid", href: l.url, target: "_blank", rel: "noopener" }, h("span", {}, ...readAt(l.url, L)), icon("out"));
    const { until, since, near } = w.threads.of(stop), alone = !until.length && !since.length && !near.length, wide = !L.tall && !L.low;
    const follow = h("button", { class: "plain follow", "data-thread": stop }, "Follow it");
    this.facts.className = "facts";
    this.facts.replaceChildren(
      ...(l.title && !L.low && (!L.tall || L.words.h > 350) ? [h("p", { class: "own" }, l.title)] : []),
      h("p", { class: "from" }, h("b", {}, l.source), h("span", {}, [KINDS[l.kind], dateText(l.date)].filter(Boolean).join(", ")), alone || wide ? undefined : follow),
      h("div", { class: "acts" }, open, h("button", { class: "plain", "data-keep": stop, "aria-pressed": String(held) }, held ? "Kept" : "Keep"), h("button", { class: "plain", "data-study": stop }, "Study it with AI")),
    );
    if (wide && !alone) {
      const side = (name: string, of: readonly number[], none?: string) => h("div", { class: of.length ? "" : "open" }, h("h3", {}, h("span", {}, name)), ...of.map((i) => row(w.links[i]!, i, true)), of.length || !none ? undefined : h("p", {}, none));
      // the line comes from the left, passes through this link, and goes on to the right for as far as anyone has taken it
      const sides = l.date ? [side("Up to here", until.slice(0, 3), "The line starts here."), side("From here on", since.slice(0, 3), "No one here has picked it up yet. It could be you.")] : [side("Close to this", near.slice(0, 3)), side("", near.slice(3))];
      sides[1]!.firstElementChild!.append(follow);
      this.facts.append(h("div", { class: l.date ? "thread" : "thread near" }, ...sides));
    }
    this.stand(l.headline, L, L.vast ? 180 : 128, p);
  }

  /** Divide the room between the headline and what is under it. */
  private stand(text: string, L: Layout, most: number, words?: { deed: number; noun: number }) {
    const { facts } = this, { words: box, rule } = L;
    if (L.tall) {
      place(facts, { x: box.x, w: box.w });
      const high = facts.offsetHeight, y = rule.y - 42 - high;
      facts.style.top = y + "px";
      this.setHead(text, { x: box.x, y: box.y, w: box.w, h: y - 16 - box.y }, Math.min(most, 92), words);
    } else {
      place(facts, { x: box.x, y: rule.y + (L.low ? 12 : L.vast ? 30 : 22), w: box.w });
      const end = L.H - (L.low ? 8 : 18);
      const thread = facts.querySelector(".thread");
      // the thread matters more than the last words of a long title
      if (thread) {
        const over = () => [...thread.querySelectorAll(":scope > div > :nth-child(2)")].some((e) => e.getBoundingClientRect().bottom > end);
        for (const step of ["tight", "tighter"]) if (over()) facts.classList.add(step);
        trim(thread, end);
      } else for (const r of [...facts.querySelectorAll<HTMLElement>(".row")].reverse()) if (r.getBoundingClientRect().bottom > end) r.remove();
      for (const name of facts.querySelectorAll(".way h3, .facts > h3")) if (!name.nextElementSibling?.classList.contains("row")) name.remove();
      this.setHead(text, { x: box.x, y: box.y, w: box.w, h: rule.y - (L.low ? 36 : L.vast ? 60 : 48) - box.y }, most, words);
    }
  }

  /** Remember where the small pictures go. */
  private measure() {
    this.spots.length = 0;
    for (const el of this.el.querySelectorAll<HTMLElement>(".pic")) {
      const b = el.getBoundingClientRect();
      if (b.width) this.spots.push({ x: b.x + b.width / 2, y: b.y + b.height / 2, size: b.width, stop: Number(el.dataset.stop) });
    }
  }

  /** Show only what is on this side of the edge. `hide` is how much is cut from each side. */
  clip(top: number, right: number, bottom: number, left: number) {
    this.el.style.clipPath = top || right || bottom || left ? `inset(${top}px ${right}px ${bottom}px ${left}px)` : "";
  }
}
