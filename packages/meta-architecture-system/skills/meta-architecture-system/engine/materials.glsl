// META ARCHITECTURE SYSTEM — procedural palace materials (GLSL ES 3.00 fragment helper), MIT.
// Polished pale marble with gold inlay, star / compass-rose medallions, jewel diamonds, harlequin walls,
// gothic stained glass, carved warm wood with gold bands, mosaic stair bands and tiny gem studs.
// Everything is computed from world position: no textures, no CPU pixel loops, one draw call.
// No shimmer: every line and shape is filtered with the pixel footprint aa (world units per pixel)
// and fine detail fades to its average colour before it gets smaller than a pixel.
// Style (vec4, one per segment): x = pattern family 0..2, y = palette shift 0..1, z = tile size, w = seed.
// Result: vec4(albedo, gold) plus emit (jewel glow) written as an out parameter.

float mtH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float mtN(vec2 p) {                                   // value noise, one octave
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mtH(i), mtH(i + vec2(1, 0)), f.x), mix(mtH(i + vec2(0, 1)), mtH(i + 1.), f.x), f.y);
}
// thin stroke of a distance d with half width w; keeps its average brightness when it gets thinner than a pixel
float mtLine(float d, float w, float aa) { float k = max(w, aa); return (1. - smoothstep(k - aa, k + aa, abs(d))) * min(1., w / aa); }
float mtFill(float d, float aa) { return 1. - smoothstep(-aa, aa, d); }          // d < 0 is inside
vec3 mtJewel(float h) {                               // magenta, cyan, violet, amber
  h = fract(h) * 4.;
  return h < 1. ? vec3(.95, .16, .60) : h < 2. ? vec3(.18, .78, .96) : h < 3. ? vec3(.56, .24, .95) : vec3(1., .62, .20);
}
vec3 mtMarble(vec2 u, float aa, int q) {
  float n = mtN(u * .55) * .65 + mtN(u * 1.7 + 3.1) * .35;
  vec3 c = mix(vec3(.80, .66, .66), vec3(.56, .48, .66), n);
  if (q > 0) {                                        // soft grey-violet veins, gone before they alias
    float v = abs(sin(u.x * .8 + u.y * .35 + n * 5.)), w = abs(sin(u.x * .23 - u.y * .9 + n * 7. + 1.7));
    float fade = 1. - smoothstep(.04, .12, aa);
    c *= 1. - (.42 * (1. - smoothstep(0., .14, v)) + .25 * (1. - smoothstep(0., .07, w))) * fade;
    c += vec3(.10, .07, .09) * smoothstep(.55, .9, mtN(u * 3.3 + 7.)) * fade;
  }
  return c;
}
// 8-point star: signed distance-ish of a rosette with radius R
float mtStar(vec2 f, float R, float pts, float sharp) {
  float r = length(f), a = atan(f.y, f.x);
  return r - R * mix(.42, 1., pow(abs(cos(a * pts * .5)), sharp));
}
float mtDiamond(vec2 f, vec2 s) { return (abs(f.x) / s.x + abs(f.y) / s.y - 1.) * min(s.x, s.y) * .7; }

// Floor: marble tiles with gold inlay borders; medallions alternate like a checkerboard.
vec4 mtFloor(vec2 u, vec4 st, float aa, int q, out vec3 emit) {
  float S = st.z, a = aa / S;
  vec2 g = u / S, id = floor(g), f = fract(g) - .5;
  vec3 col = mtMarble(u, aa, q);
  float gold = mtLine(.5 - max(abs(f.x), abs(f.y)), .016, a);           // inlay grid
  float lod = smoothstep(.06, .22, a);                                   // fine shapes fade with distance
  float h = mtH(id + st.w), pal = st.y;
  bool med = mod(id.x + id.y, 2.) < .5;
  emit = vec3(0.);
  vec3 jw = mtJewel(pal + h * .999);
  if (st.x < .5) {                                                       // stars on marble, jewel diamonds between
    if (med) {
      float d = mtStar(f, .40, 8., 3.);
      float inS = mtFill(d, a);
      col = mix(col, mix(jw, vec3(1., .78, .4), smoothstep(.0, .35, length(f))), inS * (1. - lod * .5));
      gold = max(gold, mtLine(d, .012, a));
      gold = max(gold, mtFill(mtStar(f, .14, 4., 6.), a) * (1. - lod));
    } else {
      float d = mtDiamond(f, vec2(.30, .42));
      col = mix(col, jw * (.75 + .5 * (.5 - abs(f.y))), mtFill(d, a) * (1. - lod * .5));
      gold = max(gold, mtLine(d, .012, a));
    }
  } else if (st.x < 1.5) {                                               // big harlequin diamonds over the tiles
    vec2 r = vec2(g.x + g.y, g.x - g.y) * .5, rid = floor(r), rf = fract(r) - .5;
    float hr = mtH(rid + st.w * 1.3);
    float e = .5 - max(abs(rf.x), abs(rf.y));
    vec3 jr = mtJewel(pal + hr);
    col = mix(col, mix(col, jr, .55), step(.55, hr) * (1. - lod * .4));
    gold = max(gold, mtLine(e * 1.414, .014, a));
    float d = mtStar(f, .22, 8., 4.);                                    // small compass star in every tile
    gold = max(gold, mtFill(d, a) * (1. - lod) * step(.5, mtH(id + 7.)));
  } else {                                                               // compass rose rings
    float r = length(f), ang = atan(f.y, f.x);
    float rays = r * abs(sin(ang * 4.));                                 // 8 gold rays
    gold = max(gold, mtLine(rays, .007, a) * step(r, .44) * (1. - lod));
    gold = max(gold, mtLine(r - .44, .010, a));
    float d = mtStar(f, .30, 8., 5.);
    col = mix(col, mix(jw, mtJewel(pal + .5 + h), step(.0, sin(ang * 8.))), mtFill(d, a) * (1. - lod * .6) * (med ? 1. : .0));
    col = mix(col, jw * .8, mtFill(mtDiamond(f, vec2(.36, .36)), a) * (med ? 0. : .45) * (1. - lod));
  }
  if (q > 0) {                                                           // gem studs where the inlay lines cross
    vec2 c = .5 - abs(f);
    float k = length(c) * mix(1., 2.2, pow(abs(sin(atan(c.y, c.x) * 2.)), .6));
    float gem = exp(-k * k / (.0009 + a * a * 4.)) * (1. - lod);
    emit += mtJewel(pal + mtH(id + .5 * sign(f) + 3.)) * gem * 2.2;
  }
  return vec4(col, clamp(gold, 0., 1.));
}

// Walls and pillars: harlequin diamonds (family 0/1) or framed marble panels with a star medallion (family 2).
vec4 mtWall(vec2 u, vec4 st, float aa, int q, out vec3 emit) {
  emit = vec3(0.);
  vec3 col = mtMarble(u * vec2(1., .6), aa, q);
  float W = st.z * .55, H = st.z * 1.1, a = aa / W;
  float lod = smoothstep(.06, .22, a);
  if (st.x < 1.5) {
    vec2 r = vec2(u.x / W + u.y / H, u.x / W - u.y / H), id = floor(r), f = fract(r) - .5;
    float h = mtH(id + st.w * 2.1);
    float e = .5 - max(abs(f.x), abs(f.y));
    vec3 jw = mtJewel(st.y + h * .999);
    float k = st.x < .5 ? .62 : .35;                                    // share of coloured diamonds
    float facet = .62 + .22 * step(0., f.x) + .16 * step(0., f.y);       // each diamond reads as four cut facets
    float on = step(1. - k, h) * (1. - lod * .4);
    col = mix(col, jw * mix(facet, .8, lod) * (.75 + .5 * e), on);
    emit = jw * on * (.12 + .25 * e);
    float gold = mtLine(e * .9, .02, a);
    return vec4(col, gold);
  }
  vec2 P = vec2(st.z * 1.2, st.z * 2.4), id = floor(u / P), f = (fract(u / P) - .5) * P;
  float gold, frame = mtLine(max(abs(f.x) - P.x * .42, abs(f.y) - P.y * .44), .03, aa);
  vec2 pq = f / P.x;
  float d = mtDiamond(pq, vec2(.16, .34));                               // tall pointed jewel, cut in four facets
  vec3 jw = mtJewel(st.y + mtH(id + st.w));
  float facet = .6 + .25 * step(0., pq.x) + .2 * step(0., pq.y);
  col = mix(col, jw * facet, mtFill(d, a) * (1. - lod * .5));
  gold = 0.;
  gold = max(frame, mtLine(d, .012, a));
  gold = max(gold, mtLine(abs(pq.x) - .3, .01, a) * step(abs(pq.y), .5) * (1. - lod)); // inner gold rails
  emit = jw * mtFill(d + .03, a) * .3;
  return vec4(col, gold);
}

// Stained glass: gothic lancet windows with gold leading; returns albedo and glow.
vec4 mtGlass(vec2 u, vec4 st, float aa, int q, out vec3 emit) {
  float W = .9, Hh = 1.9;
  vec2 id = floor(vec2(u.x / W, u.y / Hh)), f = vec2(fract(u.x / W) - .5, fract(u.y / Hh)) * vec2(2., 2.) * vec2(1., Hh / W);
  float a = aa / W * 2.;
  float spring = Hh / W * 1.15;                                         // where the pointed arch starts
  float dArch = max(length(f - vec2(.8, spring)), length(f - vec2(-.8, spring))) - 1.6;
  float d = f.y < spring ? abs(f.x) - .8 : dArch;
  d = max(d, .08 - f.y);
  float inside = mtFill(d, a);
  vec2 g = vec2(f.x + f.y, f.x - f.y) * 2.2, gid = floor(g), gf = fract(g) - .5;   // diamond leading
  vec3 jw = mtJewel(st.y + mtH(gid + id * 17. + st.w));
  float lead = mtLine(.5 - max(abs(gf.x), abs(gf.y)), .05, a * 2.2) * (1. - smoothstep(.1, .3, a));
  emit = jw * inside * (1. - lead) * 1.1;
  float gold = max(mtLine(d, .05, a), lead * inside);
  return vec4(mix(vec3(.30, .16, .07), jw * .25, inside), gold);
}

// Carved warm wood along the longest axis of a beam, with gold bands every few units.
vec4 mtWood(vec2 u, vec4 st, float aa, int q) {
  float n = mtN(vec2(u.x * .5, u.y * 6.));
  float ring = u.y * 34. + n * 7.;
  float fade = 1. - smoothstep(.01, .03, aa);
  vec3 col = mix(vec3(.36, .16, .06), vec3(.66, .36, .14), (.5 + .3 * sin(ring) * fade) * (.6 + .4 * n));
  float b = fract(u.x / (st.z * 1.6)) - .5;
  float gold = max(mtLine(b, .05, aa), mtLine(abs(b) - .09, .012, aa));
  return vec4(col, gold);
}

// Stairs and slopes: mosaic bands across the slope with jewel diamonds.
vec4 mtStairs(vec2 u, vec2 dir, vec4 st, float aa, int q, out vec3 emit) {
  float t = dot(u, dir) / .45, s = dot(u, vec2(-dir.y, dir.x)) / .45;
  float id = floor(t), f = fract(t) - .5;
  vec3 col = mtMarble(u, aa, q);
  float a = aa / .45, lod = smoothstep(.06, .25, a);
  vec3 jw = mtJewel(st.y + mtH(vec2(id, st.w)));
  col = mix(col, jw * .85, step(.0, sin(id * 2.4 + st.w)) * .55 * (1. - lod * .4));
  vec2 df = vec2(fract(s * .5) - .5, f);
  float d = mtDiamond(df, vec2(.22, .3));
  col = mix(col, mtJewel(st.y + .5 + mtH(vec2(id, 3.))), mtFill(d, a) * (1. - lod));
  emit = vec3(0.);
  float gold = max(mtLine(.5 - abs(f), .04, a), mtLine(d, .02, a) * (1. - lod));
  return vec4(col, gold);
}
