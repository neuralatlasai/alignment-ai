/**
 * Twenty-nine ways to make a picture, each borrowed from a trade where lining things up is the whole job.
 * The headline's noun decides what is drawn. Its verb decides which of these it is made with.
 *
 * Every craft answers one question: which of four tones is at point p? p runs from -1 to 1, y down.
 * `ready` goes from 0, out of line, to 1, in line. `beat` is slow time. `touch` is the hand: x, y, strength.
 */
export const COMMON = `
#define PI 3.14159265
in vec2 at;
flat in vec4 who, slot, pose, seed;
flat in ivec4 tone;
uniform sampler2DArray shapes;
uniform sampler2D words;
uniform float grid, rim, px, ready, beat, wordy;
uniform vec3 touch;
out vec4 color;

const vec4 BACK = vec4(1, 0, 0, 0), FRONT = vec4(0, 1, 0, 0), DETAIL = vec4(0, 0, 1, 0), EXTRA = vec4(0, 0, 0, 1);

mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y);
}
/** Inside an outline, with a clean edge. */
float on(float d) { return clamp(.5 - d / px, 0., 1.); }
/** Stripes, one to each whole number, centred on it. \`fill\` is the painted share, \`w\` is one pixel in stripes. */
float stripes(float x, float fill, float w) {
  float s = clamp(.5 - (abs(fract(x + .5) - .5) - fill * .5) / max(w, 1e-4), 0., 1.);
  return mix(s, fill, smoothstep(.4, .9, w));
}

/** Distance to a shape's outline and to the outline of its details. Negative is inside. */
vec2 look(float which, vec2 p) {
  vec2 q = clamp(p, -rim, rim);
  float each = grid * grid, k = mod(which, each);
  vec2 cell = vec2(mod(k, grid), floor(k / grid));
  return textureLod(shapes, vec3((cell + q * .5 + .5) / grid, floor(which / each)), 0.).rg + length(p - q);
}

/** The picture's symbol: distance to the holder, to what it holds, and to the details of that. */
vec3 figure(vec2 p) {
  p = rot(-pose.w) * (p - pose.xy) / pose.z;
  vec3 f;
  if (who.z < .5) {
    f = vec3(look(who.x, p).x, look(who.y, (p - slot.xy) / slot.z) * slot.z);
  } else if (who.z < 1.5) {
    f = vec3(look(who.x, p), 9.);
  } else if (who.z < 2.5) {
    vec2 a = look(who.x, (p + slot.xy) / slot.z) * slot.z;
    f = vec3(max(a.x, -a.y - .012), look(who.y, (p - slot.xy) / slot.z) * slot.z);
  } else {
    float n = mod(who.w, 64.), lit = floor(who.w / 64.), across = ceil(sqrt(n)), down = ceil(n / across), side = max(across, down);
    vec2 q = p * .5 * side + vec2(across, down) * .5;
    float row = clamp(floor(q.y), 0., down - 1.), here = row == down - 1. ? n - row * across : across;
    q.x -= (across - here) * .5;
    float column = clamp(floor(q.x), 0., here - 1.);
    vec2 a = look(who.x, (q - vec2(column, row) - .5) * 2.2) / side * .91;
    f = row * across + column < lit ? vec3(a.x, a.x + .03, a.y) : vec3(abs(a.x + .014) - .014, 9., 9.);
  }
  return f * pose.z;
}
/** The space kept clear around a symbol. A gap that would leave only a hair of ground between two edges is cleared as a whole. */
float clear(vec2 p, float d, float w) {
  vec2 up = vec2(dFdx(d), dFdy(d)) * sign(vec2(dFdx(p.x), dFdy(p.y)));
  return on(min(d - w, figure(p + normalize(up + 1e-9) * .02).x - w - .015));
}
/** Where the symbol's heart is. */
vec2 heart() { return pose.xy + (who.z < .5 ? rot(pose.w) * slot.xy * pose.z : vec2(0)); }

/** The ground is not always one colour. */
float drop(vec2 p) {
  float k = slot.w;
  vec2 c = (seed.xw - .5) * .7;
  if (k < .5) return 0.;
  if (k < 1.5) return on(length(p - c) - .64);
  if (k < 2.5) return on(dot(p, vec2(cos(seed.x * 6.28), sin(seed.x * 6.28))) - .1);
  if (k < 3.5) return on(.32 - p.y);
  if (k < 4.5) return on(abs(length(p - c) - .66) - .13);
  if (k < 5.5) return on(abs(dot(p, vec2(.7071, seed.x < .5 ? .7071 : -.7071))) - .34);
  if (k < 6.5) { vec2 q = abs(rot(seed.w * 1.5) * p); return on(max(q.x, q.y) - .6); }
  vec2 e = vec2(seed.x < .5 ? -1. : 1., seed.w < .5 ? -1. : 1.);
  return on(length(p - e) - 1.24);
}
vec4 ground(vec2 p) { return mix(BACK, EXTRA, drop(p)); }

/** The symbol in flat colour. What is held changes colour where it crosses the edge of the holder. */
vec4 plain(vec3 f, vec4 g) {
  float a = on(f.x);
  vec4 t = mix(g, FRONT, a);
  t = mix(t, mix(FRONT, DETAIL, a), on(f.y));
  return mix(t, mix(g, FRONT, a), on(f.z));
}
/** The same for something cut into pieces that each have one tone. */
vec4 pick(vec3 f, vec4 g) {
  if (f.y < 0.) return f.z < 0. ? (f.x < 0. ? FRONT : g) : f.x < 0. ? DETAIL : FRONT;
  return f.x < 0. ? FRONT : g;
}
`;

export const FINISH = `
uniform mat4 dyes;
uniform float dyed;
void main() {
  vec4 w = craft(at);
  ivec4 n = ivec4(0, 1, 2, 3);
  vec4 t = w.x * vec4(equal(n, tone.xxxx)) + w.y * vec4(equal(n, tone.yyyy)) + w.z * vec4(equal(n, tone.zzzz)) + w.w * vec4(equal(n, tone.wwww));
  // plates for the big canvas, real colours for a picture that stands alone
  color = dyed > .5 ? vec4((dyes * t).rgb, 1) : vec4(t.yzw, 1);
}`;

export const CRAFTS = {
  /** Map making: lines of equal height. Under the hand the ground rises. */
  contour: `
vec4 craft(vec2 p) {
  vec3 f = figure(p);
  vec2 t = p - touch.xy;
  float d = f.x + (noise(p * 2.4 + seed.xy * 40.) - .5) * .6 * smoothstep(0., .5, f.x) * mix(3., 1., ready) - touch.z * .3 * exp(-dot(t, t) * 8.);
  float n = min(mix(9., 15., seed.z), .3 / px), x = d * n - beat * .12, k = floor(x + .5);
  vec4 g = mix(BACK, EXTRA, step(1.5, mod(floor(x / 3.) , 3.)));
  g = mix(g, FRONT, stripes(x, mod(k, 3.) < .5 ? .3 : .13, n * px * 1.2));
  return plain(vec3(f.x, f.yz), mix(g, BACK, on(f.x - .028)));
}`,

  /** Cloth: woven, or knitted stitch by stitch. The hand pulls the threads. */
  weave: `
vec4 craft(vec2 p) {
  vec2 t = p - touch.xy;
  p -= t * touch.z * .55 * exp(-dot(t, t) * 9.);
  float n = floor(min(mix(22., 34., seed.x), .3 / px)), k = n * .5;
  vec2 q = p * k;
  q.x += (1. - ready) * (h1(vec2(floor(q.y), 3.)) - .5) * 6.;
  vec2 id = floor(q), u = fract(q) - .5;
  vec3 f = figure((id + .5) / k);
  bool band = mod(id.y + floor(seed.w * 9.), 9.) < 1. || (mod(id.y + floor(seed.w * 9.) + 2., 9.) < 1. && mod(id.x, 2.) < 1.);
  vec4 yarn = pick(f, band ? EXTRA : BACK);
  if (seed.y < .5) {
    vec2 v = rot(u.x < 0. ? .5 : -.5) * vec2(abs(u.x) - .25, u.y) * (u.x < 0. ? vec2(-1, 1) : vec2(1, 1));
    float d = length(v / vec2(.215, .56)) - 1.;
    return mix(yarn.y > .5 ? EXTRA : FRONT, yarn, on(d * .2 / k));
  }
  bool warp = mod(id.x + id.y, 2.) < 1.;
  vec2 w = abs(warp ? u : u.yx);
  float top = on((w.x - .36) / k), under = on((w.y - .36) / k);
  vec4 other = warp ? EXTRA : BACK;
  return mix(mix(FRONT, f.x < 0. ? FRONT : other, under), yarn, top);
}`,

  /** Arcade: big pixels, and rows that glitch. */
  pixel: `
float bayer2(vec2 a) { a = floor(a); return fract(a.x * .5 + a.y * a.y * .75); }
vec4 craft(vec2 p) {
  float n = floor(min(mix(19., 32., seed.x), .5 / px));
  vec2 q = (p * .5 + .5) * n;
  float row = floor(q.y);
  q.x += floor((1. - ready) * (h1(vec2(row, floor(beat * 3.))) - .5) * n + .5) + step(.975, h1(vec2(row, floor(beat * 5.)))) * 2.;
  vec2 id = floor(q), u = abs(fract(q) - .5), c = (id + .5) / n * 2. - 1.;
  vec3 f = figure(c);
  float b = bayer2(id * .5) * .25 + bayer2(id), glow = 1. - f.x * mix(1.4, 2.4, seed.y);
  vec4 g = glow * .9 > b + .06 ? EXTRA : BACK;
  vec4 t = pick(f, g);
  vec2 h = c - touch.xy;
  if (touch.z * .3 > length(h) + b * .16) t = t.yxwz;
  float s = seed.z < .3 ? length(u) - .46 : max(u.x, u.y) - .455;
  return mix(seed.z < .3 ? BACK : t.x > .5 ? BACK : g, t, on(s * 2. / n));
}`,

  /** Two eyes, two views: they agree only from the right distance. */
  stereo: `
vec4 craft(vec2 p) {
  vec2 o = rot((seed.y - .5) * 1.4) * vec2(mix(.36, .045 + .05 * seed.x, ready) + touch.z * .14 * abs(touch.x), 0);
  vec3 l = figure(p + o), r = figure(p - o), m = figure(p);
  float n = min(mix(8., 13., seed.z), .3 / px);
  float a = max(on(l.x), stripes(l.x * n - .5 - beat * .2, .36 * smoothstep(1., .0, l.x), n * px));
  float b = max(on(r.x), stripes(r.x * n - .5 - beat * .2, .36 * smoothstep(1., .0, r.x), n * px));
  vec4 t = mix(BACK, DETAIL, a);
  t = mix(t, EXTRA, b * (1. - a));
  t = mix(t, FRONT, a * b);
  return mix(mix(t, BACK, on(m.y)), FRONT, on(m.z) * on(m.y));
}`,

  /** Micro-lettering: the picture is written, not drawn. */
  script: `
vec4 craft(vec2 p) {
  vec3 f = figure(p);
  vec2 q = rot((seed.x - .5) * .9) * p, t = p - touch.xy;
  float n = min(mix(11., 16., seed.y), .3 / px);
  float swell = smoothstep(.05, -.22, f.x) * .8 + touch.z * exp(-dot(t, t) * 12.) * 1.2;
  float y = q.y * n - swell, row = floor(y), v = fract(y);
  float x = q.x * n + h1(vec2(row, 1.)) * 60. + (mod(row, 2.) < 1. ? beat : -beat) * .35 + (1. - ready) * (h1(vec2(row, 2.)) - .5) * 14.;
  float mark;
  if (wordy > 0.) mark = textureGrad(words, vec2(x / wordy, v), vec2(n * px / wordy, 0), vec2(0, n * px)).r;
  else {
    float word = step(h1(vec2(floor(x * .55), row)), .82), letter = mix(.3, .8, h1(vec2(floor(x * 2.), row + 9.)));
    mark = word * stripes(x * 2. + .5, .62, n * px * 2.) * clamp(.5 - (abs(v - .5) - letter * .4) / (n * px), 0., 1.);
  }
  float a = on(f.x), b = on(f.y);
  vec4 paper = mix(ground(p), FRONT, a), ink = mix(mix(EXTRA, FRONT, step(.5, drop(p))), BACK, a);
  paper = mix(paper, mix(FRONT, DETAIL, a), b); ink = mix(ink, mix(BACK, FRONT, a), b);
  paper = mix(paper, FRONT, on(f.z) * a); ink = mix(ink, DETAIL, on(f.z) * a);
  return mix(paper, ink, mark);
}`,

  /** Still water: the reflection has to match. The hand makes ripples. */
  mirror: `
vec4 craft(vec2 p) {
  float line = mix(.02, .3, seed.x), k = .66, d = p.y - line;
  vec2 q = p / k - vec2(0, line / k - .92 * pose.z - pose.y);
  if (d > 0.) {
    vec2 t = p - touch.xy;
    float r = length(t * vec2(1., 2.4)), wild = mix(5., 1., ready);
    float x = p.x + sin(d * 34. / (.35 + d) + beat * 1.6) * .05 * (d * 2.2 + .1) * wild + touch.z * sin(r * 34. - beat * 9.) * .06 * exp(-r * 3.);
    q = vec2(x / k, .92 * pose.z + pose.y - d / (k * .82));
  }
  vec3 f = figure(q) * k;
  vec4 sky = mix(BACK, DETAIL, on(length(p - vec2((seed.y - .5) * 1.2, line - .5)) - mix(.2, .36, seed.z)));
  vec4 t = plain(f, d > 0. ? EXTRA : sky);
  if (d > 0.) t = mix(t, EXTRA, stripes(pow(d, .8) * 13. - .5, .12 + d * .42, 13. * px));
  return mix(t, FRONT, on(abs(d) - .012));
}`,

  /** X-ray: what is inside, in layers, on dark film. */
  xray: `
vec4 craft(vec2 p) {
  vec3 f = figure(p);
  vec2 h = p - touch.xy;
  float n = min(mix(13., 21., seed.x), .33 / px), in_ = on(f.x), scan = fract(beat * .09 + seed.y) * 3. - 1.5;
  float near = max(on(abs(p.y - scan) - .13), on(length(h) - .34 * touch.z) * step(.01, touch.z));
  float x = -f.x * n - (1. - ready) * 3.;
  vec4 t = mix(BACK, EXTRA, (1. - in_) * stripes(f.x * n * .6 - beat * .2, .16 * smoothstep(.75, 0., f.x), n * px));
  t = mix(t, FRONT, in_ * mix(stripes(x + .3, mix(.34, .8, clamp(-f.x * 6., 0., 1.)), n * px), 1., near));
  t = mix(t, BACK, on(f.y - .045));
  t = mix(t, DETAIL, on(f.y));
  t = mix(t, BACK, on(f.z));
  return mix(t, EXTRA, on(abs(abs(p.y - scan) - .13) - .006));
}`,

  /** Many moments on one plate. The last one is where it stands. */
  strobe: `
vec4 craft(vec2 p) {
  vec4 t = ground(p);
  float way = seed.y < .5 ? 1. : -1., swing = mix(.1, .85 + seed.x * .5, ready) + touch.z * .4 * touch.x * way;
  vec2 foot = vec2((seed.z - .5) * .8, 1.25);
  for (int i = 0; i < 8; i++) {
    float k = 1. - float(i) / 7.;
    vec2 q = rot(way * (k - .28) * swing) * (p - foot) / mix(.84, .72, k) + foot;
    vec3 f = figure(q) * .8;
    if (i == 7) { t = mix(t, BACK, on(f.x - .03)); t = plain(f, t); }
    else {
      t = mix(t, i % 2 == 0 ? EXTRA : BACK, on(f.x));
      t = mix(t, FRONT, on(abs(f.x + .006) - mix(.012, .004, k)));
    }
  }
  return t;
}`,

  /** Dazzle paint: ships were hidden by stripes, not by grey. The shape is there. Look for the broken lines. */
  dazzle: `
vec4 craft(vec2 p) {
  vec3 f = figure(p);
  float n = min(mix(4.6, 8., seed.x), .3 / px);
  vec2 q = rot(seed.y * 6.28) * p, h = p - touch.xy;
  float field = floor(q.x * 1.1 + q.y * .3 + seed.z * 7.), a = seed.z * PI + field * 1.15;
  vec2 way = vec2(cos(a), sin(a));
  float a_ = on(f.x), x = dot(p, way) * n + beat * .16, w = n * px;
  float y = seed.w < .4 ? x + .5 * ready : mix(x, dot(p, vec2(-way.y, way.x)) * n + beat * .16, step(.5, ready));
  float s = mix(stripes(x, .5, w), stripes(y, .5, w), a_), near = on(length(h) - .42 * touch.z) * step(.01, touch.z);
  vec4 t = mix(mix(BACK, mix(EXTRA, DETAIL, near), a_ * ready), FRONT, s);
  t = mix(t, DETAIL, on(f.y) * a_);
  t = mix(t, FRONT, on(f.y) * (1. - a_));
  return mix(t, FRONT, on(f.z) * a_);
}`,
  /** Living tissue: it spreads from cell to cell. */
  cells: `
vec4 craft(vec2 p) {
  float n = min(mix(11.5, 17., seed.x), .2 / px), first = 9., second = 9.;
  vec2 from = seed.yz * 40., q = p * n + from, id = floor(q), c = q;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 o = id + vec2(i, j), e = o + .5 + .36 * sin(beat * .5 + 6.28 * h2(o));
    float d = length(q - e);
    if (d < first) { second = first; first = d; c = e; } else second = min(second, d);
  }
  vec2 m = (c - from) / n;
  vec3 f = figure(m);
  float wall = (second - first) * .5 / n, reach = mix(-.1, .3, ready) + touch.z * .4 * exp(-dot(m - touch.xy, m - touch.xy) * 9.);
  vec4 body = f.x < 0. || f.y < 0. ? pick(f, BACK) : f.x < reach * h1(floor(c)) ? EXTRA : BACK;
  vec4 core = body.x > .5 ? EXTRA : body.y > .5 ? BACK : FRONT;
  float r = (body.x > .5 ? .1 : body.y > .5 ? .13 : .2) / n;
  vec4 t = mix(body, core, on(first / n - r));
  return mix(FRONT, t, on((body.y > .5 ? .035 : .055) / n - wall) * step(.0, wall));
}`,

  /** Pipes that lead anywhere outside, and close into rings inside. Tiles near the hand turn. */
  maze: `
vec4 craft(vec2 p) {
  vec3 f = figure(p);
  float n = min(mix(7., 10., seed.x), .16 / px);
  vec2 q = p * n + 20., id = floor(q), u = fract(q) - .5, c = (id + .5 - 20.) / n;
  bool in_ = figure(c).x < 0.;
  float d_ = length(c - touch.xy), spin = (1. - ready) * floor(h1(id + 7.) * 4. - 1.) + touch.z * smoothstep(.5, .1, d_);
  u = rot(spin * PI * .5) * u;
  if (in_ ? mod(id.x + id.y, 2.) < 1. : h1(id + seed.yz * 50.) < .5) u.x = -u.x;
  float d = seed.w < .6 ? min(abs(length(u - .5) - .5), abs(length(u + .5) - .5)) : min(abs(abs(u.x + u.y) - .5) * .7071, 1.);
  float path = on((d - .17) / n), core = on((d - .045) / n), a = on(f.x);
  vec4 t = mix(mix(BACK, FRONT, path), EXTRA, core);
  t = mix(t, mix(mix(FRONT, BACK, path), FRONT, core), a);
  t = mix(t, mix(DETAIL, FRONT, path * a), on(f.y));
  return mix(t, FRONT, on(f.z));
}`,

  /** Building blocks: the symbol stands up from the ground and leans with the hand. */
  blocks: `
vec4 craft(vec2 p) {
  vec2 way = normalize(vec2(seed.x < .5 ? -.7 : .7, .8) - touch.xy * touch.z * .9);
  float high = mix(.02, .3 + .16 * seed.y, ready);
  p += way * high * .5;
  vec2 q = vec2(p.x * .5774 + p.y, p.x * .5774 - p.y) * 3.;
  vec4 t = mix(ground(p), FRONT, max(stripes(q.x, .035, 3.6 * px), stripes(q.y, .035, 3.6 * px)) * .999);
  float wall = 0.;
  vec2 hit = p;
  for (int i = 0; i < 26; i++) {
    vec2 s = p - way * high * (float(i) + .5) / 26.;
    float a = on(figure(s).x);
    if (a > wall) { if (wall < .5) hit = s; wall = a; }
  }
  float e = .012;
  vec2 g = vec2(figure(hit + vec2(e, 0)).x - figure(hit - vec2(e, 0)).x, figure(hit + vec2(0, e)).x - figure(hit - vec2(0, e)).x);
  float side = step(0., dot(g, vec2(way.y, -way.x)));
  t = mix(t, mix(FRONT, EXTRA, side), wall);
  vec3 f = figure(p);
  t = mix(t, FRONT, on(f.x));
  t = mix(t, DETAIL, on(f.x + .02));
  t = mix(t, FRONT, on(f.y) * on(f.x));
  t = mix(t, FRONT, on(f.y) * (1. - on(f.x)));
  return mix(t, DETAIL, on(f.z) * on(f.x));
}`,

  /** Compass needles. Each finds its own direction until something pulls them all one way. */
  needles: `
vec4 craft(vec2 p) {
  float n = min(mix(7., 12., seed.x), .16 / px);
  vec2 q = p * n + 20.;
  q.x += mod(floor(q.y), 2.) * .5;
  vec2 id = floor(q), u = fract(q) - .5, c = (id + .5 - 20. - vec2(mod(id.y, 2.) * .5, 0)) / n;
  vec3 f = figure(c), g = figure(p);
  float base = seed.y * PI, a = f.x < 0. ? base + PI * .5 : base + (noise(c * 1.6 + beat * .08 + seed.zw * 20.) - .5) * 2.6;
  if (f.y < 0.) a = base + PI * .25;
  a += (1. - ready) * (h1(id) - .5) * 6.;
  vec2 pull = touch.xy - c, way = normalize(mix(vec2(cos(a), sin(a)), normalize(pull + 1e-4), touch.z * exp(-dot(pull, pull) * 4.)) + 1e-4);
  vec2 v = vec2(dot(u, way), dot(u, vec2(-way.y, way.x)));
  float fat = f.x < 0. ? .15 : .1, d = length(vec2(max(abs(v.x) - .32, 0.), v.y)) - fat * (1. - .5 * step(0., v.x) * smoothstep(0., .4, v.x));
  float s = on(d / n);
  if (seed.z < .5) {
    vec4 b = plain(g, BACK), i = b.x > .5 ? EXTRA : b.y > .5 ? BACK : FRONT;
    return mix(b, i, s);
  }
  return mix(on(g.x) > .5 ? EXTRA : BACK, f.y < 0. ? DETAIL : FRONT, s * (f.x < 0. ? 1. : .999));
}`,

  /** Kintsugi: broken, put back in line, and mended with gold. */
  shards: `
vec4 craft(vec2 p) {
  float n = mix(1.25, 2.1, seed.x), first = 9., edge = 9.;
  vec2 from = seed.yz * 30., q = p * n + from, id = floor(q), c = q, r = vec2(0);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 e = id + vec2(i, j) + .1 + .8 * h2(id + vec2(i, j)); float d = length(q - e);
    if (d < first) { first = d; c = e; r = e - q; }
  }
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) {
    vec2 s = id + vec2(i, j) + .1 + .8 * h2(id + vec2(i, j)) - q;
    if (dot(s - r, s - r) > 1e-4) edge = min(edge, dot(.5 * (r + s), normalize(s - r)));
  }
  vec2 m = (c - from) / n, off = h2(c * 7.) - .5, away = m - touch.xy;
  vec2 slip = off * (1.1 * (1. - ready) + .16) + normalize(away + 1e-4) * touch.z * .13 * exp(-dot(away, away) * 5.);
  vec2 s = rot(off.x * (2. * (1. - ready) + .3)) * (p - m) + m - slip;
  vec3 f = figure(s);
  float a = on(f.x);
  vec4 g = h1(floor(c * 9.)) < .34 ? EXTRA : BACK, t = mix(g, FRONT, a);
  t = mix(t, mix(FRONT, BACK, a), on(f.y));
  t = mix(t, mix(g, FRONT, a), on(f.z));
  float seam = .010 + .017 * noise(p * 7. + seed.xy * 9.) + (1. - ready) * .05;
  return mix(DETAIL, t, on(seam - edge / n));
}`,
  /** Print dots that wear away. */
  halftone: `
vec4 craft(vec2 p) {
  float n = min(mix(11., 19., seed.x), .24 / px), a = .2 + seed.y * .9, dots = 0., held = 0., small = 0.;
  mat2 m = rot(a);
  vec2 q = m * p * n, way = vec2(cos(seed.z * 6.28), sin(seed.z * 6.28));
  for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) {
    vec2 id = floor(q - .5) + vec2(i, j) + .5, c = id * m / n, h = c - touch.xy;
    vec3 f = figure(c);
    float worn = smoothstep(-.75, 1.05, dot(c, way) + (1. - ready) * 1.6) + touch.z * exp(-dot(h, h) * 10.);
    float r = sqrt(clamp(1.12 - worn, 0., 1.)) * .74, d = length(q - id);
    if (f.y < 0. && f.z > 0.) held = max(held, on((d - r) / n));
    else if (f.x < 0.) dots = max(dots, on((d - r) / n));
    else small = max(small, on((d - .13 - .1 * step(.5, drop(c))) / n));
  }
  vec4 t = mix(BACK, EXTRA, small);
  t = mix(t, FRONT, dots);
  return mix(t, DETAIL, held);
}`,

  /** Sonar: rings from one point, out of step where something is. The point follows the hand. */
  rings: `
vec4 craft(vec2 p) {
  vec3 f = figure(p);
  vec2 c = mix(heart() * .8 + (1. - ready) * vec2(.5, -.3), touch.xy, touch.z * .6), v = p - c;
  float r = length(v), n = min(mix(7.5, 13., seed.x), .3 / px), a = on(f.x), w = n * px;
  float s = mix(stripes(r * n - beat * .25, .5, w), stripes(r * n - beat * .25 + .5, .5, w), a);
  float turn = fract(atan(v.y, v.x) / (2. * PI) - beat * .05 + seed.y), wake = step(turn, .16);
  vec4 t = mix(mix(mix(BACK, EXTRA, wake), seed.z < .5 ? DETAIL : EXTRA, a), FRONT, s);
  t = mix(t, seed.z < .5 ? BACK : DETAIL, on(f.y) * a);
  t = mix(t, FRONT, on(f.y) * (1. - a));
  return mix(t, FRONT, on(f.z) * a);
}`,
  /** Folded paper: flat faces that catch the light from the hand. */
  facets: `
vec4 craft(vec2 p) {
  vec3 f = figure(p);
  float n = min(mix(2.2, 3.8, seed.x), .1 / px);
  vec2 o = p + (seed.yz - .5), q = vec2(o.x - o.y * .57735, o.y * 1.1547) * n, id = floor(q), u = fract(q);
  float up = step(1., u.x + u.y);
  vec2 h = h2(id * 2. + up * 17. + 3.) - .5, sun = mix(vec2(cos(seed.w * 6.28), sin(seed.w * 6.28)), touch.xy - p, touch.z);
  float lit = dot(normalize(vec3(h * 2.4, .7)), normalize(vec3(sun, .5))) - (1. - ready) * h1(id + up), a = on(f.x);
  vec4 t = mix(BACK, EXTRA, step(.86, lit) * .999);
  t = mix(t, lit > .62 ? EXTRA : FRONT, a);
  t = mix(t, a > .5 ? (lit > .45 ? DETAIL : BACK) : FRONT, on(f.y));
  t = mix(t, FRONT, on(f.z));
  return mix(t, FRONT, on(abs(f.x) - .014));
}`,
  /** Banknote engraving: one set of lines that swells where the picture is. */
  engrave: `
vec4 craft(vec2 p) {
  vec3 f = figure(p);
  vec2 q = rot((seed.x - .5) * 1.5) * p, h = p - touch.xy;
  float n = min(mix(15., 24., seed.y), .36 / px), a = on(f.x), b = on(f.y);
  float relief = smoothstep(.03, -.3, f.x) * 2.4 + touch.z * 2.2 * exp(-dot(h, h) * 9.) + (1. - ready) * noise(p * 3.) * 8.;
  float x = q.y * n + sin(q.x * mix(4., 9., seed.z) + beat * .25) * .8 - relief, w = n * px * 1.25;
  float s = stripes(x, mix(mix(.17, .3, smoothstep(.5, 0., f.x)), .7, a), w);
  s = max(s, a * stripes(q.x * n * .8 + relief, .3 * smoothstep(-.02, .07, f.x + .1), w));
  float r = length(p), t_ = atan(p.y, p.x), rose = 9.;
  for (int k = 0; k < 4; k++) rose = min(rose, abs(r - .93 - .045 * sin(t_ * (14. + floor(seed.w * 5.) * 2.) + float(k) * 1.571 + beat * .1)));
  s = max(s * step(r, .87), on(rose - .005) * step(.86, r) * (1. - a));
  vec4 t = mix(mix(BACK, BACK, a), FRONT, s);
  t = mix(t, mix(mix(FRONT, DETAIL, a), FRONT, stripes(x, .2, w) * a), b);
  return mix(t, FRONT, on(f.z) * b);
}`,

  /** Lines of breath. They rise where something is alive, and where the hand is. */
  ridges: `
vec4 craft(vec2 p) {
  float rows = floor(min(mix(15., 23., seed.x), .28 / px)), left = 1.;
  vec4 t = vec4(0);
  for (int i = 0; i < 24; i++) {
    float k = float(i);
    if (k >= rows || left < .01) break;
    float y = .97 - 1.8 * (k + .5) / rows, h = p.x - touch.x;
    vec3 f = figure(vec2(p.x, y));
    float body = smoothstep(.03, -.07, min(f.x, f.y)), wave = noise(vec2(p.x * 8. + k * 3.7, k * 5. + beat * .5)) * .7 + noise(vec2(p.x * 19. - k * 2.3, k + beat * .8)) * .3;
    float up = (.014 + body * .26 * mix(.1, 1., ready) + touch.z * .2 * exp(-(h * h + (y - touch.y) * (y - touch.y)) * 14.)) * (.25 + wave);
    float d = p.y - y + up, l = on(abs(d) - mix(.007, .013, body)), under = on(-d);
    vec4 fill = f.y < 0. && f.x < 0. ? DETAIL : body > .5 ? EXTRA : BACK;
    t += left * (l * FRONT + (1. - l) * under * fill);
    left *= 1. - max(l, under);
  }
  return t + left * BACK;
}`,

  /** Copies. One of them did not come out the same. */
  repeat: `
vec4 craft(vec2 p) {
  float n = floor(min(mix(3., 5.99, seed.x), .3 / px)), k = n * .5;
  vec2 q = p * k + n * .5, id;
  id.x = floor(q.x);
  q.y += mod(id.x, 2.) * .5;
  id.y = floor(q.y);
  vec2 odd = floor(vec2(1. + seed.y * (n - 2.), 1. + seed.z * (n - 2.))), u = (fract(q) - .5) * 2.1;
  bool other = id == odd;
  vec2 h = (id + .5 - vec2(0, mod(id.x, 2.) * .5)) / k - 1. - touch.xy;
  u = rot((1. - ready) * (h1(id) - .5) * 5. + (other ? .55 + .1 * sin(beat) : 0.) + touch.z * exp(-dot(h, h) * 8.) * 1.2) * u;
  vec3 f = figure(u) / (2.1 * k);
  vec4 g = mod(id.x + id.y, 2.) < 1. ? BACK : EXTRA;
  if (other) return plain(f, DETAIL).xywz;
  vec4 t = mix(g, FRONT, on(f.x));
  t = mix(t, mix(FRONT, g, on(f.x)), on(f.y));
  return mix(t, mix(g, FRONT, on(f.x)), on(f.z));
}`,

  /** Heraldry: cross the line and every colour changes sides. */
  counter: `
vec4 craft(vec2 p) {
  vec3 f = figure(p);
  float a = (floor(seed.x * 8.) + .5) * PI / 8. + (1. - ready) * 1.4 + touch.z * touch.x * .5, s;
  vec2 q = rot(a) * (p - (seed.yz - .5) * .3);
  float k = floor(seed.w * 5.);
  if (k < 1.) s = q.y;
  else if (k < 2.) s = abs(fract(q.y * .9 + .25) - .5) / .9 - .25 / .9;
  else if (k < 3.) s = (q.y + .16 * (abs(fract(q.x * 2.2) * 2. - 1.) * 2. - 1.)) * .8;
  else if (k < 4.) s = length(p - (seed.yz - .5) * .8) - .58;
  else s = (q.y + .15 * sin(q.x * 6.)) * .75;
  vec4 t = plain(f, BACK);
  return mix(t, t.yxwz, on(s));
}`,

  /** Cut in strips and slipped. It lines up when you look. */
  slice: `
vec4 craft(vec2 p) {
  float n = floor(mix(4., 10., seed.x)) + .5, a = seed.y < .4 ? 0. : seed.y < .6 ? PI * .5 : (seed.y - .8) * 3.;
  vec2 q = rot(a) * p;
  float y = q.y * n * .5 + .5, row = floor(y), side = h1(vec2(row, floor(seed.z * 90.))) - .5;
  float h = abs(((row + .5 - .5) * 2. / n) - (rot(a) * touch.xy).y);
  float off = side * mix(1.7, .34, ready) * (1. - touch.z * smoothstep(.6, .1, h));
  vec3 f = figure((q + vec2(off, 0)) * rot(a));
  vec4 g = mod(row, 2.) < 1. ? BACK : EXTRA;
  vec4 t = plain(f, g);
  return mix(t, g, stripes(y, .05, n * .5 * px));
}`,

  /** A sunrise, or a blast. The rays turn. */
  rays: `
vec4 craft(vec2 p) {
  vec3 f = figure(p);
  vec2 v = p - mix(heart() + vec2(0, .5 * seed.y), touch.xy, touch.z * .5);
  float n = floor(mix(11., 27., seed.x)), r = length(v), w = n * px / (6.2832 * max(r, .02)), t_ = atan(v.y, v.x) / 6.2832 * n + beat * .12 + (1. - ready) * r * 3.;
  float a = on(f.x);
  vec4 t = mix(BACK, EXTRA, stripes(t_, .5, w));
  t = mix(t, BACK, clear(p, f.x, .05));
  t = mix(t, seed.z < .5 ? FRONT : mix(FRONT, EXTRA, stripes(t_ + .5, .2, w)), a);
  t = mix(t, mix(FRONT, DETAIL, a), on(f.y));
  return mix(t, FRONT, on(f.z) * a);
}`,

  /** A thing that holds itself, that holds itself. It never stops growing. */
  droste: `
vec4 craft(vec2 p) {
  p = rot(-pose.w) * (p - pose.xy) / pose.z;
  float z = who.z < .5 ? clamp(slot.z * 1.12, .42, .7) : .5, deep = pow(z, 2. * fract(beat * .05 + seed.x) * ready), one = pose.z / deep;
  vec2 s = who.z < .5 ? slot.xy : vec2(0, .06), c = s / (1. - z), q = c + (p - c) * deep;
  q = c + (q - c) * z * z; one /= z * z;
  vec4 t = BACK;
  for (int k = 0; k < 8; k++) {
    float d = look(who.x, q).x * one;
    vec4 now = k % 2 == 0 ? FRONT : k % 4 == 1 ? BACK : EXTRA;
    t = mix(t, now, on(d));
    if (k % 2 == 1) t = mix(t, DETAIL, on(abs(d + .014) - .014));
    q = (q - s) / z; one *= z;
  }
  return t;
}`,

  /** Two voices at once. Where they meet they make a pattern neither made alone. */
  waves: `
vec4 craft(vec2 p) {
  vec3 f = figure(p);
  float k = min(mix(26., 46., seed.x), 1.9 / px), a = seed.y * 6.28, gap = mix(.2, .5 + .5 * seed.z, ready);
  vec2 one = mix(vec2(cos(a), sin(a)) * gap, touch.xy, touch.z), two = -vec2(cos(a), sin(a)) * gap;
  float w = sin(length(p - one) * k - beat * 1.4) + sin(length(p - two) * k - beat * 1.4), in_ = on(f.x);
  float s = clamp(.5 + mix(w, -w, in_) / (k * px * 1.4), 0., 1.);
  vec4 t = mix(mix(BACK, EXTRA, in_), FRONT, s);
  t = mix(t, DETAIL, on(f.y) * in_);
  t = mix(t, FRONT, on(f.y) * (1. - in_) + on(f.z) * in_);
  return mix(t, DETAIL, max(on(length(p - one) - .035), on(length(p - two) - .035)));
}`,

  /** Three printing plates that must land on the same spot. Look at the marks in the corners. */
  register: `
float mark(vec2 p) {
  vec2 q = abs(abs(p) - .86);
  return max(on(abs(length(q) - .045) - .006), max(on(max(q.x - .08, q.y - .006)), on(max(q.y - .08, q.x - .006))));
}
vec4 craft(vec2 p) {
  float m = mix(.4, .022 + .02 * seed.y, ready) + touch.z * .07, a = seed.x * 6.28;
  vec2 one = vec2(cos(a), sin(a)) * m, two = vec2(cos(a + 2.1), sin(a + 2.1)) * m, three = vec2(cos(a + 4.2), sin(a + 4.2)) * m * .5;
  vec3 f = figure(p + one), g = figure(p + two), h = figure(p + three);
  float n = min(mix(12., 20., seed.z), .3 / px);
  vec4 t = mix(BACK, EXTRA, max(drop(p + two), mark(p + two)));
  t = mix(t, EXTRA, on(g.y) * on(g.x));
  t = mix(t, DETAIL, on(f.x) * (1. - on(g.y)));
  t = mix(t, DETAIL, mark(p + one));
  float shade = on(h.x) * smoothstep(.0, .0001, figure(p + three + vec2(.1, .12)).x) * stripes((p.x + p.y) * n, .45, n * px * 1.414);
  float ink = max(on(abs(h.x) - .016), max(shade, max(on(abs(h.y) - .012), on(h.z))));
  return mix(t, FRONT, max(ink, mark(p + three)));
}`,

  /** Roof tiles, fish scales, armour: each covers the gap between two others. */
  scales: `
vec4 craft(vec2 p) {
  float n = min(mix(13., 18., seed.x), .13 / px);
  vec2 q = p * n, c = q;
  float top = ceil((q.y + 1.) * 2.), d = 9.;
  for (int i = 0; i < 5; i++) {
    float row = top - float(i), side = mod(row, 2.);
    vec2 e = vec2(2. * floor((q.x - side) * .5 + .5) + side, row * .5);
    d = length(q - e);
    if (d < 1.) { c = e; break; }
  }
  vec2 m = (c - vec2(0, .55)) / n, h = m - touch.xy;
  vec3 f = figure(m);
  vec4 t = pick(f, mod(floor(c.y * 2.) + floor(seed.y * 6.), 6.) < 1. ? EXTRA : BACK);
  vec4 l = t.y > .5 ? BACK : FRONT;
  float x = d * 3. + (1. - ready) * h1(c) * 3. - touch.z * beat * exp(-dot(h, h) * 7.);
  return mix(t, l, max(stripes(x, .2, 3. * n * px), on((.965 - d) / n)));
}`,

  /** An eye test. Read as far down as you can. */
  chart: `
vec4 craft(vec2 p) {
  float top = -1., row = 0., high = .92, k = seed.x < .5 ? 0. : 1.;
  for (int i = 0; i < 4; i++) { if (p.y < top + high) break; top += high; high *= .62; row += 1.; }
  if (row > 3.5) return BACK;
  float many = row < .5 ? 1. : row * 2. + k, step_ = high * 1.02, x = p.x / step_ + many * .5, i = floor(x);
  vec2 u = vec2((fract(x) - .5) * 2.1, ((p.y - top) / high - .5) * 2.1);
  float blur = row * .5 * (1. - ready) + (row > 2.5 ? .5 : 0.), wrong = h1(vec2(i, row) + seed.yz * 20.);
  vec2 h = vec2((i + .5 - many * .5) * step_, top + high * .5) - touch.xy;
  u = rot((wrong - .5) * blur * 4. * (1. - touch.z * exp(-dot(h, h) * 9.))) * u;
  vec4 g = row < .5 ? ground(p) : BACK;
  if (i < 0. || i >= many) return g;
  vec3 f = figure(u) * high / 2.1;
  vec4 t = plain(f, g);
  return mix(t, EXTRA, on(abs(p.y - top) - .006) * step(.5, row));
}`,

  /** Paper cut: colour after colour, each a little larger than the last. */
  layers: `
vec4 craft(vec2 p) {
  vec2 h = p - touch.xy;
  float wide = mix(.07, .15, seed.x), n = 0.;
  vec4 t = BACK;
  for (int i = 5; i >= 0; i--) {
    float k = float(i);
    vec2 lean = (vec2(cos(seed.y * 6.28), sin(seed.y * 6.28)) * .035 + touch.xy * touch.z * .05) * k + (1. - ready) * (h2(vec2(k, 4.)) - .5) * .7;
    vec3 f = figure(p + lean);
    vec4 now = i == 0 ? FRONT : i % 3 == 1 ? BACK : i % 3 == 2 ? DETAIL : EXTRA;
    if (i == 5) now = seed.z < .5 ? FRONT : EXTRA;
    t = mix(t, now, on(f.x - k * wide));
    if (i == 0) { t = mix(t, mix(FRONT, DETAIL, on(f.x)), on(f.y)); t = mix(t, FRONT, on(f.z) * on(f.x)); }
  }
  return t;
}`,
} satisfies Record<string, string>;

export type CraftName = keyof typeof CRAFTS;
export const CRAFT_NAMES = Object.keys(CRAFTS) as CraftName[];
