/** The press: prints a picture from its recipe, at any size, in the craft its headline asks for. */
import { COMMON, CRAFTS, CRAFT_NAMES, FINISH } from "./crafts.ts";
import { type GL, Program } from "./gl.ts";
import type { Shapes } from "./shapes.ts";

/** Numbers in one recipe: where it goes, who is in it, slot, pose, tones, seeds. */
export const RECIPE = 24;

const VERTEX = `
layout(location = 0) in vec4 place;
layout(location = 1) in vec4 whoIn;
layout(location = 2) in vec4 slotIn;
layout(location = 3) in vec4 poseIn;
layout(location = 4) in vec4 toneIn;
layout(location = 5) in vec4 seedIn;
out vec2 at;
flat out vec4 who, slot, pose, seed;
flat out ivec4 tone;
void main() {
  vec2 corner = vec2(gl_VertexID % 2, gl_VertexID / 2);
  at = corner * 2. - 1.;
  who = whoIn; slot = slotIn; pose = poseIn; seed = seedIn; tone = ivec4(toneIn + .5);
  gl_Position = vec4((place.xy + corner * place.zw) * 2. - 1., 0, 1);
}`;

export class Press {
  private readonly gl: GL;
  private readonly programs: (Program | undefined)[] = [];
  private readonly checked = new Set<number>();
  private readonly buffer: WebGLBuffer;
  private readonly array: WebGLVertexArrayObject;

  constructor(gl: GL) {
    this.gl = gl;
    this.buffer = gl.createBuffer()!;
    this.array = gl.createVertexArray()!;
    gl.bindVertexArray(this.array);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    for (let i = 0; i < 6; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
  }

  /** Start making a craft's tools. They are ready some moments later. */
  prepare(craft: number) {
    this.programs[craft] ??= new Program(this.gl, VERTEX, COMMON + CRAFTS[CRAFT_NAMES[craft]!] + FINISH);
    return this.programs[craft]!;
  }

  /** Whether a craft can be asked for without holding up the ones before it. */
  get free() { return !Program.inTurn || this.programs.every((p) => !p || p.done); }
  isBegun(craft: number) { return !!this.programs[craft]; }
  isReady(craft: number) { return this.prepare(craft).done; }
  /** The same without asking the driver: a craft may be ready and not be known to be. */
  isKnown(craft: number) { return this.prepare(craft).ready; }

  /** Put recipes on the card. */
  load(recipes: Float32Array) {
    const { gl } = this;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, recipes, gl.DYNAMIC_DRAW);
  }

  /** Print `count` of the loaded recipes that share a craft, into whatever is being drawn to. `size` is the side of one in pixels. */
  print(craft: number, first: number, count: number, shapes: Shapes, size: number, set?: (p: Program) => unknown) {
    const { gl } = this, p = this.prepare(craft);
    if (!this.checked.has(craft)) { p.check(); this.checked.add(craft); }
    p.use().unit("shapes", 0).unit("words", 1)
      .set("grid", shapes.grid).set("rim", 1 - 3 / shapes.cell).set("px", 2 / size)
      .set("ready", 1).set("beat", 0).set("wordy", 0).set("touch", 0, 0, 0).set("dyed", 0);
    set?.(p);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, shapes.map);
    gl.bindVertexArray(this.array);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    for (let i = 0; i < 6; i++) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, RECIPE * 4, (first * RECIPE + i * 4) * 4);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    gl.bindVertexArray(null);
  }
}
