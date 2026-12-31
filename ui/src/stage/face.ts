/** The two faces of the cover, as plates: a square one for the machine, a round one for a person. Clear where there is no face. When nobody watches, the machine drops its straight face and the person dozes off. */
export const FACE_VERTEX = `
out vec2 at;
void main() {
  at = vec2(gl_VertexID % 2, gl_VertexID / 2) * 2. - 1.;
  gl_Position = vec4(at, 0, 1);
}`;
export const FACE_FRAGMENT = `
in vec2 at;
uniform float who, px, shut;   // 0 machine, 1 person; a pixel; how far the eyes are closed
uniform float slip;            // how far it is from the face it shows you; the sign is the side of the smile
uniform vec2 gaze;
out vec4 color;
float on(float d) { return clamp(.5 - d / px, 0., 1.); }
float box(vec2 p, vec2 b) { vec2 q = abs(p) - b; return length(max(q, 0.)) + min(max(q.x, q.y), 0.); }
void main() {
  vec2 p = at - gaze * .035, q = vec2(abs(p.x), p.y);
  float face, eye, pupil, mouth;
  // lids close from above
  vec2 look = gaze * vec2(.062, .06);
  float gone = abs(slip);
  if (who < .5) {
    face = on(box(p, vec2(.6)));
    vec2 e = q - vec2(.27, -.1);
    // the lids slant down toward the nose, and one corner of the mouth climbs
    eye = on(max(length(e) - .185, -(p.y + .285 - .37 * shut - gone * (.13 - .75 * e.x)) * mix(1., .8, gone)));
    pupil = on(box(vec2(p.x - sign(p.x) * .27, p.y + .1) - look, vec2(.082)));
    float climb = gone * .2 * pow(clamp((p.x * sign(slip + 1e-6) + .16) / .43, 0., 1.), 1.7);
    mouth = on(max(abs(p.y - .3 + climb) - mix(.03, .043, gone), abs(p.x) - .27));
  } else {
    face = on(length(p) - .7);
    vec2 e = q - vec2(.24, -.1);
    float lid = max(shut, gone);
    eye = on(max(length(e) - .17, -(p.y + .27 - .34 * lid)));
    pupil = on(length(vec2(p.x - sign(p.x) * .24, p.y + .1) - look) - .075);
    // one corner of the mouth is not so sure
    float curve = .33 - .5 * p.x * p.x - .1 * p.x;
    mouth = on(max(abs(p.y - curve) - .032, abs(p.x) - .27));
  }
  // a sleeping eye is a line that hangs
  float asleep = who < .5 ? 0. : smoothstep(.75, .95, gone) * on(max(abs(length(q - vec2(.24, -.2)) - .17) - .024, -(p.y + .115)));
  float dark = who < .5 ? face * (1. - max(eye * (1. - pupil), mouth)) : max(max(eye * (1. - pupil), mouth), asleep);
  float light = who < .5 ? max(eye * (1. - pupil), mouth) : face * (1. - dark);
  color = vec4(dark, light, 0., face);
}`;
