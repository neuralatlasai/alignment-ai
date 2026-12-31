/** The few WebGL2 helpers this page needs. */
export type GL = WebGL2RenderingContext;

export class Program {
  /** Some browsers make programs one after the other, with everything else waiting in the same line. There it is best to ask for one at a time. */
  static inTurn = false;
  readonly id: WebGLProgram;
  /** Stands behind the program in that line, and tells when it is its turn. */
  private mark: WebGLSync | null = null;
  private checks = 0;
  private readonly at = new Map<string, WebGLUniformLocation | null>();
  private readonly gl: GL;

  constructor(gl: GL, vertex: string, fragment: string) {
    this.gl = gl;
    this.id = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, "#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2DArray;\n" + source);
      gl.compileShader(shader);
      gl.attachShader(this.id, shader);
    }
    gl.linkProgram(this.id);
    if (gl.getExtension("KHR_parallel_shader_compile")) return;
    Program.inTurn = true;
    this.mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
  }

  /** Known to be done. Costs nothing to ask. */
  ready = false;
  /** Whether the driver is done with it. Using it earlier works, but makes the page wait. Asking makes the page wait too, for all that the graphics chip has still to do, so nobody asks again once the answer was yes. */
  get done(): boolean {
    if (this.ready) return true;
    const { gl } = this, parallel = gl.getExtension("KHR_parallel_shader_compile"), asked = performance.now();
    if (parallel) {
      this.ready = !!gl.getProgramParameter(this.id, parallel.COMPLETION_STATUS_KHR);
    } else if (!this.mark) {
      this.ready = true;
    } else {
      const s = gl.clientWaitSync(this.mark, this.checks++ % 16 === 0 ? gl.SYNC_FLUSH_COMMANDS_BIT : 0, 0);
      if (s === gl.ALREADY_SIGNALED || s === gl.CONDITION_SATISFIED || s === gl.WAIT_FAILED) {
        gl.deleteSync(this.mark);
        this.mark = null;
        this.ready = true;
      }
    }
    // an answer that takes this long came from the end of the line, whatever the browser says about itself
    if (performance.now() - asked > 120) Program.inTurn = true;
    return this.ready;
  }

  /** Throw what the driver has to say, if it has something to say. */
  check(): this {
    const { gl, id } = this;
    if (gl.getProgramParameter(id, gl.LINK_STATUS) || gl.isContextLost()) return this;
    const logs = (gl.getAttachedShaders(id) ?? []).map((s) => gl.getShaderInfoLog(s) ?? "");
    throw new Error([gl.getProgramInfoLog(id) ?? "", ...logs].join("\n"));
  }

  use(): this {
    this.gl.useProgram(this.id);
    return this;
  }

  private where(name: string) {
    if (!this.at.has(name)) this.at.set(name, this.gl.getUniformLocation(this.id, name));
    return this.at.get(name)!;
  }

  set(name: string, ...v: number[]): this {
    const { gl } = this, u = this.where(name);
    if (v.length === 1) gl.uniform1f(u, v[0]!);
    else if (v.length === 2) gl.uniform2f(u, v[0]!, v[1]!);
    else if (v.length === 3) gl.uniform3f(u, v[0]!, v[1]!, v[2]!);
    else gl.uniform4f(u, v[0]!, v[1]!, v[2]!, v[3]!);
    return this;
  }

  /** A list of vec3. */
  list(name: string, v: Float32Array): this {
    this.gl.uniform3fv(this.where(name), v);
    return this;
  }

  unit(name: string, n: number): this {
    this.gl.uniform1i(this.where(name), n);
    return this;
  }
}

/** A texture that can be drawn into. */
export function canvasTexture(gl: GL, format: number, size: number): { texture: WebGLTexture; frame: WebGLFramebuffer } {
  const texture = gl.createTexture()!, frame = gl.createFramebuffer()!;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, format, size, size);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  return { texture, frame };
}

export function textureArray(gl: GL, format: number, size: number, layers: number, mips: boolean): WebGLTexture {
  const t = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, mips ? Math.floor(Math.log2(size)) + 1 : 1, format, size, size, layers);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
