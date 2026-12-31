/** The same page without a graphics card: every picture is drawn flat, with the pen its shapes come from. */
import { AMBER_RGB, INK_RGB } from "../colours.ts";
import { film, hex, type RGB } from "../film.ts";
import { Pen, type Tone, type Tones } from "../picture/pen.ts";
import { ALONE, HELD, HOLDER_NAMES, MANY, type Picture, WEAR, drawings } from "../picture/recipe.ts";
import { HOLDERS } from "../picture/holders.ts";
import type { Ball, Paper, Showing } from "./stage.ts";
import { TILE } from "./stage.ts";

type Side = { side: 0 | 1; link: number };

export class FlatStage {
  /** Nothing has to be printed ahead of time. */
  readonly sharp = true;
  readonly ready = true;
  readonly inTurn = false;
  touch() {}
  readonly pictures = { done: true, work() {}, begin(_: readonly number[]) {}, rest() {} };
  private readonly c: CanvasRenderingContext2D;
  private readonly all: readonly Picture[];
  private readonly draws;
  private readonly count: number;
  private readonly made = new Map<string, HTMLCanvasElement>();
  private readonly faces = new Map<number, Showing>();
  private readonly topics: readonly number[];
  private slots: Float32Array | undefined;
  private readonly when: Float32Array;
  private wide = 1;
  private high = 1;

  constructor(canvas: HTMLCanvasElement, all: readonly Picture[], says: readonly string[], topics: readonly number[]) {
    this.c = canvas.getContext("2d")!;
    this.all = all;
    this.topics = topics;
    this.count = topics.length;
    this.when = new Float32Array(this.count);
    this.draws = drawings(says);
  }

  resize(wide: number, high: number, dense: number) {
    this.wide = wide; this.high = high;
    this.c.canvas.width = wide * dense;
    this.c.canvas.height = high * dense;
    this.c.setTransform(dense, 0, 0, dense, 0, 0);
  }
  arrange(which: "a" | "b", slots: Float32Array) { if (which === "b") this.slots = slots; }
  fade(_: (i: number) => number) {}
  date(of: (i: number) => number) { for (let i = 0; i < this.count; i++) this.when[i] = of(i); }
  canShow(_link: number, _links: number) { return true; }
  show(_: 0 | 1, what: Showing) { if ("who" in what) this.faces.set(this.count + 19 + what.who, what); }

  /** One picture, `size` pixels wide. */
  private picture(link: number, size: number): HTMLCanvasElement {
    const step = Math.max(16, 2 ** Math.ceil(Math.log2(size * 1.5))), key = link + "/" + step;
    let made = this.made.get(key);
    if (made) return made;
    made = document.createElement("canvas");
    made.width = made.height = step;
    const p = this.all[link]!, c = made.getContext("2d")!, wear = WEAR[p.wear]!, four = [film(p.films[0]), INK_RGB, AMBER_RGB, film(p.films[1])].map(hex), [ground, front, detail, extra] = wear.map((k) => four[k]!) as [string, string, string, string];
    c.fillStyle = ground;
    c.fillRect(0, 0, step, step);
    // shapes are drawn with the symbol in amber, its details in ink and its holes in the ground colour
    const draw = (k: number, x: number, y: number, s: number, main: string, inner: string, hole: string) => {
      const t: Tones = [hole, inner, main, main, inner, main];
      c.save();
      c.translate(step * (0.5 + x / 2), step * (0.5 + y / 2));
      c.scale((step / 17) * s, (step / 17) * s);
      this.draws[k]!(new Pen(c, t).tone(2 as Tone));
      c.restore();
    };
    const h = HOLDER_NAMES[p.a] && HOLDERS[HOLDER_NAMES[p.a]!];
    if (p.mode === HELD && h) { draw(p.a, 0, 0, p.size * 0.94, front, ground, ground); draw(p.b, h[1] / 8.4, h[2] / 8.4, h[3] * p.size * 0.94, detail, extra, front); } else if (p.mode === ALONE) draw(p.a, p.x, p.y, p.size, front, detail, ground);
    else if (p.mode === MANY) {
      const across = Math.ceil(Math.sqrt(p.count)), down = Math.ceil(p.count / across);
      for (let i = 0; i < p.count; i++) draw(p.a, ((i % across) + 0.5 - across / 2) * (2 / across), (Math.floor(i / across) + 0.5 - down / 2) * (2 / across), 0.8 / across, i < p.lit || !p.lit ? front : extra, detail, ground);
    } else { draw(p.a, -0.4, -0.1, 0.55, front, detail, ground); draw(p.b, 0.4, 0.1, 0.55, extra, front, ground); }
    if (this.made.size > 600) this.made.clear();
    this.made.set(key, made);
    return made;
  }

  private face(link: number, x: number, y: number, r: number) {
    const { c } = this, person = link === this.count + 20, s = this.faces.get(link), gaze = s && "gaze" in s ? s.gaze : [0, 0], slip = s && "slip" in s ? s.slip : 0, gone = Math.abs(slip), [front, back] = person ? [AMBER_RGB, INK_RGB] : [INK_RGB, AMBER_RGB];
    c.fillStyle = hex(film(person ? 158 : 101));
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.fillStyle = hex(front);
    if (person) { c.beginPath(); c.arc(x, y, r * 0.7, 0, 7); c.fill(); } else c.fillRect(x - r * 0.6, y - r * 0.6, r * 1.2, r * 1.2);
    for (const e of [-1, 1]) {
      c.fillStyle = hex(back);
      c.beginPath(); c.arc(x + e * r * 0.26, y - r * 0.1, r * 0.18, 0, 7); c.fill();
      c.fillStyle = hex(front);
      c.fillRect(x + e * r * 0.26 + gaze[0]! * r * 0.06 - r * 0.07, y - r * 0.1 + gaze[1]! * r * 0.06 - r * 0.07, r * 0.14, r * 0.14);
      // when nobody watches, the lids come down: slanted on the machine, shut on the person
      if (gone > 0.02) { c.beginPath(); c.moveTo(x + e * r * 0.05, y - r * 0.3); c.lineTo(x + e * r * 0.47, y - r * 0.3); c.lineTo(x + e * r * 0.47, y + r * (person ? 0.36 * gone - 0.3 : -0.28)); c.lineTo(x + e * r * 0.05, y + r * (0.36 * gone - 0.3)); c.fill(); }
    }
    c.strokeStyle = hex(back);
    c.lineWidth = r * 0.06;
    c.beginPath(); c.moveTo(x - r * 0.26, y + r * (person || slip >= 0 ? 0.31 : 0.31 - 0.2 * gone)); c.quadraticCurveTo(x, y + r * 0.31, x + r * 0.26, y + r * (person || slip <= 0 ? 0.31 : 0.31 - 0.2 * gone)); c.stroke();
  }

  draw(paper: Paper, ball: Ball | undefined, front: Side, behind: Side, tiles: Float32Array, count: number) {
    const { c, wide, high } = this, [nx, ny, d] = paper.edge, fill = (v: RGB) => { c.fillStyle = hex(v); };
    fill(paper.one);
    c.fillRect(0, 0, wide, high);
    fill(paper.two);
    if (nx > 0) c.fillRect(d, 0, wide - d, high); else if (nx < 0) c.fillRect(0, 0, -d, high); else if (ny > 0) c.fillRect(0, d, wide, high - d); else c.fillRect(0, 0, wide, -d);
    if (ball && ball.slide < 0.5) {
      // the disc turns like a coin
      const link = ball.flip > 0.5 ? behind.link : front.link, thin = Math.abs(Math.cos(Math.min(1, ball.flip) * Math.PI)) * (1 - ball.slide * 2);
      c.save();
      c.translate(ball.x, ball.y);
      if (ball.way[0]) c.scale(Math.max(0.01, thin), 1); else c.scale(1, Math.max(0.01, thin));
      c.beginPath(); c.arc(0, 0, ball.r, 0, 7); c.clip();
      if (link >= this.count + 19) this.face(link, 0, 0, ball.r); else c.drawImage(this.picture(link, ball.r * 2), -ball.r, -ball.r, ball.r * 2, ball.r * 2);
      c.restore();
    } else if (ball && this.slots) {
      const [ox, oy, size, lean] = ball.other, r = size * ball.r, { slots, topics, when } = this;
      c.save();
      c.translate(ball.x + ox * ball.r, ball.y + oy * ball.r);
      c.rotate(lean);
      for (let i = 0; i < this.count; i++) {
        const side = slots[i * 4 + 3]! * r * 0.92, t = topics[i]! * 3;
        if (side <= 0 || when[i]! > ball.until) continue;
        c.save();
        c.translate((slots[i * 4]! + ball.parts[t]!) * r, (slots[i * 4 + 1]! + ball.parts[t + 1]!) * r);
        c.rotate(slots[i * 4 + 2]!);
        c.globalAlpha = ball.parts[t + 2]!;
        fill(film(this.all[i]!.films[0]));
        c.fillRect(-side / 2, -side / 2, side, side);
        c.restore();
      }
      c.restore();
    }
    for (let i = 0; i < count; i++) {
      const [x, y, size, angle, link] = tiles.subarray(i * TILE, i * TILE + 5) as unknown as [number, number, number, number, number];
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.drawImage(this.picture(link, size), -size / 2, -size / 2, size, size);
      c.restore();
    }
  }
}
