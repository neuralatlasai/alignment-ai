/** A small pen for flat geometric posters. Solid shapes only: no outline style, no gradient, no shadow. */

export const GROUND = 0;
export const INK = 1;
export const AMBER = 2;
export const ACCENT = 3;
/** Ground with some ink over it. */
export const SHADE = 4;
/** Ground with some amber light on it. */
export const GLOW = 5;
export type Tone = 0 | 1 | 2 | 3 | 4 | 5;
/** One colour for each tone, in tone order. */
export type Tones = readonly [string, string, string, string, string, string];

/** What a shape stands for, so that a word in the headline can find its shape. */
export type Part = "scene" | "cast" | "thing" | "other" | "count" | "badge";
/** How a shape looks while a different part is being pointed at. */
const HUSHED: readonly Tone[] = [GROUND, SHADE, GLOW, GROUND, GROUND, GROUND];

type Side = "n" | "e" | "s" | "w";
const FACING: Record<Side, number> = { e: 0, s: Math.PI / 2, w: Math.PI, n: -Math.PI / 2 };

export class Pen {
  readonly c: CanvasRenderingContext2D;
  readonly tones: Tones;
  /** When set, only this part keeps its colour. */
  only: Part | undefined;
  /** The colour behind the shape being drawn. A tone that would vanish on it is swapped for one that shows. */
  on: Tone = GROUND;
  /** The stage is flipped left to right. Letters and tools are flipped back so they still read. */
  flipped = false;
  private now: Part = "scene";

  constructor(c: CanvasRenderingContext2D, tones: Tones, only?: Part) {
    this.only = only;
    this.c = c;
    this.tones = tones;
    c.lineCap = "butt";
    c.lineJoin = "miter";
    c.miterLimit = 6;
  }

  part(name: Part): this {
    this.now = name;
    return this;
  }

  tone(t: Tone): this {
    if (t === this.on && t !== GROUND) t = GROUND;
    this.c.fillStyle = this.c.strokeStyle = this.tones[this.only && this.only !== this.now ? HUSHED[t]! : t];
    return this;
  }

  rect(x: number, y: number, w: number, h: number): this {
    this.c.fillRect(x, y, w, h);
    return this;
  }

  disc(x: number, y: number, r: number): this {
    this.c.beginPath();
    this.c.arc(x, y, r, 0, Math.PI * 2);
    this.c.fill();
    return this;
  }

  /** Half a disc whose curve bulges toward one side. */
  half(x: number, y: number, r: number, side: Side): this {
    const a = FACING[side];
    this.c.beginPath();
    this.c.arc(x, y, r, a - Math.PI / 2, a + Math.PI / 2);
    this.c.fill();
    return this;
  }

  poly(...xy: number[]): this {
    this.c.beginPath();
    for (let i = 0; i < xy.length; i += 2) this.c.lineTo(xy[i]!, xy[i + 1]!);
    this.c.closePath();
    this.c.fill();
    return this;
  }

  ring(x: number, y: number, r: number, w: number, from = 0, to = Math.PI * 2): this {
    this.c.lineWidth = w;
    this.c.beginPath();
    this.c.arc(x, y, r - w / 2, from, to);
    this.c.stroke();
    return this;
  }

  /** A square ring. */
  frame(x: number, y: number, w: number, h: number, t: number): this {
    return this.rect(x, y, w, t).rect(x, y + h - t, w, t).rect(x, y + t, t, h - 2 * t).rect(x + w - t, y + t, t, h - 2 * t);
  }

  line(w: number, ...xy: number[]): this {
    this.c.lineWidth = w;
    this.c.beginPath();
    for (let i = 0; i < xy.length; i += 2) this.c.lineTo(xy[i]!, xy[i + 1]!);
    this.c.stroke();
    return this;
  }

  /** An almond made of two arcs. */
  almond(x: number, y: number, w: number, h: number): this {
    this.c.beginPath();
    this.c.moveTo(x - w / 2, y);
    this.c.quadraticCurveTo(x, y - h, x + w / 2, y);
    this.c.quadraticCurveTo(x, y + h, x - w / 2, y);
    this.c.fill();
    return this;
  }

  /** Any outline, written the way SVG writes it. With a width it is a line, without one it is filled. */
  path(d: string, width = 0): this {
    const path = new Path2D(d);
    if (width) { this.c.lineWidth = width; this.c.stroke(path); } else this.c.fill(path);
    return this;
  }

  oval(x: number, y: number, rx: number, ry: number, degrees = 0): this {
    this.c.beginPath();
    this.c.ellipse(x, y, rx, ry, (degrees * Math.PI) / 180, 0, Math.PI * 2);
    this.c.fill();
    return this;
  }

  /** A box with round corners. */
  round(x: number, y: number, w: number, h: number, r: number): this {
    this.c.beginPath();
    this.c.roundRect(x, y, w, h, r);
    this.c.fill();
    return this;
  }

  /** Letters in the headline face, as tall as the 12 units a thing gets, or as wide. */
  say(text: string, width = 12.4, height = 11): this {
    this.c.font = "900 20px Anybody, sans-serif";
    this.c.textAlign = "left";
    this.c.textBaseline = "alphabetic";
    const m = this.c.measureText(text), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    const k = Math.min(height / h, width / w), across = Math.min(k * 1.25, width / w);
    this.c.save();
    this.c.scale(across, k);
    this.c.fillText(text, m.actualBoundingBoxLeft - w / 2, m.actualBoundingBoxAscent - h / 2);
    this.c.restore();
    return this;
  }

  /** Draw something at a place, size and angle. */
  at(x: number, y: number, scale: number, draw: () => void, degrees = 0): this {
    this.c.save();
    this.c.translate(x, y);
    if (degrees) this.c.rotate((degrees * Math.PI) / 180);
    this.c.scale(scale, scale);
    draw();
    this.c.restore();
    return this;
  }

  within(x: number, y: number, w: number, h: number, draw: () => void): this {
    this.c.save();
    this.c.beginPath();
    this.c.rect(x, y, w, h);
    this.c.clip();
    draw();
    this.c.restore();
    return this;
  }
}
