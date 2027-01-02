import { DOT_FS, DOT_VS, FIGURE_FS, FIGURE_VS, FULL_VS, MAX_FIGURES, MAX_LIGHTS, STAGE_FS, TRAIL_FS, TRAIL_VS } from './shaders';

export type Rgb = [number, number, number];

export interface RoomArt {
  /** The room in even light. */
  paint: ImageBitmap;
  /** Where each spot looks (red, green) and how far it comes out of the back wall (blue). */
  way: ImageBitmap;
  floor: number;
}

export interface LightSpot {
  x: number;
  y: number;
  z: number;
  reach: number;
  color: Rgb;
  power: number;
  /** Radius of the glow in the air around it. */
  halo?: number;
}

/** One frame of one body, already dressed. */
export interface Drawn {
  sheet: SheetOnCard;
  /** Where the frame is on its sheet. */
  from: [x: number, y: number, w: number, h: number];
  /** Where its corner goes in the room. */
  x: number;
  y: number;
  flip: boolean;
  gain: number;
  /** Black from head to toe: only a lighter wall lets it be seen. */
  black?: boolean;
  /** 0 to 1: how white it flashes. */
  flash: number;
  /** A color laid over the body, and how much of it. */
  glaze?: { color: Rgb; much: number };
  shadow?: { x: number; y: number; w: number; h: number; much: number };
}

export interface Picture {
  /** What part of the room is at the top left of the stage. */
  corner: [number, number];
  air: Rgb;
  dim: number;
  lights: LightSpot[];
  figures: Drawn[];
  /** x, y, size, kind, r, g, b, a for each dot. */
  dots: number[];
  /** The same, for what burns on the wall: nobody is ever behind it. */
  behind: number[];
  /** Triangles: x, y, freshness, r, g, b for each corner. */
  trails: number[];
}

export interface SheetOnCard {
  color: WebGLTexture;
  way: WebGLTexture;
}

type Source = ImageBitmap | HTMLCanvasElement | OffscreenCanvas | ImageData;

/** Draws the fight at one screen dot per art pixel; the page enlarges it by a whole number. */
export class Painter {
  private gl: WebGL2RenderingContext;
  private programs: Record<'figure' | 'stage' | 'dot' | 'trail', { it: WebGLProgram; at: (name: string) => WebGLUniformLocation | null }>;
  private empty: WebGLVertexArrayObject;
  private dots: { vao: WebGLVertexArrayObject; buffer: WebGLBuffer };
  private trails: { vao: WebGLVertexArrayObject; buffer: WebGLBuffer };
  private body: { fbo: WebGLFramebuffer; color: WebGLTexture; way: WebGLTexture } | null = null;
  private room: { paint: WebGLTexture; way: WebGLTexture; size: [number, number]; floor: number } | null = null;
  private size: [number, number] = [0, 0];

  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    if (!gl) throw new Error('no WebGL2');
    this.gl = gl;
    this.programs = {
      figure: this.program(FIGURE_VS, FIGURE_FS),
      stage: this.program(FULL_VS, STAGE_FS),
      dot: this.program(DOT_VS, DOT_FS),
      trail: this.program(TRAIL_VS, TRAIL_FS),
    };
    this.empty = gl.createVertexArray()!;
    this.dots = this.stream([4, 4]);
    this.trails = this.stream([3, 3]);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  }

  private program(vs: string, fs: string) {
    const gl = this.gl;
    const it = gl.createProgram()!;
    for (const [kind, text] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(kind)!;
      gl.shaderSource(s, text);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      gl.attachShader(it, s);
    }
    gl.linkProgram(it);
    if (!gl.getProgramParameter(it, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(it) ?? 'program');
    const known = new Map<string, WebGLUniformLocation | null>();
    const at = (name: string) => {
      if (!known.has(name)) known.set(name, gl.getUniformLocation(it, name));
      return known.get(name)!;
    };
    return { it, at };
  }

  private stream(sizes: number[]) {
    const gl = this.gl;
    const vao = gl.createVertexArray()!;
    const buffer = gl.createBuffer()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const stride = sizes.reduce((a, b) => a + b, 0) * 4;
    let from = 0;
    sizes.forEach((n, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, from);
      from += n * 4;
    });
    gl.bindVertexArray(null);
    return { vao, buffer };
  }

  texture(source: Source | null, width = 1, height = 1): WebGLTexture {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    if (source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    return t;
  }

  sheet(color: Source, way: Source): SheetOnCard {
    return { color: this.texture(color), way: this.texture(way) };
  }

  forget(sheet: SheetOnCard) {
    this.gl.deleteTexture(sheet.color);
    this.gl.deleteTexture(sheet.way);
  }

  setRoom(art: RoomArt) {
    if (this.room) for (const t of [this.room.paint, this.room.way]) this.gl.deleteTexture(t);
    this.room = { paint: this.texture(art.paint), way: this.texture(art.way), size: [art.paint.width, art.paint.height], floor: art.floor };
  }

  resize(width: number, height: number) {
    if (this.size[0] === width && this.size[1] === height) return;
    const gl = this.gl;
    this.size = [width, height];
    this.canvas.width = width;
    this.canvas.height = height;
    if (this.body) {
      gl.deleteFramebuffer(this.body.fbo);
      gl.deleteTexture(this.body.color);
      gl.deleteTexture(this.body.way);
    }
    const color = this.texture(null, width, height);
    const way = this.texture(null, width, height);
    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, color, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, way, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    this.body = { fbo, color, way };
  }

  private bind(slot: number, texture: WebGLTexture, where: WebGLUniformLocation | null) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0 + slot);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(where, slot);
  }

  draw(picture: Picture) {
    const { gl, body, room } = this;
    if (!body || !room || gl.isContextLost()) return;
    const [w, h] = this.size;
    const { corner } = picture;
    // The fallen come first and whoever strikes last, so it is the oldest dead that are left out.
    const figures = picture.figures.slice(-MAX_FIGURES);
    const lights = picture.lights.slice(0, MAX_LIGHTS);
    gl.viewport(0, 0, w, h);
    gl.disable(gl.BLEND);

    gl.bindFramebuffer(gl.FRAMEBUFFER, body.fbo);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindVertexArray(this.empty);
    const fig = this.programs.figure;
    gl.useProgram(fig.it);
    gl.uniform2f(fig.at('uStage'), w, h);
    figures.forEach((f, i) => {
      this.bind(0, f.sheet.color, fig.at('uColor'));
      this.bind(1, f.sheet.way, fig.at('uWay'));
      gl.uniform4f(fig.at('uTo'), Math.round(f.x) - corner[0], Math.round(f.y) - corner[1], f.from[2], f.from[3]);
      gl.uniform4f(fig.at('uFrom'), ...f.from);
      gl.uniform1f(fig.at('uFlip'), f.flip ? 1 : 0);
      gl.uniform1f(fig.at('uWho'), i);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const st = this.programs.stage;
    gl.useProgram(st.it);
    gl.uniform2f(st.at('uStage'), w, h);
    gl.uniform2i(st.at('uCorner'), corner[0], corner[1]);
    gl.uniform2i(st.at('uRoom'), ...room.size);
    gl.uniform1f(st.at('uFloor'), room.floor);
    this.bind(0, room.paint, st.at('uPaint'));
    this.bind(1, room.way, st.at('uSide'));
    this.bind(3, body.color, st.at('uBody'));
    this.bind(4, body.way, st.at('uBodyWay'));
    gl.uniform3f(st.at('uAir'), ...picture.air);
    gl.uniform1f(st.at('uDim'), picture.dim);
    gl.uniform1i(st.at('uLights'), lights.length);
    if (lights.length) {
      gl.uniform4fv(st.at('uLightAt'), lights.flatMap((l) => [l.x, l.y, l.z, l.reach]));
      gl.uniform4fv(st.at('uLightHue'), lights.flatMap((l) => [...l.color, l.power]));
      gl.uniform1fv(st.at('uHalo'), lights.map((l) => l.halo ?? 0));
    }
    gl.uniform1i(st.at('uFigures'), figures.length);
    if (figures.length) {
      gl.uniform4fv(st.at('uShadow'), figures.flatMap((f) => (f.shadow ? [f.shadow.x, f.shadow.y, f.shadow.w, f.shadow.h] : [0, 0, 0, 0])));
      gl.uniform4fv(st.at('uMood'), figures.flatMap((f) => [f.gain, f.flash, f.glaze?.much ?? 0, f.black ? 1 : 0]));
      gl.uniform4fv(st.at('uGlaze'), figures.flatMap((f) => [...(f.glaze?.color ?? [0, 0, 0]), f.shadow?.much ?? 0]));
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    const { dot, trail } = this.programs;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(dot.it);
    this.bind(3, body.color, dot.at('uBody'));
    gl.uniform1f(dot.at('uBehind'), 1);
    this.pour(dot, this.dots, picture.behind, 8, gl.POINTS, corner);
    this.pour(trail, this.trails, picture.trails, 6, gl.TRIANGLES, corner);
    gl.useProgram(dot.it);
    gl.uniform1f(dot.at('uBehind'), 0);
    this.pour(dot, this.dots, picture.dots, 8, gl.POINTS, corner);
  }

  private pour(program: Painter['programs']['dot'], stream: Painter['dots'], data: number[], width: number, mode: number, corner: [number, number]) {
    if (!data.length) return;
    const gl = this.gl;
    gl.useProgram(program.it);
    gl.uniform2f(program.at('uStage'), ...this.size);
    gl.uniform2f(program.at('uCorner'), ...corner);
    gl.bindVertexArray(stream.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, stream.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
    gl.drawArrays(mode, 0, data.length / width);
  }

  dispose() {
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}
