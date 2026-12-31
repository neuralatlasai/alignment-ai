/** All the pictures: a small print of every one, and large live ones that move and answer the hand. */
import { film } from "../film.ts";
import { AMBER_RGB, INK_RGB } from "../colours.ts";
import { type Picture, drawings, recipe } from "../picture/recipe.ts";
import { CRAFT_NAMES } from "./crafts.ts";
import { type GL, Program, textureArray } from "./gl.ts";
import { Press, RECIPE } from "./press.ts";
import { REACH, Shapes } from "./shapes.ts";

/** Pictures on one side of a page of small prints. */
export const ACROSS = 32;
const EACH = ACROSS * ACROSS;
/** How many sharp prints there is room for: more than one page ever shows. */
const SHARP = 96;

/** What a live picture is doing. */
export interface Mood { ready: number; beat: number; touch: readonly [number, number, number] }

/** The four real colours of a picture, one column each. */
export function dyes(p: Picture): Float32Array {
  const column = (c: readonly number[]) => [c[0]! / 255, c[1]! / 255, c[2]! / 255, 1];
  return new Float32Array([film(p.films[0]), INK_RGB, AMBER_RGB, film(p.films[1])].flatMap(column));
}

export class Pictures {
  readonly press: Press;
  /** Small prints as plates: red is ink, green amber, blue the second film. What is left is the first film. */
  readonly small: WebGLTexture;
  readonly cell: number;
  /** Two large pictures: the one in front and the one on the other side. */
  readonly live: WebGLTexture;
  readonly liveSize: number;
  /** Prints as fine as the screen, for the small pictures that are on the page now. One to a layer. Not there on coarse screens. */
  readonly sharp: WebGLTexture | undefined;
  private readonly sharpSize: number;
  private readonly layer = new Map<number, number>();
  private readonly held = Array<number>(SHARP).fill(-1);
  private readonly seen = Array<number>(SHARP).fill(0);
  private clock = 1;
  private readonly gl: GL;
  private readonly all: readonly Picture[];
  private readonly sheet: Shapes;
  private readonly large: Shapes;
  private readonly draws;
  private readonly frame: WebGLFramebuffer;
  private readonly sorted: Float32Array;
  /** For each craft: the runs of prints that share a page. */
  private readonly runs: { layer: number; first: number; count: number }[][] = [];
  private readonly left = new Set<number>();
  private readonly loaded = [-1, -1];
  private readonly one = new Float32Array(RECIPE);
  private sheets = 0;
  private stale = 0;

  constructor(gl: GL, all: readonly Picture[], says: readonly string[], cell: number, liveSize: number, sharpSize = 0) {
    this.gl = gl;
    this.all = all;
    this.cell = cell;
    this.liveSize = liveSize;
    this.draws = drawings(says);
    this.press = new Press(gl);
    const pages = Math.ceil(this.draws.length / 64), layers = Math.ceil(all.length / EACH);
    this.sheet = new Shapes(gl, 128, 8, pages);
    this.large = this.sheet.sibling(Math.min(768, liveSize), 1, 4);
    this.sheets = pages;
    this.small = textureArray(gl, gl.RGB565, cell * ACROSS, layers, true);
    this.live = textureArray(gl, gl.RGBA8, liveSize, 2, false);
    this.sharpSize = sharpSize;
    this.sharp = sharpSize ? textureArray(gl, gl.RGB565, sharpSize, SHARP, true) : undefined;
    this.frame = gl.createFramebuffer()!;
    const order = all.map((_, i) => i).sort((a, b) => all[a]!.craft - all[b]!.craft || a - b);
    this.sorted = new Float32Array(all.length * RECIPE);
    order.forEach((link, k) => {
      const p = all[link]!, at = k * RECIPE, place = link % EACH, layer = Math.floor(link / EACH);
      recipe(p, this.sorted, at, REACH);
      this.sorted.set([(place % ACROSS) / ACROSS, Math.floor(place / ACROSS) / ACROSS, 1 / ACROSS, 1 / ACROSS], at);
      const runs = (this.runs[p.craft] ??= []), last = runs[runs.length - 1];
      if (last?.layer === layer) last.count++; else runs.push({ layer, first: k, count: 1 });
    });
    this.runs.forEach((_, craft) => this.left.add(craft));
  }

  get done() { return !this.sheets && !this.left.size && !this.stale; }

  /** Start with the crafts that are needed first. */
  begin(first: readonly number[]) {
    if (!Program.inTurn) for (const c of first) this.press.prepare(c);
    const left = [...this.left];
    this.left.clear();
    for (const c of [...first, ...left]) if (left.includes(c)) this.left.add(c);
  }
  /** Then all the others. */
  rest() { this.begin([...CRAFT_NAMES.keys()]); }

  /** Do a little more of the printing. Call once a frame until `done`. */
  work(most = 3) {
    const { gl } = this;
    if (this.sheets) { const k = --this.sheets; this.sheet.bake(k, this.draws.slice(k * 64, k * 64 + 64)); return; }
    let printed = 0, asked = 0;
    for (const craft of [...this.left]) {
      if (printed >= most) break;
      if (!this.press.isBegun(craft) && (printed || !this.press.free)) continue;
      if (!this.press.isKnown(craft) && (asked++ > 1 || !this.press.isReady(craft))) continue;
      if (!printed) { this.press.load(this.sorted); gl.disable(gl.DEPTH_TEST); gl.viewport(0, 0, this.cell * ACROSS, this.cell * ACROSS); }
      for (const { layer, first, count } of this.runs[craft]!) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame);
        gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.small, 0, layer);
        this.press.print(craft, first, count, this.sheet, this.cell);
      }
      this.left.delete(craft);
      printed++;
    }
    if (printed) this.stale++;
    // smaller sizes are made from the prints now and then, and at the end
    if (this.stale && (!this.left.size || this.stale > 3 || !printed)) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.small);
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      this.stale = 0;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /** See that the pictures on the page have sharp prints, a few new ones at a time. True once they all do. */
  sharpen(links: readonly number[]): boolean {
    if (!this.sharp) return true;
    if (this.sheets) return false;
    const { gl, layer, held, seen, sharpSize: size } = this;
    this.clock++;
    for (const l of links) { const k = layer.get(l); if (k !== undefined) seen[k] = this.clock; }
    let left = 10, all = true;
    for (const link of links) {
      if (layer.has(link)) continue;
      const { craft } = this.all[link]!;
      if (!left || (Program.inTurn && !this.press.isBegun(craft)) || !this.press.isReady(craft)) { all = false; continue; }
      // the print that has been out of sight longest makes room
      let k = 0;
      for (let i = 1; i < SHARP; i++) if (seen[i]! < seen[k]!) k = i;
      if (seen[k] === this.clock) break;
      layer.delete(held[k]!);
      layer.set(link, k);
      held[k] = link; seen[k] = this.clock;
      recipe(this.all[link]!, this.one, 0, REACH);
      this.one.set([0, 0, 1, 1], 0);
      this.press.load(this.one);
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame);
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.sharp, 0, k);
      gl.viewport(0, 0, size, size);
      gl.disable(gl.DEPTH_TEST);
      this.press.print(craft, 0, 1, this.sheet, size);
      left--;
    }
    if (left < 10) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.sharp);
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    return all;
  }
  /** Which layer holds the sharp print of a link, or -1. */
  layerOf(link: number) { return this.layer.get(link) ?? -1; }

  /** Whether a link's large picture can be drawn without making the page wait. */
  canShow(link: number) { return this.press.isReady(this.all[link]!.craft); }

  /** Draw a link's large picture on one side of the object. */
  show(side: 0 | 1, link: number, mood: Mood) {
    const { gl } = this, p = this.all[link]!;
    if (this.loaded[side] !== link) {
      this.large.bake(side * 2, [this.draws[p.a]!]);
      this.large.bake(side * 2 + 1, [this.draws[p.b]!]);
      this.loaded[side] = link;
    }
    recipe({ ...p, a: side * 2, b: side * 2 + 1 }, this.one, 0, REACH);
    // slots come from the holder, whose number was just replaced
    const true_ = new Float32Array(RECIPE);
    recipe(p, true_, 0, REACH);
    this.one.set(true_.subarray(8, 12), 8);
    this.one.set([0, 0, 1, 1], 0);
    this.press.load(this.one);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame);
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.live, 0, side);
    gl.viewport(0, 0, this.liveSize, this.liveSize);
    gl.disable(gl.DEPTH_TEST);
    this.press.print(p.craft, 0, 1, this.large, this.liveSize, (q) => setMood(q, mood));
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  /** Print some links side by side in real colours into whatever is being drawn to, each `size` pixels wide. */
  proof(links: readonly number[], size: number, across: number, down: number) {
    const { gl } = this, recipes = new Float32Array(links.length * RECIPE);
    links.forEach((link, k) => {
      recipe(this.all[link]!, recipes, k * RECIPE, REACH);
      recipes.set([(k % across) / across, Math.floor(k / across) / down, 1 / across, 1 / down], k * RECIPE);
    });
    this.press.load(recipes);
    gl.disable(gl.DEPTH_TEST);
    gl.viewport(0, 0, size * across, size * down);
    links.forEach((link, k) => {
      const p = this.all[link]!;
      this.press.print(p.craft, k, 1, this.sheet, size, (q) => { q.set("dyed", 1); gl.uniformMatrix4fv(gl.getUniformLocation(q.id, "dyes"), false, dyes(p)); });
    });
  }
}

const setMood = (q: Program, m: Mood) => q.set("ready", m.ready).set("beat", m.beat).set("touch", ...m.touch);
