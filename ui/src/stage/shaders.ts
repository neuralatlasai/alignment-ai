/** Shaders for the object, the pictures that lie outside it, and the page they stand on. */
import { FILM_MAP, FILM_ROWS } from "../filmmap.ts";
import { TOPICS } from "../topics.ts";

/** Prints on one side of a page. */
const ACROSS = 32;

const FILM = `
uniform sampler2D films;
/** Colour of a film, seen at a slant. Thickness as 0 to 1 over the map. */
vec3 filmAt(float thick, float slant) {
  vec2 n = vec2(${FILM_MAP.across}., ${FILM_ROWS}.), p = vec2((slant - ${FILM_MAP.slant}) / ${1 - FILM_MAP.slant}, thick);
  return textureLod(films, (clamp(p, 0., 1.) * (n - 1.) + .5) / n, 0.).rgb;
}`;

const SMALL = `
uniform sampler2DArray prints;
uniform float cell;
/** The small print of a link, as plates. */
vec3 small(int link, vec2 uv) {
  int each = ${ACROSS * ACROSS}, k = link % each;
  vec2 e = vec2(.5 / cell);
  return texture(prints, vec3((vec2(k % ${ACROSS}, k / ${ACROSS}) + clamp(uv, e, 1. - e)) / ${ACROSS}., link / each)).rgb;
}
vec3 dress(vec3 c, float all, vec3 g, vec3 f) { return g * max(0., all - c.r - c.g - c.b) + ink * c.r + amber * c.g + f * c.b; }`;

/** Share of the way to arrangement B that passes before the youngest card leaves. */
export const LATE = 0.55;

export const BALL_VERTEX = `
#define PI 3.14159265
#define LATE ${LATE}
#define TOPICS ${TOPICS.length}
layout(location = 0) in vec2 corner;
layout(location = 1) in vec4 card;   // two films, how faded, when it came
layout(location = 2) in vec4 slotA;  // x, y, the way it stands, side
layout(location = 3) in vec4 slotB;
layout(location = 4) in vec2 chance;
layout(location = 5) in float part;  // the topic it belongs to
uniform vec2 page, way, view, mirror;
uniform vec3 ball;                   // centre and radius in pixels
uniform vec4 turn;                   // angle, how far cards have turned over, slide from A to B, how much of a globe it is
uniform vec4 lens;                   // centre, radius, how much larger things are in its middle
uniform vec4 filmsAB;                // two films of the picture in front, then of the one behind
uniform vec4 other;                  // arrangement B: its middle and radius as seen from the ball, and how far it leans
uniform vec3 parts[TOPICS];          // how far each slice of B is pulled out, and how much it is lit
uniform vec4 pose;                   // a cover: how much of one it is, whose face it has (0 square, 1 round), how far the face slips; and how far the cards still have to come
uniform float fill, until;           // how much of B is there yet: the oldest cards come first
${FILM}
out vec2 at, onA, onB;
flat out int link, side;
flat out float faded, shade, plain, glint;
flat out vec3 ground, second, wideGround, wideSecond;

vec2 turned(vec2 v, vec2 r) { return vec2(v.x * r.x - v.y * r.y, v.x * r.y + v.y * r.x); }

void main() {
  float c = cos(turn.x), s = sin(turn.x), loose = turn.w;
  float e = smoothstep(0., 1., clamp((turn.z - card.w * LATE) / (1. - LATE), 0., 1.)), fly = sin(PI * e), come = smoothstep(0., .04, until * 1.04 - card.w);
  vec3 pull = parts[int(part)];
  vec2 a = slotA.xy * mirror, across = way.yx, b = a * (across - way), to = other.xy + turned(slotB.xy * (1.12 - .12 * come) + pull.xy, vec2(cos(other.w), sin(other.w))) * other.z;
  // how deep a card hangs in the globe: spread so that the globe is equally full from every side
  float depth = sqrt(max(0., 1. - dot(a, a))) * cos(PI * chance.y), run = dot(a, way);
  vec3 p = vec3(way * (run * c + depth * s) + across * dot(a, across), depth * c - run * s);
  p = mix(p, vec3(to, 0), e);
  p.xy += (chance - .5) * fly * .5 + vec2(-(to - a).y, (to - a).x) * fly * .22;
  p.z += fly * (.2 + chance.y * .7);
  loose = max(loose, fly);

  // the first time they come in from all sides on a whirl, each in its own time, and fall into line
  float far = pose.w > 0. ? smoothstep(0., 1., clamp(pose.w * 1.55 - chance.x * .55, 0., 1.)) : 0.;
  if (far > 0.) {
    float swing = far * (1.2 + chance.x);
    p.xy = turned(normalize(p.xy + 1e-5), vec2(cos(swing), sin(swing))) * (length(p.xy) + far * mix(.2 + chance.y * .6, .9 + chance.y * 2.4, pose.x));   // beside words they stay near the ball
    p.z += far * (chance.y - .3);
  }

  // a card turns over twice on the way: out of the old picture, then into the new one
  float wait = .02 + .27 * mix(chance.y, run * sign(turn.x + 1e-6) * -.5 + .5, .6);
  float over = smoothstep(wait, wait + .2, turn.y), back = smoothstep(.77 - wait, .97 - wait, turn.y);
  over = max(over, smoothstep(0., .35, turn.z));
  // under the glass it shows itself
  float seen = min(lens.w, 1.) * smoothstep(lens.z, lens.z * .5, distance(ball.xy + p.xy * ball.z, lens.xy));
  over = max(over, seen);
  float tip = PI * (over + back), face = cos(tip);
  side = back > .5 ? 2 : over > .5 ? 1 : 0;

  // in line it lies on its radius; in the globe it lies on the surface, the right way up
  vec2 ra = vec2(cos(slotA.z), sin(slotA.z)) * mirror, rb = ra * (across - way), r = turn.y > .5 ? rb : ra;
  float level = max(smoothstep(0., .5, loose), seen), angle = mix(atan(r.y, r.x) * (1. - level), slotB.z + other.w, e) + far * (chance.x - .5) * 9.;
  vec3 right = vec3(cos(angle), sin(angle), 0.), down = vec3(-right.y, right.x, 0.);
  float puff = loose * (1. - e);
  if (puff > 0.) {
    vec3 q = normalize(p + vec3(0., 0., 1e-4));
    q *= q.z < 0. ? -1. : 1.;
    right = normalize(mix(right, vec3(q.z, 0., -q.x) / max(.05, length(q.xz)), puff));
    down = normalize(mix(down, vec3(-q.x * q.y, q.x * q.x + q.z * q.z, -q.y * q.z), puff));
  }
  vec3 edge = right * face + cross(right, down) * sin(tip);

  float size = mix(slotA.w, slotB.w * other.z * come, e) * (1. + .25 * puff);
  vec2 l = (corner - .5) * mix(fill, .92, max(loose, over));
  // cards hang at different depths, so they part when the eye moves. A face holds together, the cards around it float; when it slips, it comes loose too
  float inside = mix(max(abs(a.x), abs(a.y)) / .6, length(a) / .7, pose.y), part_ = mix(1., mix(.1 + .34 * pose.z, 1., smoothstep(1., 1.3, inside)), pose.x);
  vec3 v = vec3(p.xy + p.z * view * part_, p.z) + (edge * l.x + down * l.y) * size;
  float w = 1. - v.z * .36 * loose;
  vec2 px = ball.xy + v.xy * ball.z / w, from = px - lens.xy;
  float d = length(from) / lens.z;
  if (d < 1.) px = lens.xy + from * (lens.w + 1.) / (lens.w * d + 1.);
  vec2 ndc = px / page * 2. - 1.;
  gl_Position = vec4(ndc.x * w, -ndc.y * w, -v.z * .4 * w, w);

  at = face < 0. ? vec2(1. - corner.x, corner.y) : corner;
  onA = a + turned(l * slotA.w, ra);
  onB = b + turned(l * slotA.w, rb);
  link = gl_InstanceID;
  faded = max(card.z, (1. - pull.z) * e);
  // from far away a card is only its colour: a picture that small would turn everything to mud
  float glass = distance(ball.xy + p.xy * ball.z, lens.xy) / lens.z;
  plain = .9 * (1. - smoothstep(8., 26., size * ball.z * (glass < 1. ? (lens.w + 1.) / (lens.w * glass + 1.) : 1.)));
  shade = clamp(.45 - p.z * .5, 0., 1.) * puff;

  // colour is a film, so it shifts as the card leans and with the place it is seen from
  float slant = inversesqrt(1. + dot(p.xy - view * 9., p.xy - view * 9.) / 17.) * mix(.5, 1., abs(cross(edge, down).z));
  // each card on a cover stands a hair's breadth askew: as you move, now one and now another catches the light
  glint = pose.x * (.05 + .6 * smoothstep(.982, 1., dot(normalize(vec3((chance - .5) * .95, 1.)), normalize(vec3(view * 15., 1.)))));
  ground = filmAt(card.x, slant);
  second = filmAt(card.y, slant);
  vec2 wide = side == 2 ? filmsAB.zw : filmsAB.xy;
  wideGround = filmAt(wide.x, slant);
  wideSecond = filmAt(wide.y, slant);
}`;

export const BALL_FRAGMENT = `
in vec2 at, onA, onB;
flat in int link, side;
flat in float faded, shade, plain, glint;
flat in vec3 ground, second, wideGround, wideSecond;
uniform sampler2DArray live;
uniform vec2 layers;   // where the pictures in front and behind are
uniform float trace;   // how much of itself a card keeps while it is part of a picture
uniform float dense, tall;
uniform vec3 ink, amber, one, two, edge;
out vec4 color;
${SMALL}
void main() {
  // things far away take the colour of the page behind them
  vec3 page = dot(vec2(gl_FragCoord.x, tall - gl_FragCoord.y) / dense, edge.xy) > edge.z ? two : one;
  vec3 c = small(link, at), self = mix(mix(dress(c, 1., ground, second), ground, plain), page, faded);
  if (side != 1) {
    vec2 q = side == 2 ? onB : onA;
    vec4 wide = textureLod(live, vec3(q * .5 + .5, side == 2 ? layers.y : layers.x), 0.);
    vec3 lit = dress(wide.rgb, wide.a, wideGround, wideSecond);
    // each card keeps a trace of its own picture, so nothing in the crowd is ever blank
    lit = mix(lit, mix(ink, wideGround, wide.r), trace * wide.a * mix(.36, 1., wide.r) * min(1., c.r + c.g * .6 + c.b * .4) * (1. - plain));
    lit = mix(lit, ground, glint * wide.r);
    self = lit + self * (1. - wide.a);
  }
  color = vec4(mix(self, page, shade * .7), 1);
}`;

/** The picture in one piece, for when every card is in line. */
export const PLATE_VERTEX = `
uniform vec2 page;
uniform vec3 ball;
out vec2 at;
void main() {
  at = vec2(gl_VertexID % 2, gl_VertexID / 2) * 2. - 1.;
  vec2 px = ball.xy + at * (ball.z + 1.);
  at *= (ball.z + 1.) / ball.z;
  gl_Position = vec4(px.x / page.x * 2. - 1., 1. - px.y / page.y * 2., 0, 1);
}`;
export const PLATE_FRAGMENT = `
in vec2 at;
uniform sampler2DArray live;
uniform vec3 ball, ink, amber;
uniform vec4 filmsAB;
uniform vec2 layers, view;
uniform float dense;
out vec4 color;
${FILM}
void main() {
  float a = clamp((1. - length(at)) * ball.z * dense + .5, 0., 1.);
  if (a <= 0.) discard;
  vec4 c = textureLod(live, vec3(at * .5 + .5, layers.x), 0.);
  float slant = inversesqrt(1. + dot(at - view * 9., at - view * 9.) / 17.);
  vec3 lit = filmAt(filmsAB.x, slant) * max(0., c.a - c.r - c.g - c.b) + ink * c.r + amber * c.g + filmAt(filmsAB.y, slant) * c.b;
  color = vec4(lit, a * c.a);
}`;

/** Small pictures anywhere on the page: the ring, and beside the words. */
export const TILE_VERTEX = `
layout(location = 0) in vec2 corner;
layout(location = 1) in vec4 box;    // middle in pixels, side, angle
layout(location = 2) in vec4 what;   // link, which sheet it lies on (-1, 0, 1), how faded, frame
layout(location = 3) in vec2 filmPair;
layout(location = 4) in float layerIn;
uniform vec2 page;
${FILM}
out vec2 at, px;
flat out int link;
flat out float layer;
flat out vec3 ground, second;
flat out vec4 how;
void main() {
  float c = cos(box.w), s = sin(box.w);
  vec2 l = (corner - .5) * box.z;
  px = box.xy + vec2(l.x * c - l.y * s, l.x * s + l.y * c);
  vec2 ndc = px / page * 2. - 1.;
  gl_Position = vec4(ndc.x, -ndc.y, 0, 1);
  at = corner;
  link = int(what.x + .5);
  layer = layerIn;
  how = vec4(what.yzw, box.z);
  ground = filmAt(filmPair.x, 1.);
  second = filmAt(filmPair.y, 1.);
}`;
export const TILE_FRAGMENT = `
in vec2 at, px;
flat in int link;
flat in vec3 ground, second;
flat in vec4 how;
flat in float layer;
uniform sampler2DArray sharp;
uniform vec3 ink, amber, away, edge;   // edge: the line between the two sheets
out vec4 color;
${SMALL}
void main() {
  float where = dot(px, edge.xy) - edge.z;
  if (how.x * where < 0.) discard;
  vec3 c = mix(dress(layer < 0. ? small(link, at) : texture(sharp, vec3(at, layer)).rgb, 1., ground, second), away, how.y);
  // a kept link has a corner turned down
  float fold = at.x - at.y - (1. - how.z);
  if (how.z > 0. && fold > 0.) c = fold > .03 * 60. / how.w ? amber : ink;
  color = vec4(c, 1);
}`;

/** The page: two sheets of coloured paper and the line between them. */
export const PAPER_VERTEX = `void main() { gl_Position = vec4(vec2(gl_VertexID % 2, gl_VertexID / 2) * 4. - 1., 0, 1); }`;
export const PAPER_FRAGMENT = `
uniform vec3 one, two, edge;
uniform float dense, tall;
out vec4 color;
void main() {
  vec2 px = vec2(gl_FragCoord.x, tall - gl_FragCoord.y) / dense;
  color = vec4(mix(one, two, clamp((dot(px, edge.xy) - edge.z) * dense + .5, 0., 1.)), 1);
}`;
