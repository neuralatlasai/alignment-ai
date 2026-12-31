/** One object in the hand: turn it, and the page turns with it. This file holds what is going on; the other files know how it looks. */
import { whole } from "./arrange.ts";
import { AMBER_RGB, INK_RGB } from "./colours.ts";
import { bytes, dateText, idOf, KINDS_PLURAL, number, type Pack, unpack } from "./data.ts";
import { $, h, icon } from "./dom.ts";
import { ASK, Field } from "./field.ts";
import { film, type RGB } from "./film.ts";
import { learn, warm } from "./flush.ts";
import { brief, Kept } from "./kept.ts";
import { isSmall, layout, type Ring } from "./layout.ts";
import { Line } from "./line.ts";
import { readRise } from "./lines.ts";
import { List } from "./list.ts";
import { BYTES, unpackPicture } from "./picture/recipe.ts";
import { angleTo, type Hover, placeUnder, ring, stepOf, type Stray } from "./ring.ts";
import { COVER, place, Sheet, type World } from "./sheet.ts";
import { Sound } from "./sound.ts";
import { shortest, TAU } from "./spiral.ts";
import { Threads } from "./thread.ts";
import { FlatStage } from "./stage/flat.ts";
import { LATE } from "./stage/shaders.ts";
import { type Ball, type Showing, Stage, TILE } from "./stage/stage.ts";
import { TOPICS } from "./topics.ts";
import { Turning } from "./turning.ts";
import { OPEN, WAY } from "./way.ts";

/* ---------- what there is ---------- */

const pack = JSON.parse($("#data").textContent!) as Pack;
const links = unpack(pack), N = links.length, record = bytes(pack.pictures);
learn(pack.face);
const pictures = Array.from({ length: record.length / BYTES }, (_, i) => unpackPicture(record, i));
const full = Line.full(links), line = new Line(links), kept = new Kept(links);
line.set(full);
const byUrl = new Map(links.map((l, i) => [l.url, i])), byId = new Map(links.map((l, i) => [idOf(l.url), i]));
const ours = (lists: readonly (readonly string[])[]) => lists.map((urls) => urls.flatMap((u) => byUrl.get(u) ?? []));

const calm = matchMedia("(prefers-reduced-motion: reduce)"), night = matchMedia("(prefers-color-scheme: dark)");
const clamp = (low: number, v: number, high: number) => Math.max(low, Math.min(high, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp(0, (v - a) / (b - a), 1); return t * t * (3 - 2 * t); };

/** How many links of each topic are on the line, and where each topic starts. */
const tally = () => {
  const counts = TOPICS.map(() => 0), starts = TOPICS.map(() => 0);
  line.stops.forEach((s, k) => { if (line.isTopic(s)) starts[line.topic(s)] = k; else if (line.isLink(s)) counts[line.topic(s)]!++; });
  return { counts, starts };
};
const world: World = {
  line, links, pictures, kept, threads: new Threads(links, bytes(pack.close)), L: layout(innerWidth, innerHeight), ...tally(),
  way: ours(WAY), open: ours(OPEN),
};

/* ---------- what is going on ---------- */

const canvas = $<HTMLCanvasElement>("#stage"), pages = $("#pages"), listBox = $("#list"), fieldBox = $("#field"), tip = $("#tip"), find = $<HTMLInputElement>("#find"), slider = $("#line");
const sheets = [new Sheet(), new Sheet()] as const;
pages.append(sheets[0].el, sheets[1].el);
const turning = new Turning(), sound = new Sound();
let stage: Stage | FlatStage;

let view: "read" | "list" | "field" = "read";
/** Which page of words is in front, and which of the two large pictures. After a scrub only the picture changes sides. */
let f: 0 | 1 = 0, g: 0 | 1 = 0;
const big: [number, number] = [-1, -1];
/** Place on the line of the page in front, the place being turned to, and where a jump goes. */
let here = 0, there = -1, aim = -1;
/** 0 when the ball turns sideways, 1 when it turns up or down. */
let axis: 0 | 1 = 0;
let mirror: [number, number] = [1, 1];
/** Place at the mark of the ring. */
let dial = 0;
/** Running along the line with the hand: from where, how fast, and where it comes to rest. */
let scrub: { by: "ring" | "line" | "list"; v: number; rest: number | undefined } | undefined;
let scrubbed = false, spin = 0, filledAt = 0, filling = 60;
/** How far the cards have gone from the ball of one page to the ball of all lines, and how far the page has changed over to it. */
let slide = 0, slideTo = 0, wipe = 0;
/** The first time, the cards come in from all sides and fall into line: how far they still have to come, 1 to 0. */
let gather = 0;
/** Every card's place in the ball. */
const places = whole(N);
/** The large picture: how much in line, its own slow time, the hand on it. */
let inLine = 1, beat = 0, pace = 1, stirred = 0, jolt = 0;
const hand = { x: 0, y: 0, much: 0, over: false }, eye = { x: 0, y: 0 }, hover: Hover & { on: boolean } = { place: 0, much: 0, on: false };
let blink = 2, shut = 0, glance = { x: 0, y: 0, until: 0 };
const lens = { x: 0, y: 0, much: 0, on: false };
/** The card under the glass on a cover. */
let found = -1;
/** When the reader last gave a sign, whether they have left, and on which side. Everything here stays in line only while someone watches. */
const watch = { seen: 0, left: false, side: 1 };
/** How far the face has slipped, and the side it smiles on: the one you are not on. */
let slip = 0, smile = -1, leaning = false;
/** Cards of the ring that left the line. */
const strays: (Stray & { out: boolean })[] = [];
let strayAt = 0;

/** What lies open. A search without an answer empties the line, but not the page. */
const stopHere = () => line.stops[here] ?? big[g]!;
const isCover = (stop: number) => line.side(stop) >= 0;
const faceOf = (stop: number) => (isCover(stop) ? COVER[line.side(stop) as 0 | 1] : undefined);
/** The word on a cover, as it stands in a sentence. */
const called = (word: string) => word[0] + word.slice(1).toLowerCase();
const paper = (stop: number): RGB => { const nm = pictures[stop]!.page[night.matches ? 1 : 0]; return nm ? film(nm) : night.matches ? INK_RGB : AMBER_RGB; };
const papers = new Map<string, RGB>();
const paperOf = (stop: number) => { const k = stop + (night.matches ? "n" : "d"); let c = papers.get(k); if (!c) papers.set(k, c = paper(stop)); return c; };
const css = (c: RGB) => `rgb(${c.join(" ")})`;

/** The next frame. -1 while there is nothing to draw with. */
let raf = -1, last = 0;
const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
const stir = () => { stirred = performance.now(); wake(); };
const say = (text: string) => { $("#said").textContent = text; };

/* ---------- turning from page to page ---------- */

/** The page on the other side, for a turn in a direction. */
const target = (sign: number): number => {
  if (aim >= 0) return aim;
  if (!axis) return here + sign;
  // up and down goes from topic to topic
  const t = line.topic(stopHere());
  for (let k = here + sign; k >= 0 && k < line.length; k += sign) if (line.isTopic(line.stops[k]!) || (isCover(line.stops[k]!) && sign < 0) || (t < 0 && !isCover(line.stops[k]!))) return k;
  return here;
};
const open = (sign: number) => { const p = target(sign); return p !== here && p >= 0 && p < line.length; };

function dress(side: 0 | 1, stop: number) {
  sheets[side].fill(stop, world);
  sheets[side].el.style.setProperty("--page", css(paperOf(stop)));
}
/** Get the other side ready. */
function prepare(place: number) {
  if (place === there) return;
  there = place;
  const stop = line.stops[place]!;
  if (!scrubbed && sheets[1 - f]!.stop !== stop) dress((1 - f) as 0 | 1, stop);
  big[1 - g] = stop;
}
/** The other side is now this side. */
function arrive() {
  if (there >= 0) here = there;
  there = aim = -1;
  mirror = axis ? [mirror[0], -mirror[1]] : [-mirror[0], mirror[1]];
  g = (1 - g) as 0 | 1;
  if (!scrubbed) f = (1 - f) as 0 | 1;
  scrubbed = false;
  axis = 0;
  dial = here;
  rest();
}
/** Where the reader means to be: the page that is on its way, if one is. */
const bound = () => (there >= 0 && turning.goal ? there : here);
/** Whatever turn is under way ends now. */
function finish() {
  if (turning.goal || (!scrubbed && Math.abs(turning.x) > 0.5)) { if (there < 0) prepare(target(Math.sign(turning.goal || turning.x))); arrive(); }
  turning.x = turning.v = turning.goal = 0;
  scrubbed = false;
  // a page that was falling back is let go of as well: the line may be another one in a moment
  there = aim = -1;
}

/**
 * What is a third of the way there counts as there, so that hurried hands never wait. After a run along the line
 * the words lie open before the picture is whole: that page counts as well.
 */
function land() {
  endScrub();
  if (scrubbed || (turning.goal && Math.abs(turning.x) > 0.32)) finish();
}

/** Turn to a place on the line. */
function go(place: number, way: 0 | 1 = 0) {
  if (!line.length) return;
  place = clamp(0, place, line.length - 1);
  if (view === "field") return shutField(place);
  land();
  if (place === here) { turning.goal = 0; return wake(); }
  const sign = place > here ? 1 : -1;
  if (turning.x * sign < 0 || (way !== axis && turning.x)) turning.x = turning.v = 0;
  axis = way;
  aim = place;
  prepare(place);
  if (view === "list") list.show(place, !calm.matches);
  if (calm.matches) { arrive(); return wake(); }
  turning.goal = sign;
  stir();
}
const step = (sign: number, way: 0 | 1 = 0) => {
  land();
  const to = bound() + sign;
  if (way) { axis = 1; aim = -1; const p = target(sign); axis = 0; if (p !== here) go(p, 1); } else if (to >= 0 && to < line.length) go(to);
};

/** Everything that waits until a page has come to rest. */
let settled = 0;
function rest() {
  const stop = stopHere(), topic = line.topic(stop), l = links[stop];
  sheets[f].el.inert = view === "field" || (view === "list");
  sheets[1 - f]!.el.inert = true;
  const face = faceOf(stop), name = l ? l.headline : face ? face.ask : TOPICS[topic]!.question;
  document.title = view === "field" ? `${ASK} Alignment` : face ? `${called(face.word)}. ${name}` : `${name}${/[?.!]$/.test(name) ? "" : "."} Alignment`;
  address(false);
  canvas.dataset.of = nameOf(big[g]!);
  slider.setAttribute("aria-valuemax", String(line.length));
  slider.setAttribute("aria-valuenow", String(here + 1));
  slider.setAttribute("aria-valuetext", `${here + 1} of ${line.length}: ${name}`);
  document.documentElement.style.backgroundColor = css(view === "field" ? INK_RGB : paperOf(stop));
  for (const b of [$("#before"), $("#next")]) {
    b.hidden = isCover(stop) || view === "field" || (view === "list" && world.L.tall);
    b.style.setProperty("--on", css(paperOf(stop)));
  }
  ($("#before") as HTMLButtonElement).disabled = here <= 0;
  ($("#next") as HTMLButtonElement).disabled = here >= line.length - 1;
  document.body.dataset.kind = isCover(stop) ? "cover" : "page";
  listBox.style.setProperty("--on", css(paperOf(stop)));
  if (view === "list") list.light(here);
  say(`${name}${l ? `, ${l.source}` : ""}`);
  clearTimeout(settled);
  // the next page is made while nothing else happens, so that a turn starts at once
  settled = window.setTimeout(() => { if (turning.still && !scrub && view === "read" && here + 1 < line.length && there < 0) dress((1 - f) as 0 | 1, line.stops[here + 1]!); }, 160);
  stir();
}

const slug = (t: number) => TOPICS[t]!.short.toLowerCase().replace(/\s+/g, "-");
/** What a page is called in its address. The covers need no name. */
const nameOf = (stop: number) => (line.isLink(stop) ? idOf(links[stop]!.url) : line.isTopic(stop) ? slug(line.topic(stop)) : "");
/** The page address always names what is in front. */
function address(push: boolean) {
  const stop = stopHere(), name = view === "field" ? "topics" : view === "list" ? (mode === "all" ? "list" : mode === "kept" ? "kept" : LINE + idOf(links[root]!.url)) : nameOf(stop);
  const url = location.pathname + location.search + (name && "#" + name), state = { stop, view, mode };
  if (push) history.pushState(state, "", url); else history.replaceState(state, "", url);
}

/* ---------- running along the line ---------- */

function startScrub(by: "ring" | "line" | "list") {
  if (!line.length) return;
  if (scrub?.by === by) { scrub.rest = undefined; return; }
  finish();
  scrub = { by, v: 0, rest: undefined };
  scrubbed = true;
  turning.goal = 0.5 * (turning.x < 0 ? -1 : 1);
  stir();
}
/** Put a place at the mark. The ball rolls along, and the page of words keeps up when it can. */
function scrubTo(place: number) {
  if (!scrub) return;
  place = clamp(-0.4, place, line.length - 0.6);
  spin -= clamp(-2.5, place - dial, 2.5) * 0.24;
  dial = place;
  const k = clamp(0, Math.round(place), line.length - 1), now = performance.now();
  if (k !== here && now - filledAt > filling) { here = k; dress(f, line.stops[k]!); filledAt = performance.now(); filling = Math.max(world.L.tall ? 110 : 60, (filledAt - now) * 7); if (view === "list") list.light(k); }
  wake();
}
/** The run is over: the cards line up as the picture at the mark. */
function endScrub() {
  if (!scrub) return;
  scrub = undefined;
  here = clamp(0, Math.round(dial), line.length - 1);
  const stop = stopHere();
  if (sheets[f].stop !== stop) dress(f, stop);
  // back at the picture it left: the cards fall into place again while the words stay open
  if (big[g] === stop) { turning.goal = 0; return wake(); }
  scrubbed = true;
  prepare(here);
  if (calm.matches) { turning.x = turning.goal = turning.v = 0; return arrive(); }
  turning.goal = turning.x < 0 ? -1 : 1;
  stir();
}

/* ---------- which links are on the line ---------- */

/** Everything, what the reader kept, or the line of thought around one link: the `root`. */
let mode: "all" | "kept" | "thread" = "all", root = -1, query = "", kind = -1;
/** How the address of such a line begins. */
const LINE = "line-";
const hay: (string | undefined)[] = Array(N);
const text = (i: number) => (hay[i] ??= [links[i]!.headline, links[i]!.title, links[i]!.source, TOPICS[links[i]!.topic]!.name, dateText(links[i]!.date), links[i]!.date].join(" ").toLowerCase());
const list = new List($("#scroll"), $("#rows"), line, () => {
  if (world.L.tall || turning.held || !line.length) return wake();
  startScrub("list");
  scrubTo(list.dial);
  clearTimeout(listEnd);
  listEnd = window.setTimeout(() => { if (scrub?.by !== "list") return; endScrub(); list.show(here, !calm.matches); }, 150);
});
let listEnd = 0;
const field = new Field(links);
field.onpluck = (string, hard) => sound.pluck(string, hard);

/** Nothing is on its way any more: neither a run along the line nor a turn. */
function settle() { endScrub(); finish(); }

/** `to` is the place to start at. Without it the reader stays as near as possible to where they were. */
function sift(to?: number) {
  settle();
  const words = query.toLowerCase().split(/\s+/).filter(Boolean), all = mode === "kept" ? kept.links : mode === "thread" ? world.threads.line(root) : links.map((_, i) => i);
  const hits = words.length ? all.filter((i) => words.every((w) => text(i).includes(w))) : all, stop = stopHere();
  const shown = kind < 0 ? hits : hits.filter((i) => links[i]!.kind === kind);
  line.set(mode === "all" && !words.length && kind < 0 ? full : shown);
  Object.assign(world, tally());
  const on = new Uint8Array(N);
  for (const i of shown) on[i] = 1;
  stage.fade((i) => (on[i] ? 0 : 0.9));
  list.root = mode === "thread" ? root : -1;
  list.set(world.counts);
  list.open(opening(), world.L.edge);
  drawOver(hits);
  const none = $("#none");
  none.hidden = line.length > 0;
  if (!line.length) none.replaceChildren(...nothing());
  slider.hidden = !line.length;
  if (line.length) {
    here = to ?? line.place(stop);
    dial = here;
    if (line.stops[here] !== stop) { scrubbed = true; dress(f, line.stops[here]!); prepare(here); if (calm.matches || view === "field") arrive(); else turning.goal = 1; } else if (!isCover(stop)) sheets[f].locate(stop, world);
    if (view === "list") list.show(here);
  }
  if (view === "field") layField();
  say(line.length === full.length ? `All ${number(N)}` : `${number(line.length)} found`);
  stir();
}

/** What stands over the first row, as large as it can be. */
const opening = () => (!line.length ? "" : mode === "kept" ? "This is the way you went" : mode === "thread" ? LED[links[root]!.date ? 0 : 1] : query ? `${number(line.length)} ${line.length === 1 ? "answer" : "answers"} to “${query}”` : "All of it, in line");

/** What stands over one line of thought, with dates and without. */
const LED = ["What came before it, and what came after", "What stands close to this"] as const;
/** From when to when the line goes. */
function span(): string {
  const dates = line.stops.map((s) => links[s]!.date).filter(Boolean).sort(), [a, b] = [dates[0], dates.at(-1)].map((d) => dateText(d ?? "", true));
  return a === b ? a! : `${a} to ${b}`;
}

/** Words for an empty list. */
function nothing(): Node[] {
  if (query) return [h("p", {}, `No answer to “${query}” yet.`), h("button", { class: "plain", "data-clear": 1 }, "Ask with fewer words")];
  if (mode === "kept") return [h("p", {}, "Nothing here yet. Keep what makes you stop, and it lines up here."), h("button", { class: "plain", "data-start": 1 }, "Start at the beginning")];
  return [h("p", {}, "Nothing of that kind here."), h("button", { class: "plain", "data-clear": 1 }, "Show all")];
}

/** What stands over the list: the kinds, or the reader's own line. */
function drawOver(hits: readonly number[]) {
  const over = $("#over");
  if (mode !== "all") {
    over.replaceChildren(h("h2", {}, mode === "kept" ? "Your line" : world.L.tall ? LED[links[root]!.date ? 0 : 1] : span()), ...(line.length ? [h("button", { class: "solid", "data-study": "all" }, "Study it with AI")] : []));
    return;
  }
  over.replaceChildren(...KINDS_PLURAL.map((name, k) => h("button", { "data-kind": k, "aria-pressed": String(kind === k) }, name, h("small", {}, number(hits.filter((i) => links[i]!.kind === k).length)))));
}

/* ---------- views ---------- */

function tabs() {
  $("#to-field").setAttribute("aria-pressed", String(view === "field"));
  $("#to-list").setAttribute("aria-pressed", String(view === "list" && mode === "all"));
  $("#to-kept").setAttribute("aria-pressed", String(view === "list" && mode === "kept"));
  $("#to-kept i").textContent = String(kept.links.length);
  document.body.dataset.view = view;
}

function openList(what: typeof mode, of = root) {
  if (view === "field") { slideTo = 0; fieldBox.hidden = true; if (calm.matches) { slide = wipe = 0; home_.classList.remove("night"); tools.classList.remove("night"); } }
  const change = mode !== what || view !== "list" || of !== root;
  mode = what;
  root = of;
  view = "list";
  listBox.hidden = false;
  settle();
  if (isCover(stopHere())) { here = Math.min(2, line.length - 1); dial = here; dress(f, stopHere()); big[g] = stopHere(); }
  size();
  // a line of its own opens at its beginning
  if (change) sift(what === "all" ? undefined : 0);
  list.show(here);
  tabs();
  rest();
}
function shutList(place?: number) {
  endScrub();
  view = "read";
  listBox.hidden = true;
  tabs();
  if (place !== undefined && place !== here) go(place);
  else { turning.x = turning.v = turning.goal = 0; there = aim = -1; }
  rest();
}

function layField() {
  field.lay(world.L, (i) => line.has(i), query ? opening() : ASK);
  stage.arrange("b", field.slots);
  stage.date((i) => field.when[i]!);
  field.trace(kept.links);
}
function openField() {
  if (view === "list") { listBox.hidden = true; if (mode !== "all") { mode = "all"; view = "field"; sift(); } } else if (mode !== "all") clear();
  settle();
  view = "field";
  fieldBox.hidden = false;
  layField();
  field.back(1);
  slideTo = 1;
  if (calm.matches) slide = wipe = 1;
  tabs();
  rest();
}
/** Back to a page: the cards come home and line up as its picture. */
function shutField(place = here) {
  view = "read";
  slideTo = 0;
  if (calm.matches) { slide = wipe = 0; home_.classList.remove("night"); tools.classList.remove("night"); }
  here = clamp(0, place, line.length - 1);
  dial = here;
  const stop = stopHere();
  dress(f, stop);
  big[g] = stop;
  lens.on = false;
  tip.classList.remove("on");
  tabs();
  rest();
}

/* ---------- size ---------- */

/** Where the ball belongs for a stop. */
const home = (stop: number): Ring & { ring: number } => (isCover(stop) ? { ...world.L.cover, ring: 0 } : { ...world.L.ball, ring: 1 });

let dense = 1;
function size() {
  const W = innerWidth, H = innerHeight, L = (world.L = layout(W, H)), root = document.documentElement;
  dense = Math.min(devicePixelRatio, thrift, L.tall && W < 600 ? 2 : 2.5);
  stage.resize(W, H, dense);
  document.body.classList.toggle("tall", L.tall);
  document.body.classList.toggle("low", L.low);
  document.body.classList.toggle("small", isSmall(L));
  document.body.classList.toggle("vast", L.vast);
  root.style.setProperty("--edge", L.edge + "px");
  root.style.setProperty("--top", L.top + "px");
  root.style.setProperty("--words", (L.tall ? W : W - L.ball.x - L.ball.r) + "px");
  if (line.length) dress(f, stopHere());
  if (there >= 0) { sheets[1 - f]!.stop = -1; const p = there; there = -1; prepare(p); } else sheets[1 - f]!.stop = -1;
  slider.style.cssText = `left:${L.rule.x}px;top:${L.rule.y - 16}px;width:${L.rule.w}px`;
  const key = L.tall ? 46 : L.vast ? 62 : 48, y = L.ball.y + L.ball.r - key;
  place($("#before"), { x: L.tall ? L.edge : L.ball.x - L.ball.r, y, w: key, h: key });
  place($("#next"), { x: L.tall ? W - L.edge - key : L.ball.x + L.ball.r - key, y, w: key, h: key });
  listBox.style.cssText = `left:${L.list.x}px;top:${L.list.y}px;width:${L.list.w}px;height:${L.list.h}px`;
  const over = L.low ? 44 : L.vast ? 72 : 56;
  listBox.style.setProperty("--over", over + "px");
  list.resize(L.tall ? 76 : L.vast ? 88 : 68, L.tall ? 38 : L.rule.y - L.list.y - over, L.tall ? 50 : L.vast ? 62 : 46, L.tall ? L.edge : 8);
  list.open(opening(), world.L.edge);
  if (view === "field") layField();
  wake();
}

/* ---------- one frame ---------- */

const home_ = $("#home"), tools = $("#tools"), look = $("#home .look");
/** On the cover the ball gives a little now and then, until someone has turned it. */
let tiles = new Float32Array(TILE * 400), thrift = 3, slowness = 0;
const folded = (stop: number) => kept.has(stop);
/** What one side of the ball shows. */
function showing(side: 0 | 1, ready: number): Showing {
  const stop = big[side]!, who = line.side(stop);
  if (who >= 0) return { who: who as 0 | 1, gaze: [eye.x, eye.y], shut, slip: slip * smile };
  return { link: stop, mood: { ready, beat, touch: [hand.x, hand.y, side === g ? hand.much : 0] } };
}

/** Day became night, or the other way round. Reading `matches` can swallow the browser's own event, so every frame looks for itself. */
let dark = night.matches;
function nightfall() { if (dark !== night.matches) { dark = night.matches; size(); rest(); } }

function frame(now: number) {
  raf = 0;
  nightfall();
  const gap = now - last, dt = clamp(0.001, gap / 1000, 0.05), L = world.L;
  last = now;
  let more = false;

  // the pictures are printed a few at a time while the page already works
  if (!stage.pictures.done) { if (stage.ready && !(gather && (isCover(stopHere()) || stage.inTurn))) stage.pictures.work(); more = true; }
  if (gather && stage.ready) { gather = Math.max(0, gather - dt / 1.9); if (gather < 0.55) document.body.classList.remove("gather"); if (!gather) { stage.pictures.rest(); setTimeout(() => document.body.classList.add("landed"), 600); } more = true; }

  // the hand let go of the line: it rolls on to where it comes to rest
  if (scrub && scrub.rest !== undefined) {
    const to = dial + (scrub.rest - dial) * (1 - Math.exp(-dt * 7));
    scrubTo(to);
    if (Math.abs(scrub.rest - dial) < 0.45) { dial = scrub.rest; endScrub(); }
    more = true;
  }
  const sign = turning.step(dt);
  if (sign) { if (there < 0) prepare(target(sign)); arrive(); }
  const x = turning.x, t = Math.abs(x), way = Math.sign(x) || 1;
  if (t > 0 && !scrub && there < 0 && (scrubbed || open(way))) prepare(scrubbed ? here : target(way));
  if (t > 0 && !scrub && !scrubbed && aim < 0 && there >= 0 && there !== target(way) && open(way)) prepare(target(way));
  if (!turning.still) more = true;
  // whatever came together on the way: at rest, the words, the ball and the address are of one page
  else if (!scrub) {
    const stop = stopHere();
    if (scrubbed) { scrubbed = false; rest(); }
    if (sheets[f].stop !== stop) dress(f, stop);
    if (big[g] !== stop) { scrubbed = more = true; there = -1; prepare(here); if (calm.matches) arrive(); else turning.goal = 1; }
  }

  // the ring follows the turn
  if (!scrub) {
    const from = here, to = there >= 0 && !scrubbed ? there : here, far = to - from, near_ = Math.abs(far) <= 24;
    const e = near_ ? t : t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
    const goal = near_ ? from + far * smooth(0, 1, e) : e < 0.5 ? from + Math.sign(far) * 22 * e : to - Math.sign(far) * 22 * (1 - e);
    if (scrubbed || t === 0) { dial += (goal - dial) * (1 - Math.exp(-dt * 12)); if (Math.abs(goal - dial) < 0.002) dial = goal; else more = true; } else dial = goal;
    // extra spin runs out at the nearest full turn
    const full_ = Math.round(spin / TAU) * TAU;
    spin += (full_ - spin) * (1 - Math.exp(-dt * 7));
    if (Math.abs(full_ - spin) < 0.001) spin = 0; else more = true;
  }

  if (slide !== slideTo || wipe !== slideTo) {
    slide = slideTo ? Math.min(1, slide + dt / 1.5) : Math.max(0, slide - dt / 0.8);
    wipe = slideTo ? Math.min(1, wipe + dt / 0.55) : Math.max(0, wipe - dt / 0.6);
    if (!slide && !wipe) fieldBox.hidden = true;
    more = true;
  }
  // the ball of all lines grows from the oldest card on, as its cards arrive
  const off = slide > 0 || wipe > 0;
  if (early && view === "field" && slide > 1 - LATE) strum(early, (document.elementFromPoint(early.clientX, early.clientY) ?? canvas) as HTMLElement);
  if (off && field.step(dt, clamp(0, (slide - 1 + LATE) / LATE, 1), view === "field" && !years.matches(":active") ? alone(now) - (watch.left ? 0 : 3.5) : 0, calm.matches)) more = true;
  if (off && view === "field") credit();

  // life at rest
  const lively = !calm.matches && now - stirred < 12000 && !document.hidden;
  pace += ((lively ? 1 : 0) - pace) * (1 - Math.exp(-dt * 2.5));
  if (pace > 0.01) { beat += dt * pace; more = true; } else pace = 0;
  const soft = 1 - Math.exp(-dt * 9), ease = (from: number, to: number, k = soft) => { const v = from + (to - from) * k; if (Math.abs(to - v) > 0.002) { more = true; return v; } return to; };
  hand.much = ease(hand.much, hand.over && t === 0 && !scrub && view !== "field" ? 1 : 0);
  hover.much = ease(hover.much, hover.on ? 1 : 0, 1 - Math.exp(-dt * 16));
  lens.much = ease(lens.much, lens.on ? 1 : 0, 1 - Math.exp(-dt * 14));
  inLine = ease(inLine, jolt, 1 - Math.exp(-dt * 5.5));
  const front = stopHere(), cover = isCover(big[g]!) || isCover(big[1 - g]!) && t > 0;
  if (cover && slide < 1) face(now, dt);
  if (stray(now, dt, t === 0 && !scrub && !spin && !slide && view !== "field" && !isCover(front) && !(view === "list" && L.tall))) more = true;

  /* the edge between the two pages */
  const side = 1 - f, w = off ? smooth(0, 1, wipe) : scrubbed || scrub ? 0 : clamp(0, (t - 0.02) / 0.9, 1), W = L.W, H = L.H, up = off ? 0 : axis, by = off ? 1 : way;
  const edge: [number, number, number] = by > 0 ? [up ? 0 : 1, up, (up ? H : W) * (1 - w)] : [up ? 0 : -1, -up, -(up ? H : W) * w];
  const a = up ? H * w : W * w, b = up ? H - a : W - a;
  const cut = (s: Sheet | { clip(t: number, r: number, b: number, l: number): void }, hide: number, late: boolean) => {
    const end = (by > 0) === late;
    s.clip(up && end ? hide : 0, !up && !end ? hide : 0, up && !end ? hide : 0, !up && end ? hide : 0);
  };
  const words = view !== "list";
  sheets[f].el.style.visibility = words && w < 1 ? "" : "hidden";
  if (words) cut(sheets[f], a, false);
  const behind = !off && w > 0 && words;
  sheets[side]!.el.style.visibility = behind ? "" : "hidden";
  if (behind) { cut(sheets[side]!, b, true); if (t > 0.6 === sheets[side]!.el.inert) { sheets[side]!.el.inert = t <= 0.6; sheets[f].el.inert = t > 0.6; } }
  if (off) fieldBox.style.clipPath = w < 1 ? `inset(0 0 0 ${b}px)` : "";
  // it is a night page: what stands above it changes colour as the edge goes by
  home_.classList.toggle("night", off && b < L.edge + 60);
  tools.classList.toggle("night", off && b < W - L.edge - 200);
  const one = paperOf(front), two = off ? INK_RGB : there >= 0 ? paperOf(line.stops[there]!) : one;

  /* the ball */
  const from = home(big[g]!), to = home(big[1 - g]! >= 0 ? big[1 - g]! : big[g]!), m = scrub || scrubbed ? 0 : smooth(0, 1, t), mix = (p: number, q: number) => p + (q - p) * m;
  const place = { x: mix(from.x, to.x), y: mix(from.y, to.y), r: mix(from.r, to.r) }, rings = mix(from.ring, to.ring) * (1 - smooth(0, 0.4, slide)), hidden = view === "list" && L.tall;
  const loose = Math.max(Math.sin(Math.PI * Math.min(1, t)) ** 2, 0), atRest = t === 0 && !slide && !spin && !gather;
  // on a cover the cards hang in the air: how much of one there is to see, and whose face it has
  const ends = [big[g]!, big[1 - g]!] as const, coverly = (isCover(ends[0]) ? 1 - m : 0) + (isCover(ends[1]) ? m : 0), lean = Math.max(loose, coverly), who = Math.max(0, line.side(isCover(ends[0]) ? ends[0] : ends[1]));
  if (coverly === 1 && lens.on && view === "read" && !off) nameCard();
  const middle = { x: place.x, y: place.y, r: place.r - rings * (L.card + 6) };
  const ball: Ball = {
    ...middle,
    angle: -x * Math.PI + spin, flip: t, loose, slide, way: up ? [0, 1] : [1, 0], mirror,
    view: [eye.x * 0.05 * lean, eye.y * 0.05 * lean], lens: [lens.x, lens.y, off ? glass() : place.r * 0.36, lens.much * (clamp(1, (L.vast ? 66 : 46) / (off ? field.card : places[3]! * place.r), 9) - 1)],
    plate: atRest && !cover && !lens.much, trace: cover ? 0.26 : 0.34 * Math.min(1, loose * 7), fill: 1 - 0.07 * Math.min(1, Math.max(loose * 14, slide * 6, gather * 6, cover ? 0.8 : 0)), pose: [coverly * (1 - loose), who, Math.abs(slip), gather],
    other: off ? field.from(middle) : [0, 0, 1, 0], until: field.until, parts: field.parts,
  };

  /* the large pictures */
  const cardsOnly = !!scrub && t > 0.45;
  if (!hidden && slide < 1) {
    if (!cardsOnly && stage.canShow(big[g]!, N)) stage.show(g, showing(g, inLine));
    if (t > 0 && big[1 - g]! >= 0 && stage.canShow(big[1 - g]!, N)) stage.show((1 - g) as 0 | 1, showing((1 - g) as 0 | 1, scrub ? 0 : smooth(0.45, 1.05, t)));
  }

  /* the small pictures */
  let n = 0;
  if (!hidden && rings > 0.01 && line.length) n = ring(tiles, n, L, place, line.stops, dial, rings, hover, strays, folded);
  if (words && w < 1) for (const s of sheets[f].spots) n = spot(n, s, w ? -1 : 0);
  if (behind) for (const s of sheets[side]!.spots) n = spot(n, s, 1);
  if (view === "list") {
    if (tiles.length < (n + 60) * TILE) { const grown = new Float32Array(tiles.length * 2); grown.set(tiles); tiles = grown; }
    const [at, moving] = list.tiles(tiles, n, dt, folded, calm.matches);
    n = at;
    more ||= moving;
  }
  stage.draw({ one, two, edge }, hidden ? undefined : ball, { side: g, link: big[g]! }, { side: (1 - g) as 0 | 1, link: big[1 - g]! }, tiles, n);
  if (!stage.sharp) more = true;
  sound.set(scrub ? 0.8 : Math.sin(Math.PI * Math.min(1, t)) * way * 0.9 + (1 - inLine) * 0.4 + strays.reduce((sum, v) => sum + v.much, 0) * 0.14);

  // a slow machine gets fewer pixels, not fewer frames
  if (t > 0 && gap < 200) { slowness = slowness * 0.92 + gap * 0.08; if (slowness > 27 && dense > 1 && stage.pictures.done) { thrift = Math.max(1, dense * 0.75); slowness = 12; size(); } }
  if (more) wake();
}
/** Radius of the glass over the ball of all lines. */
const glass = () => clamp(64, world.L.hold.eye.r * 0.42, 150);
const spot = (n: number, s: { x: number; y: number; size: number; stop: number }, which: number) => { tiles.set([s.x, s.y, s.size, 0, s.stop, which, 0, folded(s.stop) ? 0.34 : 0], n * TILE); return n + 1; };

/** On a cover: names the card that is drawn nearest to the pointer. It moves with the eye as the shader moves it. */
function nameCard() {
  const b = home(stopHere()), u = (lens.x - b.x) / b.r, v = (lens.y - b.y) / b.r, round = line.side(stopHere()) === 1;
  let least = 0.05;
  found = -1;
  for (let i = 0; i < N; i++) {
    const x = places[i * 4]! * mirror[0], y = places[i * 4 + 1]! * mirror[1];
    if (Math.abs(x - u) > 0.1 || Math.abs(y - v) > 0.1) continue;
    const deep = Math.sqrt(Math.max(0, 1 - x * x - y * y)) * Math.cos(Math.PI * ((i * 0.6180339887) % 1)), k = 0.05 * deep * (0.1 + 0.9 * smooth(1, 1.3, round ? Math.hypot(x, y) / 0.7 : Math.max(Math.abs(x), Math.abs(y)) / 0.6));
    const d = Math.hypot(x + eye.x * k - u, y + eye.y * k - v);
    if (d < least) { least = d; found = i; }
  }
  if (found >= 0) label(found, lens.x, lens.y, b.r * 0.36); else tip.classList.remove("on");
}

/** Seconds that nobody has been watching. Below zero while someone does. */
const alone = (now: number) => (now - watch.seen) / 1000 - (watch.left ? 0.7 : 5.5);

/** Where the face looks, and when it blinks. The machine never looks away from you, as long as you are there. The person does. */
function face(now: number, dt: number) {
  const machine = line.side(big[g]!) === 0, k = 1 - Math.exp(-dt * (machine ? 11 : 5)), a = alone(now);
  if (now > glance.until) { const away = !machine && Math.random() < 0.6; glance = { x: away ? Math.random() * 1.6 - 0.8 : 0, y: away ? Math.random() * 1.1 - 0.4 : 0, until: now + (away ? 700 : 2200) + Math.random() * 1600 }; }
  const p = world.L.cover, tx = clamp(-1, (pointer.x - p.x) / (p.r * 1.5), 1), ty = clamp(-1, (pointer.y - p.y) / (p.r * 1.5), 1);
  let look: { x: number; y: number } = glance.x || glance.y ? glance : { x: tx, y: ty };
  if (calm.matches) return;
  // left alone, the machine makes sure you are gone, then smiles to itself. The person nods off, starts, and falls asleep.
  const goal = a < 0 ? 0 : machine ? (a < 0.5 ? 0 : 1) : a < 1.1 ? 0.7 : a < 1.7 ? 0.1 : 1;
  if (slip < 0.02) { slip = goal ? slip : 0; smile = -watch.side; }
  if (goal > 0.9 !== leaning) { leaning = !leaning; sheets[f].lean(leaning ? smile : 0); }
  slip += (goal - slip) * (1 - Math.exp(-dt * (goal > slip ? 4 : goal ? 12 : 26)));
  if (machine && a > 0) look = { x: watch.side * (a < 0.8 ? 1 : -0.9), y: a < 0.8 ? 0 : 0.3 };
  eye.x += (look.x - eye.x) * k;
  eye.y += (look.y - eye.y) * k;
  blink -= dt;
  if (blink < -0.17) blink = 2.4 + Math.random() * 3.6;
  // it opens its eyes when it is all there
  shut = gather > 0.1 ? 1 : blink < 0 ? 1 - Math.abs(blink + 0.085) / 0.085 : 0;
}

/** Now and then a card leaves the ring, always on the side the reader is not on. It is back in line the moment they come near. Where the subject is deception, more of them do. */
function stray(now: number, dt: number, still: boolean): boolean {
  const L = world.L, step = stepOf(L), most = line.topic(stopHere()) === 8 ? 3 : 1, quiet = still && !calm.matches;
  if (quiet && pace > 0.5 && now > strayAt && strays.length < most) {
    const away = pointer.mouse ? angleTo(L, 2 * L.ball.x - pointer.x, 2 * L.ball.y - pointer.y) : Math.random() * TAU;
    const k = Math.round(shortest(L.mark, away + (Math.random() - 0.5) * 1.8) / step), at = here + k;
    if (Math.abs(k) > 3 && Math.abs(k) < Math.PI / step - 6 && at >= 0 && at < line.length && strays.every((v) => Math.abs(v.place - at) > 3)) {
      strays.push({ place: at, much: 0, lean: (Math.random() < 0.5 ? -1 : 1) * (0.36 + Math.random() * 0.18), out: true });
      strayAt = now + 900 + Math.random() * 2200;
    }
  }
  for (const v of strays) {
    const a = L.mark + (v.place - dial) * step, r = L.ball.r - L.card / 2, near = Math.hypot(L.ball.x + Math.cos(a) * r - pointer.x, L.ball.y + Math.sin(a) * r - pointer.y) < Math.max(130, L.card * 3.6);
    if (v.out && (!quiet || (pointer.mouse && near))) { v.out = false; strayAt = now + 1600 + Math.random() * 2400; }
    v.much += ((v.out ? 1 : 0) - v.much) * (1 - Math.exp(-dt * (v.out ? 1.8 : 24)));
  }
  for (let i = strays.length; i--;) if (!strays[i]!.out && strays[i]!.much < 0.01) strays.splice(i, 1);
  return strays.some((v) => !v.out || v.much < 0.99);
}

/* ---------- the hand ---------- */

const pointer = { x: innerWidth / 2, y: innerHeight / 2, mouse: false };
/** Any sign of the reader. */
let lay = "";
for (const type of ["pointermove", "pointerdown", "keydown", "wheel", "focus"] as const) addEventListener(type, (e) => {
  // a browser repeats the place of a mouse that rests whenever the page changes under it. That is nobody
  if (e.type === "pointermove") { const at = `${(e as PointerEvent).clientX} ${(e as PointerEvent).clientY}`; if (at === lay) return; lay = at; }
  watch.seen = performance.now();
  watch.left = false;
}, { passive: true, capture: true });
/** The reader went away, on one side or the other. */
const leave = () => { if (watch.left) return; watch.left = true; watch.seen = performance.now(); watch.side = pointer.x < world.L.W / 2 ? -1 : 1; stir(); };
addEventListener("blur", leave);
type Grip = { id: number; what: "ball" | "ring" | "page"; x: number; y: number; at: number; from: { x: number; y: number; at: number }; way: 0 | 1 | -1; angle: number; touch: boolean };
let grip: Grip | undefined, swallow = 0;

const inBall = (x: number, y: number) => { const b = home(stopHere()); return Math.hypot(x - b.x, y - b.y) < b.r - b.ring * world.L.card; };
const ringAt = (x: number, y: number, slack: number) => (isCover(stopHere()) || view === "field" || (view === "list" && world.L.tall) ? undefined : placeUnder(world.L, dial, x, y, slack));

addEventListener("pointerdown", (e) => {
  // two fingers are for enlarging the page: whatever the first one held is let go
  if (!e.isPrimary) { const off = new PointerEvent("pointercancel", { pointerId: (grip ?? press)?.id ?? -1 }); letGo(off); return lift(off); }
  if (e.button || grip || !line.length) return;
  const el = e.target as HTMLElement, touch = e.pointerType !== "mouse", onStage = el === canvas;
  if (!onStage && !(touch && el.closest("#pages"))) return;
  if (view === "field") return;
  if (view === "list" && world.L.tall) return;
  const onRing = onStage && ringAt(e.clientX, e.clientY, touch ? 12 : 4) !== undefined, onBall = inBall(e.clientX, e.clientY);
  if (!onRing && !onBall && !touch) return;
  grip = { id: e.pointerId, what: onRing ? "ring" : onBall ? "ball" : "page", x: e.clientX, y: e.clientY, at: e.timeStamp, from: { x: e.clientX, y: e.clientY, at: e.timeStamp }, way: -1, angle: angleTo(world.L, e.clientX, e.clientY), touch };
  if (onStage) canvas.setPointerCapture(e.pointerId);
  // catching the ring while it rolls stops it
  if (onRing && scrub) { scrub.rest = undefined; }
  stir();
});

addEventListener("pointermove", (e) => {
  pointer.x = e.clientX; pointer.y = e.clientY; pointer.mouse = e.pointerType === "mouse";
  // even the small mark keeps an eye on you
  look.style.transform = `translate(${(clamp(-1, (e.clientX - 47) / (world.L.W * 0.5), 1) * 1.6).toFixed(1)}px,${(clamp(-1, (e.clientY - 32) / (world.L.H * 0.5), 1) * 1.6).toFixed(1)}px)`;
  if (!grip || e.pointerId !== grip.id) return point(e);
  const dx = e.clientX - grip.x, dy = e.clientY - grip.y, seconds = Math.max(0.001, (e.timeStamp - grip.at) / 1000), L = world.L;
  if (grip.way < 0) {
    if (Math.hypot(e.clientX - grip.from.x, e.clientY - grip.from.y) < (grip.touch ? 9 : 5)) return;
    if (!grip.touch) document.body.classList.add("held");
    hover.on = hand.over = false;
    tip.classList.remove("on");
    if (grip.what === "ring") { grip.way = 0; startScrub("ring"); } else {
      grip.way = Math.abs(e.clientX - grip.from.x) >= Math.abs(e.clientY - grip.from.y) || view === "list" ? 0 : 1;
      if (grip.way === 1 && grip.what === "page") { grip = undefined; return; }
      settle();
      axis = grip.way;
      turning.held = true;
    }
  }
  if (grip.what === "ring") {
    const angle = angleTo(L, e.clientX, e.clientY), by = -shortest(grip.angle, angle) / stepOf(L);
    grip.angle = angle;
    scrubTo(dial + by);
    if (scrub) scrub.v += (by / seconds - scrub.v) * 0.4;
  } else {
    const unit = (grip.way ? L.ball.r * 1.35 : grip.touch ? Math.min(L.W * 0.82, L.ball.r * 1.7) : L.ball.r * 1.5), by = -(grip.way ? dy : dx) / unit;
    turning.pull(by, seconds, open);
  }
  grip.x = e.clientX; grip.y = e.clientY; grip.at = e.timeStamp;
  stir();
});

function letGo(e: PointerEvent) {
  if (!grip || e.pointerId !== grip.id) return;
  const was = grip;
  grip = undefined;
  document.body.classList.remove("held");
  if (was.way < 0) {
    if (e.type === "pointercancel" || e.timeStamp - was.from.at > 600) return;
    if (was.what === "ring") { const k = clamp(0, Math.round(ringAt(e.clientX, e.clientY, 14) ?? here), line.length - 1); if (k !== here) { go(k); address(true); } } else if (was.what === "ball") {
      endScrub();
      // under the glass a press opens the card. Elsewhere it turns the ball, toward the side that was pressed
      if (isCover(stopHere()) && lens.on && found >= 0) { const to = found; lens.on = false; tip.classList.remove("on"); go(line.place(to)); address(true); } else step(isCover(stopHere()) || e.clientX >= home(stopHere()).x ? 1 : -1);
    }
    return;
  }
  swallow = e.timeStamp;
  if (was.what === "ring") {
    if (scrub) scrub.rest = clamp(0, Math.round(dial + (e.timeStamp - was.at > 90 ? 0 : clamp(-40, scrub.v * 0.32, 40))), line.length - 1);
    if (calm.matches && scrub) { dial = scrub.rest!; endScrub(); }
  } else {
    const off = e.type === "pointercancel";
    if (off || e.timeStamp - was.at > 90) turning.v = 0;
    turning.drop(open, 1);
    if (off) turning.goal = 0;
    if (calm.matches) { const goal = turning.goal; turning.x = turning.v = turning.goal = 0; if (goal) { there = -1; prepare(target(goal)); arrive(); } }
  }
  stir();
}
addEventListener("pointerup", letGo);
addEventListener("pointercancel", letGo);
// a swipe that began on a button is not a press of that button
addEventListener("click", (e) => { if (e.timeStamp - swallow < 60) { e.stopPropagation(); e.preventDefault(); } }, true);

/** A mouse over things, with nothing held. */
function point(e: PointerEvent) {
  if (e.pointerType !== "mouse" || view === "field") return;
  const el = e.target as HTMLElement, on = el === canvas, L = world.L, { clientX: x, clientY: y } = e;
  const k = on && !scrub ? ringAt(x, y, 3) : undefined, place = k === undefined ? -1 : Math.round(k);
  hover.on = place >= 0 && place < line.length;
  if (hover.on) hover.place = k!;
  lens.on = view === "read" && isCover(stopHere()) && on && inBall(x, y);
  if (lens.on || lens.much) { lens.x = x; lens.y = y; }
  const over = on && !isCover(stopHere()) && inBall(x, y);
  if (over !== hand.over) { hand.over = over; sheets[f].el.classList.toggle("touched", over); }
  if (over) { const b = L.ball, r = b.r - L.card - 6; hand.x = (x - b.x) / r; hand.y = (y - b.y) / r; }
  canvas.style.cursor = hover.on || lens.on ? "pointer" : over ? "grab" : "";
  if (lens.on) { /* the glass names what is under it */ } else if (hover.on) { const a = L.mark + (place - dial) * stepOf(L), r = L.ball.r - L.card / 2; label(line.stops[place]!, L.ball.x + Math.cos(a) * r, L.ball.y + Math.sin(a) * r, L.card); } else tip.classList.remove("on");
  stir();
}
document.documentElement.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") leave(); if (view === "field") offLines(); hover.on = hand.over = lens.on = false; tip.classList.remove("on"); wake(); });

/* all lines at once: strings to pluck, a ball to pull at, and a glass to see its cards */

/** What a press on the page of all lines is doing. */
let press: { id: number; x: number; y: number; at: number; ball: boolean; touch: boolean; moved: boolean; held: number } | undefined;
function offLines(now = false) {
  early = null;
  lens.on = false;
  tip.classList.remove("on");
  if (now) field.leave(); else field.away();
  wake();
}
let struck = { x: NaN, y: NaN };
/** What a pointer did while the ball was still gathering. It is heard as soon as there is something to touch. */
let early: PointerEvent | null = null;
/** The pointer is over the page of all lines. */
function strum(e: PointerEvent, el = e.target as HTMLElement) {
  const { clientX: x, clientY: y } = e, touch = e.pointerType !== "mouse", R = world.L.hold;
  // the names can be held as soon as their lines are being drawn, the ball once it is whole
  if (slide < 1 && !(slide > 1 - LATE && el.closest("#reins-rows"))) { early = e; return; }
  early = null;
  // a browser repeats the place of a mouse that rests whenever the page changes under it. That is not a hand that moves
  if (e.type === "pointermove" && x === struck.x && y === struck.y) return;
  struck = { x, y };
  if (press && e.pointerId === press.id && Math.hypot(x - press.x, y - press.y) > (press.touch ? 9 : 5)) press.moved = true;
  if (press?.ball && !press.touch) {
    // with a mouse the ball itself can be pulled: every line gives a little
    if (press.moved) { document.body.classList.add("held"); lens.on = false; tip.classList.remove("on"); field.drag({ x: x - press.x, y: y - press.y }); }
    return stir();
  }
  if (!press && el !== canvas && !el.closest("#reins-rows")) return offLines();
  // a finger covers what it is on, so the glass stands above it
  const up = touch && press?.ball ? Math.min(74, glass() * 0.9) : 0, side = up && R.half ? -34 : 0;
  field.touch(x + side, y - up, !touch);
  lens.on = field.over >= 0 && (!touch || !!press?.ball);
  if (lens.on || lens.much) { lens.x = x + side; lens.y = y - up; }
  canvas.style.cursor = field.held >= 0 ? "pointer" : "";
  if (!lens.on) tip.classList.remove("on");
  stir();
}
/** Where the card under the glass is from. */
const credit = () => { if (lens.on && field.over >= 0) { const [x, y] = field.spot(field.over); label(field.over, x, y, glass() * 0.62, !press?.touch); } };
addEventListener("pointermove", (e) => { if (view === "field") strum(e); });
addEventListener("pointerdown", (e) => {
  if (view !== "field" || e.button || !e.isPrimary || press || slide < 1) return;
  const el = e.target as HTMLElement, onStage = el === canvas;
  if (!onStage && !el.closest("#reins-rows")) return;
  press = { id: e.pointerId, x: e.clientX, y: e.clientY, at: e.timeStamp, ball: onStage && field.inside(e.clientX, e.clientY), touch: e.pointerType !== "mouse", moved: false, held: field.held };
  if (onStage) canvas.setPointerCapture(e.pointerId);
  strum(e);
});
function lift(e: PointerEvent) {
  if (!press || e.pointerId !== press.id) return;
  const was = press, stop = field.over;
  press = undefined;
  document.body.classList.remove("held");
  field.drag(undefined);
  stir();
  if (was.touch) { lens.on = false; tip.classList.remove("on"); }
  if (e.type === "pointercancel") return offLines(true);
  if (was.moved && !(was.touch && was.ball)) { swallow = e.timeStamp; return; }
  if (!was.ball) { if (e.target === canvas && field.held >= 0 && (!was.touch || field.held === was.held)) leaveFor(N + field.held); return; }
  // a finger looks first and lets go on what it wants; a quick tap takes hold of the slice, and a second one follows it
  if (was.touch && !was.moved && e.timeStamp - was.at < 260) { if (field.held >= 0 && field.held === was.held) leaveFor(N + field.held); } else if (stop >= 0) leaveFor(stop);
}
addEventListener("pointerup", lift);
addEventListener("pointercancel", lift);
function leaveFor(stop: number) { shutField(line.place(stop)); address(true); }
$("#reins-rows").addEventListener("focusin", (e) => { const t = (e.target as HTMLElement).dataset.line; if (t !== undefined) { field.hold(Number(t)); stir(); } });
$("#reins-rows").addEventListener("focusout", () => { if (view === "field") offLines(); });

const years = $("#years");
const until = (x: number) => { field.back((x - world.L.hold.years.x) / world.L.hold.years.w); stir(); };
years.addEventListener("pointerdown", (e) => {
  if (e.button) return;
  years.setPointerCapture(e.pointerId);
  until(e.clientX);
  const move = (m: PointerEvent) => until(m.clientX);
  years.addEventListener("pointermove", move);
  years.addEventListener("lostpointercapture", () => years.removeEventListener("pointermove", move), { once: true });
});
years.addEventListener("keydown", (e) => {
  const by = ({ ArrowLeft: -0.02, ArrowDown: -0.02, ArrowRight: 0.02, ArrowUp: 0.02, PageDown: -0.1, PageUp: 0.1, Home: -1, End: 1 } as Record<string, number>)[e.key];
  if (!by) return;
  e.preventDefault();
  e.stopPropagation();
  field.back(field.until + by);
  stir();
});

/** From line to line with the arrow keys: up and down along one side, left and right across the ball. */
function toLine(across: number, down: number) {
  const rows = [...document.querySelectorAll<HTMLElement>("#reins-rows button")], t = field.held, L = world.L.hold.half ? rows.length : 10, right = t >= L;
  let k = t < 0 ? (across > 0 ? L % rows.length : 0) : across ? (right ? (across < 0 ? Math.round(((t - L) * (L - 1)) / (rows.length - L - 1)) : t) : across > 0 && L < rows.length ? L + Math.round((t * (rows.length - L - 1)) / (L - 1)) : t) : clamp(0, t + down, rows.length - 1);
  while (rows[k] && rows[k]!.parentElement!.classList.contains("none")) k += down || 1;
  rows[k]?.focus();
}

/** A name beside something small. */
let labelled = "";
/** `brief`: the headline stands somewhere else already. */
function label(stop: number, x: number, y: number, room: number, brief = false) {
  if (stop + String(brief) !== labelled) {
    labelled = stop + String(brief);
    const l = links[stop], face = faceOf(stop), t = TOPICS[line.topic(stop)], from = l ? [l.source, dateText(l.date, true)].filter(Boolean).join(", ") : face ? called(face.word) : t!.name;
    if (brief) tip.replaceChildren(from); else tip.replaceChildren(l ? l.headline : face ? face.ask : t!.question, h("small", {}, from));
  }
  tip.classList.add("on");
  const b = tip.getBoundingClientRect(), above = y - room - b.height - 8;
  tip.style.transform = `translate(${clamp(8, x - b.width / 2, world.L.W - b.width - 8)}px,${above > 6 ? above : y + room + 8}px)`;
}

/* words that move the picture: the verb takes it out of line, the noun lights up */
jolt = 1;
pages.addEventListener("pointerover", (e) => { if ((e.target as HTMLElement).dataset.part) { jolt = 0; stir(); } });
pages.addEventListener("pointerout", (e) => { if ((e.target as HTMLElement).dataset.part) { jolt = 1; stir(); } });

/* the line itself */
const placeOn = (x: number) => {
  const { rule } = world.L, share = clamp(0, (x - rule.x) / rule.w, 1);
  return line.length === full.length ? line.place(Math.min(N - 1, Math.floor(share * N))) : Math.min(line.length - 1, Math.floor(share * line.length));
};
slider.addEventListener("pointerdown", (e) => {
  if (e.button) return;
  slider.setPointerCapture(e.pointerId);
  startScrub("line");
  scrubTo(placeOn(e.clientX));
  const move = (m: PointerEvent) => { if (scrub) scrubTo(placeOn(m.clientX)); };
  slider.addEventListener("pointermove", move);
  slider.addEventListener("lostpointercapture", () => { slider.removeEventListener("pointermove", move); tip.classList.remove("on"); endScrub(); address(true); }, { once: true });
});
slider.addEventListener("pointermove", (e) => { if (!scrub && e.pointerType === "mouse") label(line.stops[placeOn(e.clientX)]!, e.clientX, world.L.rule.y, 14); });
slider.addEventListener("pointerleave", () => tip.classList.remove("on"));

let rolled = 0, rolledAt = 0;
addEventListener("wheel", (e) => {
  if ((e.target as HTMLElement).closest("#scroll") || e.ctrlKey) return;
  if (view === "field") { field.back(field.until + (e.deltaY * (e.deltaMode ? 24 : 1)) / 2400); return stir(); }
  if (view !== "read") return;
  const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, now = e.timeStamp;
  if (now - rolledAt > 260) rolled = 0;
  rolled += d * (e.deltaMode ? 24 : 1);
  if (Math.abs(rolled) > 40 && now - stepped > 300) { stepped = now; step(Math.sign(rolled)); rolled = 0; }
  rolledAt = now;
}, { passive: true });
let stepped = 0;

/* ---------- presses ---------- */

async function study(what: readonly number[], button: HTMLElement) {
  const words = brief(what.map((i) => links[i]!));
  try { await navigator.clipboard.writeText(words); } catch {
    const area = h("textarea", { class: "heard" });
    area.value = words;
    document.body.append(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  const was = button.textContent;
  button.textContent = "Copied. Paste it to your AI";
  say("Copied. Paste it to your AI.");
  setTimeout(() => { button.textContent = was; }, 3200);
}

function keep(link: number) {
  const now = kept.toggle(link);
  for (const b of document.querySelectorAll<HTMLElement>(`[data-keep="${link}"]`)) { b.textContent = now ? "Kept" : "Keep"; b.setAttribute("aria-pressed", String(now)); }
  tabs();
  if (mode === "kept") sift();
  say(now ? "Kept" : "Let go");
  stir();
}

document.addEventListener("click", (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>("button, a");
  if (!el) return;
  const d = el.dataset;
  if (d.go !== undefined) { visit(Number(d.go)); address(true); } else if (d.step) step(1);
  else if (d.thread) { openList("thread", Number(d.thread)); address(true); } else if (d.keep) keep(Number(d.keep));
  else if (d.study) void study(d.study === "all" ? line.stops : [Number(d.study)], el);
  else if (d.kind) { kind = kind === Number(d.kind) ? -1 : Number(d.kind); sift(); } else if (d.clear) { query = find.value = ""; kind = -1; sift(); } else if (d.start) { mode = "all"; sift(); shutList(2); }
});
$("#before").append(icon("before"));
$("#next").append(icon("next"));
$("#before").addEventListener("click", () => step(-1));
$("#next").addEventListener("click", () => step(1));
$("#home").addEventListener("click", () => { clear(); if (view === "list") shutList(); go(0); });
$("#to-field").addEventListener("click", () => { if (view === "field") shutField(); else openField(); address(true); });
$("#to-list").addEventListener("click", () => { if (view === "list" && mode === "all") shutList(); else openList("all"); address(true); });
$("#to-kept").addEventListener("click", () => { if (view === "list" && mode === "kept") { clear(); shutList(); } else openList("kept"); address(true); });
$("#to-sound").addEventListener("click", (e) => (e.currentTarget as HTMLElement).setAttribute("aria-pressed", String(sound.toggle())));

/** Back to the whole line. */
function clear() { hush(); if (query || kind >= 0 || mode !== "all") { query = find.value = ""; kind = -1; mode = "all"; sift(); } }
/** Open the page at a place, from wherever the reader is. */
const read = (place: number) => (view === "list" ? shutList(place) : go(place));
/** The same for a stop, even if it is not on the line just now. */
function visit(stop: number) {
  if (!line.has(stop)) clear();
  read(line.place(stop));
}

let typing = 0;
/** What was typed a moment ago is not looked for any more. */
function hush() { clearTimeout(typing); typing = 0; }
/** Put the links on the line that hold the words. */
function seek() {
  hush();
  query = find.value.trim();
  settle();
  if (query && view === "read") { view = "list"; listBox.hidden = false; mode = "all"; if (isCover(stopHere())) here = dial = 2; tabs(); size(); }
  sift();
  rest();
}
find.addEventListener("input", () => { hush(); typing = window.setTimeout(seek, 90); });

addEventListener("keydown", (e) => {
  const typingNow = e.target === find;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === "Escape") {
    hush();
    if (find.value) { query = find.value = ""; sift(); } else if (view === "field") { shutField(); } else if (view === "list") { const back = mode === "thread" ? root : stopHere(); clear(); shutList(line.place(back)); } else clear();
    find.blur();
    return;
  }
  if (typingNow) { if (e.key === "Enter" || e.key === "ArrowDown") { if (typing) seek(); find.blur(); if (line.length) read(0); e.preventDefault(); } return; }
  const act = ({
    ArrowRight: () => (view === "field" ? toLine(1, 0) : step(1)), ArrowLeft: () => (view === "field" ? toLine(-1, 0) : step(-1)),
    ArrowDown: () => (view === "field" ? toLine(0, 1) : view === "list" ? step(1) : step(1, 1)), ArrowUp: () => (view === "field" ? toLine(0, -1) : view === "list" ? step(-1) : step(-1, 1)),
    ...(view === "field" ? {} : { PageDown: () => go(bound() + 10), PageUp: () => go(bound() - 10), Home: () => go(0), End: () => go(line.length - 1) }),
    "/": () => find.focus(), k: () => { const s = line.stops[bound()] ?? 0; if (line.isLink(s)) keep(s); }, t: () => $("#to-field").click(), l: () => $("#to-list").click(),
    Enter: () => { const l = links[line.stops[bound()] ?? 0]; if (l && view === "read") open_(l.url); else if (view === "list") shutList(); else step(1); },
  } as Record<string, () => void>)[e.key];
  if (!act || (e.key === "Enter" && (e.target as HTMLElement).closest("button, a"))) return;
  e.preventDefault();
  act();
});
const open_ = (url: string) => window.open(url, "_blank", "noopener");

/* ---------- start ---------- */

/** What the page address asks for. */
function asked(): { stop: number; view: typeof view; mode: typeof mode; of?: number } {
  const name = decodeURIComponent(location.hash.slice(1)), t = TOPICS.findIndex((_, k) => slug(k) === name), i = byId.get(name);
  const of = name.startsWith(LINE) ? byId.get(name.slice(LINE.length)) : undefined;
  if (of !== undefined) return { stop: of, view: "list", mode: "thread", of };
  return { stop: i ?? (t >= 0 ? N + t : full[0]!), view: name === "topics" ? "field" : name === "list" || name === "kept" ? "list" : "read", mode: name === "kept" ? "kept" : "all" };
}
function travel() {
  const to = asked(), state = history.state as { stop?: number } | null;
  if (to.view === "field") return openField();
  if (to.view === "list") return openList(to.mode, to.of);
  visit(location.hash ? to.stop : (state?.stop ?? to.stop));
}
addEventListener("popstate", travel);

function boot() {
  const L = world.L, phone = L.W < 700 || L.H < 560, live = clamp(512, Math.round(L.ball.r * 2 * Math.min(devicePixelRatio, 2) * 0.9), 1408), sharp = devicePixelRatio >= 1.4 ? Math.min(168, Math.round(52 * devicePixelRatio)) : 0;
  const topics = links.map((l) => l.topic);
  try { stage = new Stage(canvas, pictures, pack.says, bytes(pack.films), topics, phone ? 48 : 64, live, sharp); } catch { stage = new FlatStage(replace(), pictures, pack.says, topics); }
  stage.arrange("a", places);
  stage.arrange("b", field.slots);
}
/** A canvas that once had one kind of drawing never gets another kind, so a new one takes its place. */
function replace(): HTMLCanvasElement { const c = canvas.cloneNode() as HTMLCanvasElement; canvas.after(c); canvas.style.display = "none"; c.id = "flat"; return c; }

const still = () => view === "read" && !turning.x && !gather && !slide && !scrub && !grip;
/** Gets ready for what may come next, and only while nothing moves: every drawing tool once, then the widths of the letters. */
function getReady() {
  if (!still()) return void setTimeout(getReady, 400);
  stage.touch();
  warm(still);
}

async function start() {
  await Promise.all(["900 100px Anybody", "500 16px Zen", "700 16px Zen"].map((s) => document.fonts.load(s, "Alignment?ł")));
  readRise();
  boot();
  raf = 0;
  const to = asked();
  if (stage instanceof Stage && to.view === "read" && !calm.matches) { gather = 1; document.body.classList.add("gather"); } else { document.body.classList.add("landed"); }
  here = line.place(to.stop);
  dial = here;
  big[0] = stopHere();
  stage.pictures.begin([...new Set([stopHere(), line.stops[Math.min(here + 1, line.length - 1)]!, ...line.stops.slice(Math.max(0, here - 6), here + 7)].filter((s) => s < N + 19).map((s) => pictures[s]!.craft))]);
  if (!gather) stage.pictures.rest();
  size();
  tabs();
  rest();
  if (to.view === "field") openField(); else if (to.view === "list") openList(to.mode, to.of);
  document.body.classList.add("on");
  setTimeout(getReady, 3200);
  watch.seen = performance.now();
  strayAt = watch.seen + 3000;
  let resizing = 0;
  addEventListener("resize", () => { cancelAnimationFrame(resizing); resizing = requestAnimationFrame(() => { size(); }); });
  night.addEventListener("change", () => { nightfall(); wake(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) stir(); });
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); cancelAnimationFrame(raf); raf = -1; });
  canvas.addEventListener("webglcontextrestored", () => { raf = 0; boot(); stage.pictures.rest(); size(); if (line.length < full.length) sift(); if (view === "field") layField(); stir(); });
}
void start();
