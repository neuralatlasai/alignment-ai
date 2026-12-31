/**
 * Every symbol as a map of distances to its outline, so that a shader can print it at any size and in any craft.
 * The symbols are drawn once as flat shapes, then the graphics card measures them (jump flooding).
 */
import { Pen, type Tones } from "../picture/pen.ts";
import { canvasTexture, type GL, Program, textureArray } from "./gl.ts";

/** Half the side of a cell, in the units symbols are drawn in. */
export const REACH = 8.4;
/** Red is the shape, red with green is a detail on it. */
const PLATES: Tones = ["#000", "#ff0", "#f00", "#f00", "#000", "#000"];

const FULL = `void main() { gl_Position = vec4(vec2(gl_VertexID % 2, gl_VertexID / 2) * 4. - 1., 0, 1); }`;
const SEED = `
uniform sampler2D cover;
out vec4 found;
float at(ivec2 p, int k) { return texelFetch(cover, clamp(p, ivec2(0), textureSize(cover, 0) - 1), 0)[k]; }
vec2 edge(ivec2 p, int k) {
  float c = at(p, k), r = at(p + ivec2(1, 0), k), l = at(p - ivec2(1, 0), k), d = at(p + ivec2(0, 1), k), u = at(p - ivec2(0, 1), k);
  // where two parts of a symbol meet, a soft seam is left that is no edge: all around it is the same side
  bvec4 same = equal(greaterThanEqual(vec4(r, l, d, u), vec4(.5)), bvec4(c >= .5));
  if (all(same)) return vec2(2000);
  vec2 g = vec2(r - l, d - u);
  if (c > .01 && c < .99) return length(g) > .001 ? normalize(g) * (.5 - c) : vec2(0);
  if (abs(r - c) > .98) return vec2(.5, 0);
  if (abs(l - c) > .98) return vec2(-.5, 0);
  if (abs(d - c) > .98) return vec2(0, .5);
  if (abs(u - c) > .98) return vec2(0, -.5);
  return vec2(2000);
}
void main() { ivec2 p = ivec2(gl_FragCoord.xy); found = vec4(edge(p, 0), edge(p, 1)); }`;
const JUMP = `
uniform sampler2D from;
uniform int far, cell;
out vec4 found;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  found = texelFetch(from, p, 0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    ivec2 o = ivec2(i, j) * far, q = p + o;
    if (q.x < 0 || q.y < 0 || q / cell != p / cell) continue;
    vec4 c = texelFetch(from, q, 0) + vec4(o, o);
    if (dot(c.xy, c.xy) < dot(found.xy, found.xy)) found.xy = c.xy;
    if (dot(c.zw, c.zw) < dot(found.zw, found.zw)) found.zw = c.zw;
  }
}`;
const DONE = `
uniform sampler2D from, cover;
uniform int cell;
out vec4 far;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 f = texelFetch(from, p, 0);
  far = vec4(min(vec2(length(f.xy), length(f.zw)) * 2. / float(cell), 4.) * (1. - 2. * step(.5, texelFetch(cover, p, 0).rg)), 0, 1);
}`;

/** The tools that measure, shared by every set of shapes of the same size. */
export class Shapes {
  readonly map: WebGLTexture;
  readonly grid: number;
  readonly cell: number;
  private readonly gl: GL;
  private readonly page: number;
  private readonly paper: CanvasRenderingContext2D;
  private readonly cover: WebGLTexture;
  private readonly sheets;
  private readonly out: WebGLFramebuffer;
  private readonly programs: readonly [Program, Program, Program];

  constructor(gl: GL, cell: number, grid: number, pages: number, programs?: readonly [Program, Program, Program]) {
    this.gl = gl;
    this.cell = cell;
    this.grid = grid;
    this.page = cell * grid;
    this.programs = programs ?? [new Program(gl, FULL, SEED), new Program(gl, FULL, JUMP), new Program(gl, FULL, DONE)];
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = this.page;
    this.paper = canvas.getContext("2d", { willReadFrequently: true })!;
    this.cover = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.cover);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, this.page, this.page);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    this.sheets = [canvasTexture(gl, gl.RGBA16F, this.page), canvasTexture(gl, gl.RGBA16F, this.page)] as const;
    this.map = textureArray(gl, gl.RG16F, this.page, pages, false);
    this.out = gl.createFramebuffer()!;
  }

  /** Another set at another size, made with the same tools. */
  sibling(cell: number, grid: number, pages: number) { return new Shapes(this.gl, cell, grid, pages, this.programs); }

  /** Draw a page of symbols and measure it. */
  bake(page: number, draws: readonly ((p: Pen) => unknown)[]) {
    const { gl, paper: c, page: size, cell, grid } = this, k = cell / (2 * REACH);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = "#000";
    c.fillRect(0, 0, size, size);
    draws.forEach((draw, i) => {
      c.save();
      c.setTransform(k, 0, 0, k, (i % grid + 0.5) * cell, (Math.floor(i / grid) + 0.5) * cell);
      c.beginPath();
      c.rect(-REACH, -REACH, 2 * REACH, 2 * REACH);
      c.clip();
      draw(new Pen(c, PLATES));
      c.restore();
    });
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.cover);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, c.canvas);
    gl.bindVertexArray(null);
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.viewport(0, 0, size, size);
    gl.activeTexture(gl.TEXTURE0);
    const [seed, jump, done] = this.programs;
    const draw = (frame: WebGLFramebuffer) => { gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    seed.use().unit("cover", 1);
    let now = 0;
    draw(this.sheets[now]!.frame);
    jump.use().unit("from", 0).unit("cell", cell);
    // one extra step of 1 at the end cleans up what the big jumps missed
    const jumps = [1];
    for (let far = 1; far < cell; far *= 2) jumps.unshift(far);
    for (const far of jumps) {
      gl.bindTexture(gl.TEXTURE_2D, this.sheets[now]!.texture);
      now = 1 - now;
      jump.unit("far", far);
      draw(this.sheets[now]!.frame);
    }
    gl.bindTexture(gl.TEXTURE_2D, this.sheets[now]!.texture);
    done.use().unit("from", 0).unit("cover", 1).unit("cell", cell);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.out);
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.map, 0, page);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
}
