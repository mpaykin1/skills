// META ARCHITECTURE SYSTEM — micro-glow (GLSL ES 3.00 fragment helper), MIT.
// Fine sparkles on faceted faces, like the lights inside the crystal stag sketch: a 1 px white core
// with a 3 px coloured halo, 3 candidates per face, each with its own life tempo (slow / medium / quick).
// No shimmer: fades out when a face is tiny on screen (fwidth of barycentrics grows).
// Needs: per-corner barycentrics b, flat per-face seed s, time t, a palette function pal(h) and hash(x).
vec3 archMicroGlow(vec3 b, float s, float t) {
  vec3 w = max(fwidth(b), vec3(1e-4));
  float vis = 1. - smoothstep(.05, .2, max(w.x, max(w.y, w.z)));
  if (vis <= 0.) return vec3(0.);
  vec3 acc = vec3(0.);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    if (cmHash(s * 1.7 + fi * 11.3) < .42) continue;
    vec3 p = vec3(cmHash(s + fi * 3.1 + 21.), cmHash(s + fi * 5.7 + 22.), cmHash(s + fi * 7.3 + 23.)) + .12;
    p /= p.x + p.y + p.z;
    vec3 dp = (b - p) / w;
    float d2 = dot(dp, dp) * .5;                       // squared distance in pixels
    float tempo = (fi < 1. ? .27 : fi < 2. ? .9 : 2.3) * (.7 + .6 * cmHash(s + fi * 9.));
    float tw = pow(.5 + .5 * sin(t * tempo + cmHash(s + fi * 13.) * 6.2831853), 6.);
    acc += tw * (vec3(1., .95, .85) * exp(-d2 * 1.1) * 1.6 + cmPalette(cmHash(s + fi * 17. + 3.)) * exp(-d2 * .12) * .35);
  }
  return acc * vis;
}
