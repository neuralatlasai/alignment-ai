/** Everything that is drawn: the page, the ball of cards, the picture they make when they are in line, and the small pictures around it. */
import { AMBER_RGB, INK_RGB } from "../colours.ts";
import type { RGB } from "../film.ts";
import { FILM_MAP, FILM_ROWS } from "../filmmap.ts";
import type { Picture } from "../picture/recipe.ts";
import { FACE_FRAGMENT, FACE_VERTEX } from "./face.ts";
import { type GL, Program } from "./gl.ts";
import { type Mood, Pictures } from "./pictures.ts";
import { BALL_FRAGMENT, BALL_VERTEX, PAPER_FRAGMENT, PAPER_VERTEX, PLATE_FRAGMENT, PLATE_VERTEX, TILE_FRAGMENT, TILE_VERTEX } from "./shaders.ts";

type Pair = readonly [number, number];
/** Numbers in one small picture: middle x, y, side, angle, link, sheet, how faded, folded corner. */
export const TILE = 8;
/** The same with its two films and its sharp print. */
const WIDE = 11;

/** What the ball is doing. Places and sizes are in page pixels. */
export interface Ball {
  x: number; y: number; r: number;
  angle: number;
  /** 0: the cards make the picture in front. A half: each shows itself. 1: they make the picture behind. */
  flip: number;
  /** How much of a globe it is, 0 to 1. */
  loose: number;
  /** From the ball (0) to the other arrangement (1). */
  slide: number;
  /** The way it turns, and how it has been mirrored by turns before. */
  way: Pair;
  mirror: Pair;
  /** Where the eye is, a small shift. */
  view: Pair;
  lens: readonly [x: number, y: number, radius: number, strength: number];
  /** Cards are drawn as one unbroken picture. */
  plate: boolean;
  /** How much of itself a card keeps while it is part of a picture. */
  trace: number;
  /** Size of a card in line, as a share of its place. */
  fill: number;
  /** The other arrangement: its middle and radius as seen from the ball, in ball radii, and how far it leans. */
  other: readonly [x: number, y: number, r: number, lean: number];
  /** How much of the other arrangement is there yet, from the oldest card on. */
  until: number;
  /** A cover: how much of one it is, whose face it has (0 the machine's, 1 a person's), how far the face slips. Then how far the cards still have to come, 1 to 0. */
  pose: readonly [cover: number, who: number, slip: number, far: number];
  /** For each topic how far its slice is pulled out, x and y in radii of the other arrangement, and how much it is lit. */
  parts: Float32Array;
}
/** Two sheets and the line between them: the second is where `x * edge.x + y * edge.y > edge.z`. */
export interface Paper { one: RGB; two: RGB; edge: readonly [number, number, number] }

/** What one side of the ball shows. */
export type Showing = { link: number; mood: Mood } | { who: 0 | 1; gaze: Pair; shut: number; slip: number };

const share = (c: RGB): [number, number, number] => [c[0] / 255, c[1] / 255, c[2] / 255];
const thick = (nm: number) => (nm - FILM_MAP.thin) / (FILM_MAP.thick - FILM_MAP.thin);
const INK = share(INK_RGB), AMBER = share(AMBER_RGB);

export class Stage {
  readonly gl: GL;
  readonly pictures: Pictures;
  readonly count: number;
  private readonly all: readonly Picture[];
  private readonly programs;
  private readonly films: WebGLTexture;
  private readonly frame: WebGLFramebuffer;
  private readonly cards: { array: WebGLVertexArrayObject; card: WebGLBuffer; a: WebGLBuffer; b: WebGLBuffer };
  private readonly tiles: { array: WebGLVertexArrayObject; box: WebGLBuffer };
  private readonly look: Float32Array;
  private tileData = new Float32Array(WIDE * 64);
  private readonly shown: number[] = [];
  /** Every small picture is as sharp as the screen can show. */
  sharp = true;
  private dense = 1;
  private wide = 1;
  private high = 1;

  /** `topics` are those of the cards in the ball. Pictures after that are only shown large or as small ones on the page. */
  constructor(canvas: HTMLCanvasElement, all: readonly Picture[], says: readonly string[], map: Uint8Array, topics: readonly number[], cell: number, live: number, sharp = 0) {
    const count = topics.length;
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance", desynchronized: false });
    if (!gl || !(gl.getExtension("EXT_color_buffer_float") ?? gl.getExtension("EXT_color_buffer_half_float"))) throw new Error("no WebGL2");
    this.gl = gl;
    this.all = all;
    this.count = count;
    this.pictures = new Pictures(gl, all, says, cell, live, sharp);
    this.programs = {
      paper: new Program(gl, PAPER_VERTEX, PAPER_FRAGMENT), ball: new Program(gl, BALL_VERTEX, BALL_FRAGMENT), plate: new Program(gl, PLATE_VERTEX, PLATE_FRAGMENT),
      tile: new Program(gl, TILE_VERTEX, TILE_FRAGMENT), face: new Program(gl, FACE_VERTEX, FACE_FRAGMENT),
    };
    this.films = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.films);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, FILM_MAP.across, FILM_ROWS, 0, gl.RGB, gl.UNSIGNED_BYTE, map);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.frame = gl.createFramebuffer()!;

    const corner = gl.createBuffer()!, array = gl.createVertexArray()!, tiles = gl.createVertexArray()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, corner);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    for (const v of [array, tiles]) { gl.bindVertexArray(v); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
    const column = (at: number, size: number, stride = 0, from = 0) => { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride, from); gl.vertexAttribDivisor(at, 1); };
    const buffer = (data: Float32Array | number) => {
      const b = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      if (typeof data === "number") gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); else gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      return b;
    };
    gl.bindVertexArray(array);
    this.look = new Float32Array(count * 4);
    const chance = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      this.look.set([thick(all[i]!.films[0]), thick(all[i]!.films[1])], i * 4);
      // steps of the golden ratio and its cousin: neighbours never hang at the same depth, and no part of the globe is left empty
      chance.set([(i * 0.7548776662) % 1, (i * 0.6180339887) % 1], i * 2);
    }
    const card = buffer(this.look); column(1, 4);
    buffer(Float32Array.from(topics)); column(5, 1);
    const a = buffer(count * 16); column(2, 4);
    const b = buffer(count * 16); column(3, 4);
    buffer(chance); column(4, 2);
    this.cards = { array, card, a, b };
    gl.bindVertexArray(tiles);
    const box = buffer(16); column(1, 4, WIDE * 4, 0); column(2, 4, WIDE * 4, 16); column(3, 2, WIDE * 4, 32); column(4, 1, WIDE * 4, 40);
    this.tiles = { array: tiles, box };
    gl.bindVertexArray(null);
  }

  /** Whether this browser makes its tools one after the other, so that asking for more makes everything wait. */
  get inTurn() { return Program.inTurn; }
  /** Whether the shaders the page itself needs are ready. */
  get ready() { return Object.values(this.programs).every((p) => p.done); }

  /** Take every tool in hand once, while nothing moves: the first time makes the page wait. */
  touch() { for (const p of Object.values(this.programs)) p.use(); }

  resize(wide: number, high: number, dense: number) {
    const { gl } = this, c = gl.canvas as HTMLCanvasElement;
    this.wide = wide; this.high = high; this.dense = dense;
    c.width = Math.round(wide * dense);
    c.height = Math.round(high * dense);
  }

  /** Give the cards their places in the ball, or in the other arrangement. */
  arrange(which: "a" | "b", slots: Float32Array) {
    const { gl } = this;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.cards[which]);
    gl.bufferData(gl.ARRAY_BUFFER, slots, gl.DYNAMIC_DRAW);
  }

  /** Let cards fade into the page: 0 stays, 1 is gone. */
  fade(of: (i: number) => number) { this.note(2, of); }
  /** When each card came, as a share of all: 0 is the oldest. */
  date(of: (i: number) => number) { this.note(3, of); }
  private note(at: 2 | 3, of: (i: number) => number) {
    const { gl, look } = this;
    for (let i = 0; i < this.count; i++) look[i * 4 + at] = of(i);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.cards.card);
    gl.bufferData(gl.ARRAY_BUFFER, look, gl.DYNAMIC_DRAW);
  }

  /** Whether a large picture can be drawn without making the page wait. Faces come after `links` and the topics' pictures. */
  canShow(link: number, links: number) { return link >= links + 19 ? this.programs.face.done : this.pictures.canShow(link); }

  /** Draw one of the two large pictures. */
  show(side: 0 | 1, what: Showing) {
    if ("link" in what) return this.pictures.show(side, what.link, what.mood);
    const { gl, pictures } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame);
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, pictures.live, 0, side);
    gl.viewport(0, 0, pictures.liveSize, pictures.liveSize);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    this.programs.face.use().set("who", what.who).set("px", 2 / pictures.liveSize).set("shut", what.shut).set("slip", what.slip).set("gaze", ...what.gaze);
    gl.bindVertexArray(null);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  private bind(p: Program) {
    const { gl, pictures } = this;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, pictures.small);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D_ARRAY, pictures.live);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.films);
    return p.use().unit("prints", 0).unit("live", 1).unit("films", 2).set("cell", pictures.cell).set("page", this.wide, this.high).set("ink", ...INK).set("amber", ...AMBER);
  }

  /** One frame of the page. `front` and `behind` say which of the two large pictures is where, and whose films it wears (-1 for a face). */
  draw(paper: Paper, ball: Ball | undefined, front: { side: 0 | 1; link: number }, behind: { side: 0 | 1; link: number }, tiles: Float32Array, count: number) {
    const { gl, programs, dense, shown } = this, one = share(paper.one), two = share(paper.two);
    shown.length = 0;
    for (let i = 0; i < count; i++) shown.push(tiles[i * TILE + 4]!);
    this.sharp = this.pictures.sharpen(shown);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(null);
    programs.paper.use().set("one", ...one).set("two", ...two).set("edge", ...paper.edge).set("dense", dense).set("tall", gl.canvas.height);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    if (ball) {
      const films = (link: number): Pair => { const p = this.all[link]; return p ? [thick(p.films[0]), thick(p.films[1])] : [thick(118), thick(430)]; };
      const wear = [...films(front.link), ...films(behind.link)];
      if (ball.plate) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        this.bind(programs.plate).set("ball", ball.x, ball.y, ball.r).set("filmsAB", ...wear).set("layers", front.side, behind.side).set("view", ...ball.view).set("dense", dense);
        gl.bindVertexArray(null);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.disable(gl.BLEND);
      } else {
        gl.enable(gl.DEPTH_TEST);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        this.bind(programs.ball).set("way", ...ball.way).set("view", ...ball.view).set("mirror", ...ball.mirror).set("ball", ball.x, ball.y, ball.r)
          .set("turn", ball.angle, ball.flip, ball.slide, ball.loose).set("lens", ...ball.lens).set("filmsAB", ...wear).set("layers", front.side, behind.side)
          .set("trace", ball.trace).set("fill", ball.fill).set("other", ...ball.other).set("until", ball.until).set("pose", ...ball.pose).list("parts", ball.parts).set("one", ...one).set("two", ...two).set("edge", ...paper.edge).set("dense", dense).set("tall", gl.canvas.height);
        gl.bindVertexArray(this.cards.array);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.count);
        gl.disable(gl.DEPTH_TEST);
      }
    }
    if (count) {
      if (this.tileData.length < count * WIDE) this.tileData = new Float32Array(count * WIDE * 2);
      const d = this.tileData;
      for (let i = 0; i < count; i++) {
        const p = this.all[shown[i]!]!;
        for (let k = 0; k < TILE; k++) d[i * WIDE + k] = tiles[i * TILE + k]!;
        d.set([thick(p.films[0]), thick(p.films[1]), this.pictures.layerOf(shown[i]!)], i * WIDE + TILE);
      }
      this.bind(programs.tile).unit("sharp", 3).set("edge", ...paper.edge).set("away", ...one);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.pictures.sharp ?? this.pictures.small);
      gl.bindVertexArray(this.tiles.array);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.tiles.box);
      gl.bufferData(gl.ARRAY_BUFFER, d.subarray(0, count * WIDE), gl.DYNAMIC_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    }
    gl.bindVertexArray(null);
  }
}
