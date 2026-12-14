// MECHANISM FORGE kit v0.1 — universal mechanism math + builders (Three.js passed in, no other deps).
// One master angle drives everything: positions are DERIVED, never integrated separately → no drift,
// perfect gear mesh, cheap on phones. Physics engines (planck/Rapier) only for parts that break loose.
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)); // FPS-independent lerp

// ---------- 1. DRIVE: motor with inertia (torque → ω → θ) ----------
export function makeDrive({ inertia = 4, friction = 0.6, maxOmega = 14 } = {}) {
  return {
    theta: 0, omega: 0, torque: 0, inertia, friction, maxOmega,
    step(dt) {
      const fr = this.friction * this.omega + Math.sign(this.omega) * 0.15; // viscous + coulomb
      this.omega += (this.torque - fr) / this.inertia * dt;
      this.omega = clamp(this.omega, -this.maxOmega, this.maxOmega);
      if (Math.abs(this.omega) < 0.002 && Math.abs(this.torque) < 0.16) this.omega = 0;
      this.theta += this.omega * dt;
    },
    impulse(dw) { this.omega = clamp(this.omega + dw / this.inertia, -this.maxOmega, this.maxOmega); }
  };
}

// ---------- 2. TRANSMISSION: gear / belt / shaft tree ----------
// node: {id, parent, kind:'gear'|'belt'|'crossbelt'|'shaft', teeth or radius, x, y}
// gear mesh phase: parent tooth points at child when θp=α → child gap points back (α+π).
export function solveTrain(nodes, rootTheta) {
  const byId = {};
  for (const n of nodes) byId[n.id] = n;
  for (const n of nodes) {
    if (!n.parent) { n.theta = rootTheta * (n.ratio || 1); n.omegaK = n.ratio || 1; continue; }
    const p = byId[n.parent];
    if (n.kind === 'shaft') { n.theta = p.theta + (n.phase || 0); n.omegaK = p.omegaK; }
    else if (n.kind === 'gear') {
      const a = Math.atan2(n.y - p.y, n.x - p.x), k = p.teeth / n.teeth;
      n.theta = a + Math.PI - Math.PI / n.teeth - k * (p.theta - a); n.omegaK = -k * p.omegaK;
    } else { // belts: same surface speed, crossed belt reverses
      const k = p.radius / n.radius * (n.kind === 'crossbelt' ? -1 : 1);
      n.theta = p.theta * k + (n.phase || 0); n.omegaK = k * p.omegaK;
    }
  }
  return byId;
}
// center distance for two meshing gears of same module m: (N1+N2)*m/2
export const meshDistance = (n1, n2, module) => (n1 + n2) * module / 2;

// ---------- 3. INVOLUTE GEAR OUTLINE (points, closed) ----------
export function gearOutline(teeth, module, { pressureDeg = 20, steps = 4, hole = 0 } = {}) {
  const rp = teeth * module / 2, ra = rp + module, rf = rp - 1.25 * module;
  const rb = rp * Math.cos(pressureDeg * Math.PI / 180);
  const inv = r => { const c = clamp(rb / r, -1, 1), phi = Math.acos(c); return Math.tan(phi) - phi; };
  const half = Math.PI / (2 * teeth) + inv(rp); // half tooth angle at base circle
  const pts = [];
  for (let i = 0; i < teeth; i++) {
    const c = i * TAU / teeth, r0 = Math.max(rb, rf);
    pts.push([rf, c - Math.PI / teeth * 0.95]);
    for (let s = 0; s <= steps; s++) { const r = r0 + (ra - r0) * s / steps; pts.push([r, c - half + inv(r)]); }
    for (let s = steps; s >= 0; s--) { const r = r0 + (ra - r0) * s / steps; pts.push([r, c + half - inv(r)]); }
    pts.push([rf, c + Math.PI / teeth * 0.95]);
  }
  return { pts: pts.map(([r, a]) => [r * Math.cos(a), r * Math.sin(a)]), rp, ra, rf, hole };
}
export function gearShape(THREE, teeth, module, opt = {}) {
  const g = gearOutline(teeth, module, opt), s = new THREE.Shape();
  g.pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
  const spokes = opt.spokes || 0, ri = g.rf * 0.78, hub = g.rp * 0.22;
  if (spokes) for (let k = 0; k < spokes; k++) { // window between spokes
    const a0 = k * TAU / spokes + 0.22, a1 = (k + 1) * TAU / spokes - 0.22, h = new THREE.Path();
    h.absarc(0, 0, ri, a0, a1, false); h.absarc(0, 0, hub * 1.5, a1 - 0.05, a0 + 0.05, true); s.holes.push(h);
  }
  const h = new THREE.Path(); h.absarc(0, 0, hub * 0.45, 0, TAU, true); s.holes.push(h);
  return { shape: s, ...g };
}

// ---------- 4. LINKAGES ----------
// crank-slider: crank radius r, rod length l, slide axis angle axisA, returns pin & piston
export function crankSlider(theta, r, l, axisA = 0) {
  const t = theta - axisA, px = r * Math.cos(t), py = r * Math.sin(t);
  const s = px + Math.sqrt(Math.max(l * l - py * py, 0));
  const ca = Math.cos(axisA), sa = Math.sin(axisA);
  const pin = [px * ca - py * sa, px * sa + py * ca], slide = [s * ca, s * sa];
  return { pin, slide, s, rodAngle: Math.atan2(slide[1] - pin[1], slide[0] - pin[0]) };
}
// circle-circle intersection (four-bar / knee joints). sign picks the branch.
export function circleJoin(ax, ay, ra, bx, by, rb, sign = 1) {
  const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1e-6;
  const a = (ra * ra - rb * rb + d * d) / (2 * d), h = Math.sqrt(Math.max(ra * ra - a * a, 0));
  const mx = ax + a * dx / d, my = ay + a * dy / d;
  return [mx - sign * h * dy / d, my + sign * h * dx / d];
}
// four-bar: ground A(0,0)-D(g,0), crank AB=a, coupler BC=b, rocker DC=c
export function fourBar(theta, a, b, c, g, sign = 1) {
  const B = [a * Math.cos(theta), a * Math.sin(theta)];
  const C = circleJoin(B[0], B[1], b, g, 0, c, sign);
  return { B, C, rocker: Math.atan2(C[1], C[0] - g) };
}
// cam: smooth dwell-rise-dwell-fall lift profile, phase in [0,1)
export function camLift(theta, { rise = 0.3, dwell = 0.2 } = {}) {
  const u = ((theta / TAU) % 1 + 1) % 1, ss = x => x * x * (3 - 2 * x);
  if (u < rise) return ss(u / rise);
  if (u < rise + dwell) return 1;
  if (u < 2 * rise + dwell) return 1 - ss((u - rise - dwell) / rise);
  return 0;
}
// Geneva drive: continuous input → intermittent output step (n slots), smooth inside a step
export function geneva(theta, n) {
  const u = theta / TAU * n, k = Math.floor(u), f = u - k, w = 0.42;
  const s = f < w ? 0.5 - 0.5 * Math.cos(Math.PI * f / w) : 1;
  return (k + s) * TAU / n;
}
// ratchet click detector: returns true once each time angle passes a tooth
export function makeTicker(teeth) { let last = 0; return th => { const k = Math.floor(th / TAU * teeth); const hit = k !== last; last = k; return hit; }; }

// ---------- 5. SECONDARY MOTION (things hanging / attached lag behind) ----------
export function makeSpring(k = 40, d = 6) { return { x: 0, v: 0, step(target, dt) { const a = k * (target - this.x) - d * this.v; this.v += a * dt; this.x += this.v * dt; return this.x; } }; }
// chain of n springs: each follows the previous with lag → wave travels down the chain
export function makeChain(n, k = 30, d = 5) {
  const s = Array.from({ length: n }, () => makeSpring(k, d));
  return { s, step(root, dt) { let t = root; for (const p of s) t = p.step(t, dt); return s.map(p => p.x); } };
}

// ---------- 6. STEAM / PRESSURE SYSTEM ----------
export function makeBoiler({ cap = 1, leak = 0.035, gain = 0.32 } = {}) {
  return {
    p: 0.18, heat: 0, valve: 0, cap, leak, gain,
    step(dt) {
      this.p += (this.heat * this.gain - this.p * this.leak - this.valve * 1.4 * this.p) * dt;
      this.p = clamp(this.p, 0, 1.25 * this.cap);
      return this.p;
    }
  };
}
// gauge needle: spring-damper so it overshoots and settles like a real one
export function makeNeedle(min = -2.2, max = 2.2) { const s = makeSpring(55, 7); return { s, step(v01, dt) { return min + (max - min) * s.step(clamp(v01, 0, 1.1), dt); } }; }

// ---------- 7. SPRITE STACKING (slices along any axis, one draw call) ----------
// paintSlice(ctx, i, n, size) draws slice i of n into a size×size cell (transparent outside volume)
export function makeStack(THREE, { n = 24, size = 64, depth = 1, width = 1, height = 1, axis = 'z', paintSlice, cols }) {
  cols = cols || Math.ceil(Math.sqrt(n)); const rows = Math.ceil(n / cols);
  const cv = document.createElement('canvas'); cv.width = cols * size; cv.height = rows * size;
  const cx = cv.getContext('2d');
  for (let i = 0; i < n; i++) {
    cx.save(); cx.translate((i % cols) * size, Math.floor(i / cols) * size);
    cx.beginPath(); cx.rect(0, 0, size, size); cx.clip(); paintSlice(cx, i, n, size); cx.restore();
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 2;
  const pos = [], uv = [], idx = [], e = 0.5 / size;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n - 0.5, c = i % cols, r = Math.floor(i / cols);
    const u0 = (c + e) / cols, u1 = (c + 1 - e) / cols, v1 = 1 - (r + e) / rows, v0 = 1 - (r + 1 - e) / rows;
    const w = width / 2, h = height / 2, b = pos.length / 3;
    if (axis === 'z') pos.push(-w, -h, t * depth, w, -h, t * depth, w, h, t * depth, -w, h, t * depth);
    else pos.push(-w, t * depth, h, w, t * depth, h, w, t * depth, -h, -w, t * depth, -h); // 'y' = classic top-down stack
    uv.push(u0, v0, u1, v0, u1, v1, u0, v1); idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide });
  return new THREE.Mesh(g, m);
}
// slice helper: radius of a sphere/ellipsoid slice at normalized depth t∈[-0.5,0.5]
export const sliceR = (t, R = 1) => Math.sqrt(Math.max(0, R * R - (2 * t * R) ** 2));

// ---------- 8. BELT between two pulleys (open belt), returns points; animate texture by r·θ ----------
export function beltPath(x1, y1, r1, x2, y2, r2, seg = 18) {
  const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), b = Math.acos((r1 - r2) / d);
  const pts = [];
  for (let i = 0; i <= seg; i++) { const t = a + b + (TAU - 2 * b) * i / seg; pts.push([x1 + r1 * Math.cos(t), y1 + r1 * Math.sin(t)]); }
  for (let i = 0; i <= seg; i++) { const t = a - b + 2 * b * i / seg; pts.push([x2 + r2 * Math.cos(t), y2 + r2 * Math.sin(t)]); }
  return pts;
}

// ---------- 9. CINEMATIC POST (one pass): chromatic aberration, grain, vignette, glitch ----------
export const POST_FS = `precision highp float;uniform sampler2D T;uniform float t,ab,gr,gl,vig,gd;varying vec2 v;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 u=v;float line=floor(u.y*90.);float g=step(1.-gl*.35,h(vec2(line,floor(t*14.))));
u.x+=g*(h(vec2(line,t))-.5)*.06*gl;vec2 c=u-.5;float r2=dot(c,c);vec2 o=c*r2*ab;
vec3 col=vec3(texture2D(T,u+o).r,texture2D(T,u).g,texture2D(T,u-o).b);
col*=1.-vig*r2*1.6;col=pow(max(col,0.),vec3(.4545));
float l=dot(col,vec3(.3,.59,.11));vec3 q=col*mix(vec3(.8,1.03,1.1),vec3(1.14,.97,.8),smoothstep(.12,.65,l));q=clamp(q,0.,1.);q=mix(q,q*q*(3.-2.*q),.4);col=mix(col,q,gd);col+=(h(u*vec2(913.,577.)+t)-.5)*gr;gl_FragColor=vec4(col,1.);}`; // RT is linear → encode sRGB here; gd = cinematic grade (cold teal shadows, hot orange highlights, S-curve)
export const POST_VS = `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;

// ---------- 10. RELIEF STACK: painted colour + painted HEIGHT → sprite stack with real depth ----------
// Paint a part once in world units (y up) on two canvases: colour and height (grey = height/depth).
// Slice i of n draws only the pixels whose height ≥ its level → pipes, rivets, gears stand out,
// recesses sink, edges get dark sides at an angle. One draw call per part, light from the height
// gradient in the shader (no real lights). Painting order = back to front (later shapes overwrite height).
export const rgb = (a, s = 1, al = 1) => `rgba(${a[0] * s | 0},${a[1] * s | 0},${a[2] * s | 0},${al})`;
export function reliefPainter(c, h, depth, rnd = Math.random) {
  const gz = z => { const v = Math.round(clamp(z / depth, 0, 1) * 255); return `rgb(${v},${v},${v})`; };
  const P = {
    c, h, depth, gz, rnd,
    // flat shape at height z (path = ctx => {...} builds the path in world units)
    fill(path, col, z) { c.fillStyle = col; c.beginPath(); path(c); c.fill(); h.fillStyle = gz(z); h.beginPath(); path(h); h.fill(); },
    // colour only (grime, paint, glints) — height untouched
    tint(path, col) { c.fillStyle = col; c.beginPath(); path(c); c.fill(); },
    rect(x, y, w, hh, col, z) { P.fill(k => k.rect(x, y, w, hh), col, z); },
    // bevelled plate: darker rim at z-b, face at z
    plate(x, y, w, hh, col, z, b = .06) { P.rect(x, y, w, hh, rgb(col, .45), z - b); P.rect(x + b * .6, y + b * .6, w - b * 1.2, hh - b * 1.2, rgb(col), z); },
    // cylinder seen from the side (axis vertical or horizontal): shaded across, bulging height
    cyl(x, y, w, hh, col, z0, z1, vertical = true) {
      const gc = vertical ? c.createLinearGradient(x, 0, x + w, 0) : c.createLinearGradient(0, y, 0, y + hh);
      const gh = vertical ? h.createLinearGradient(x, 0, x + w, 0) : h.createLinearGradient(0, y, 0, y + hh);
      [[0, .25, 0], [.3, .95, .8], [.45, 1.25, 1], [.7, .75, .8], [1, .22, 0]].forEach(([s, l, k]) => { gc.addColorStop(s, rgb(col, l)); gh.addColorStop(s, gz(z0 + (z1 - z0) * Math.sin(k * Math.PI / 2))); });
      c.fillStyle = gc; c.fillRect(x, y, w, hh); h.fillStyle = gh; h.fillRect(x, y, w, hh);
    },
    // dome / boss / rivet: height rises from z0 at the rim to z1 in the middle, lit from top-left
    disc(x, y, r, col, z0, z1) {
      const gc = c.createRadialGradient(x - r * .35, y + r * .35, r * .05, x, y, r);
      gc.addColorStop(0, rgb(col, 1.5)); gc.addColorStop(.5, rgb(col)); gc.addColorStop(1, rgb(col, .35));
      c.fillStyle = gc; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      const gh = h.createRadialGradient(x, y, 0, x, y, r);
      for (let k = 0; k <= 4; k++) gh.addColorStop(k / 4, gz(z0 + (z1 - z0) * Math.sqrt(1 - (k / 4) ** 2)));
      h.fillStyle = gh; h.beginPath(); h.arc(x, y, r, 0, TAU); h.fill();
    },
    rivets(pts, r, z, col = [150, 110, 70]) { for (const [x, y] of pts) P.disc(x, y, r, col, z - .02, z + r * .8); },
    // round tube along any path: concentric strokes give a semicircular height profile + shading
    tube(path, r, col, z, hi = true) {
      for (const k of [c, h]) { k.lineCap = 'round'; k.lineJoin = 'round'; }
      for (const f of [1, .82, .62, .42, .22]) {
        const e = Math.sqrt(1 - f * f) * .78 + .22;
        c.strokeStyle = rgb(col, .3 + .9 * e); c.lineWidth = 2 * r * f; c.beginPath(); path(c); c.stroke();
        h.strokeStyle = gz(z - r + r * Math.sqrt(1 - f * f) + r * .05); h.lineWidth = 2 * r * f; h.beginPath(); path(h); h.stroke();
      }
      if (hi) { c.strokeStyle = 'rgba(255,225,180,.35)'; c.lineWidth = r * .18; c.beginPath(); path(c); c.stroke(); }
    },
    // flange band across a tube at (x,y), angle a
    band(x, y, r, a, col, z) { c.save(); h.save(); for (const k of [c, h]) { k.translate(x, y); k.rotate(a); } P.cyl(-r * .35, -r * 1.25, r * .7, r * 2.5, col, z - r, z + r * .15, true); c.restore(); h.restore(); },
    // torus ring (gauge bezels, valve rims, pipe loops)
    ring(x, y, R, r, col, z) { P.tube(k => k.arc(x, y, R, 0, TAU), r, col, z); },
    // rust drips, dark streaks, verdigris — colour only
    grime(x, y, w, hh, n = 40) {
      for (let i = 0; i < n; i++) {
        const gx = x + rnd() * w, gy = y + rnd() * hh, len = .1 + rnd() * hh * .4, kind = rnd();
        c.fillStyle = kind < .5 ? `rgba(${60 + rnd() * 50 | 0},${22 + rnd() * 18 | 0},8,${.15 + rnd() * .3})` : kind < .85 ? `rgba(0,0,0,${.15 + rnd() * .3})` : `rgba(60,110,80,${.1 + rnd() * .15})`;
        c.fillRect(gx, gy - len, .02 + rnd() * .05, len);
      }
    }
  };
  return P;
}
// Build the stack. light = shared uniforms {tint, fireC, fireP} so ONE update per frame relights every part.
export const RELIEF_VS = `attribute float lv;varying vec2 v;varying float l;varying vec3 wp,ax,ay;
void main(){v=uv;l=lv;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;ax=normalize(mat3(modelMatrix)*vec3(1,0,0));ay=normalize(mat3(modelMatrix)*vec3(0,1,0));gl_Position=projectionMatrix*viewMatrix*w;}`;
export const RELIEF_FS = `uniform sampler2D C,H;uniform vec2 px;uniform float nk,st,bk;uniform vec3 tint,fireC,fireP;varying vec2 v;varying float l;varying vec3 wp,ax,ay;
void main(){float h=texture2D(H,v).r;if(h<.004||h<l)discard;
float hx=texture2D(H,v+vec2(px.x,0.)).r-texture2D(H,v-vec2(px.x,0.)).r,hy=texture2D(H,v+vec2(0.,px.y)).r-texture2D(H,v-vec2(0.,px.y)).r;
vec3 q=normalize(vec3(-hx*nk,-hy*nk,1.));vec3 n=normalize(ax*q.x+ay*q.y+cross(ax,ay)*q.z);
vec4 tc=texture2D(C,v);vec3 c=bk>.5?tc.rgb*tc.rgb:tc.rgb;float wet=bk>.5?tc.a:.25;float top=smoothstep(h-2.2*st,h-.4*st,l);
float key=max(dot(n,vec3(-.45,.55,.7)),0.);vec3 fd=fireP-wp;float fl=dot(fd,fd);vec3 fn=fd*inversesqrt(fl);float fk=max(dot(n,fn),0.)/(1.+fl*.05);
float sp=pow(key,10.+34.*wet)*(.12+1.5*wet)*top;float fs=pow(max(dot(n,normalize(fn+vec3(0.,.2,1.))),0.),18.+30.*wet)*wet*top/(1.+fl*.03);
vec3 col=c*(.16+.95*key)*mix(.26,1.,top)+c*fireC*fk*3.+vec3(1.,.84,.62)*sp*(.25+c.r+c.g)+fireC*fs*1.6;
col+=c*vec3(.05,.19,.17)*max(n.x,0.)+c*vec3(.02,.06,.06);gl_FragColor=vec4(col*tint,1.);}`;
export function makeRelief(THREE, { w, h, ppu = 80, n = 12, depth = 1, paint, light, rnd }) {
  const cw = Math.ceil(w * ppu), ch = Math.ceil(h * ppu), mk = () => { const k = document.createElement('canvas'); k.width = cw; k.height = ch; return k; };
  const C = mk(), H = mk(), c = C.getContext('2d'), hc = H.getContext('2d');
  for (const k of [c, hc]) k.setTransform(ppu, 0, 0, -ppu, cw / 2, ch / 2); // world units, origin at centre, y up
  paint(reliefPainter(c, hc, depth, rnd));
  const tc = new THREE.CanvasTexture(C); tc.colorSpace = THREE.SRGBColorSpace; tc.anisotropy = 2;
  const th = new THREE.CanvasTexture(H); th.minFilter = THREE.LinearFilter; th.generateMipmaps = false;
  const pos = [], uv = [], lv = [], idx = [];
  for (let i = n - 1; i >= 0; i--) { // top slice first → early depth rejects the slices under it
    const L = n > 1 ? i / (n - 1) : 0, z = L * depth, b = pos.length / 3;
    pos.push(-w / 2, -h / 2, z, w / 2, -h / 2, z, w / 2, h / 2, z, -w / 2, h / 2, z); uv.push(0, 0, 1, 0, 1, 1, 0, 1); lv.push(L, L, L, L);
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('lv', new THREE.Float32BufferAttribute(lv, 1)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({ vertexShader: RELIEF_VS, fragmentShader: RELIEF_FS, uniforms: {
    C: { value: tc }, H: { value: th }, bk: { value: 0 }, px: { value: new THREE.Vector2(1 / cw, 1 / ch) }, nk: { value: depth * ppu / 2 }, st: { value: 1 / Math.max(1, n - 1) },
    tint: light.tint, fireC: light.fireC, fireP: light.fireP } });
  const mesh = new THREE.Mesh(g, m); mesh.userData.canvases = { C, H }; mesh.userData.size = { w, h, cw, ch }; return mesh;
}

// ---------- 11. WEATHERING BAKE: seven dirt layers, painted ON THE GPU ONCE per part ----------
// rust → (verdigris on copper) → dirt → soot → oil → damage → organic stains → wet gloss (alpha).
// Masks come from the part's own HEIGHT map: crevices (cavity), shelves above (ledge → drips & shadow),
// convex edges (worn bare metal). Noise is in the part's world units, so it never swims or shimmers.
// Result replaces the colour texture (sqrt-encoded, mipmapped); RELIEF_FS reads gloss from alpha.
// Frame cost after the bake: zero (one texture fetch, as before).
export const NOISE_GL = `float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}`;
export const WEATHER_FS = `precision highp float;uniform sampler2D C,H;uniform vec2 sz,wo;uniform float sd,k,ks;varying vec2 v;${NOISE_GL}
float hh(vec2 o){return texture2D(H,v+o/sz).r;}
void main(){vec3 c=texture2D(C,v).rgb;float h=hh(vec2(0));vec2 p=(v-.5)*sz+wo+sd;
float lum=dot(c,vec3(.3,.59,.11)),gr=c.g/(c.r+.002);
float metal=(1.-smoothstep(.2,.42,lum)*(1.-smoothstep(.08,.2,c.r-c.b)))*step(.004,h);
float cu=smoothstep(.13,.19,gr)*(1.-smoothstep(.36,.48,gr))*step(.02,c.r);
float ao=0.,cv=0.,led=0.;for(int i=0;i<8;i++){float a=float(i)*.785;vec2 d=vec2(cos(a),sin(a));ao+=max(hh(d*.2)-h,0.);cv+=hh(d*.05)-h;}
ao/=8.;cv/=8.;for(int i=1;i<7;i++){float f=float(i);led=max(led,(hh(vec2(0.,f*.07))-h)*(1.-f/7.));}
float n1=fb(p*1.5),n2=fb(p*4.7+3.),n3=vn(p*21.),st=vn(vec2(p.x*15.,p.y*.6));
float r=smoothstep(.5,.8,n1*.6+n2*.45+ao*3.+led*1.6+st*.3-.15)*metal*k;
c=mix(c,mix(vec3(.07,.02,.006),vec3(.34,.095,.022),n2)*mix(.55,1.25,n3)*clamp(lum*14.+.2,.2,1.),r*.85);
float vg=cu*smoothstep(.55,.9,n2*.6+ao*4.+st*.4+cv*2.)*k;c=mix(c,vec3(.035,.17,.12)*mix(.6,1.3,n3)*clamp(lum*14.+.2,.2,1.),vg*.85);
float dt=clamp(ao*6.+led*3.+cv*3.+(.5-n1)*.7,0.,1.)*k;c*=1.-dt*.6;c=mix(c,vec3(.025,.02,.014),dt*.25);
float so=smoothstep(.48,.82,fb(p*.6+9.))*k*ks;c*=1.-so*.65;
float oil=smoothstep(.7,.88,st)*smoothstep(.35,.65,vn(vec2(p.x*3.,p.y*1.3+st*2.)))*metal;oil=max(oil,smoothstep(.12,.35,led)*step(.55,n2)*.7*metal);c=mix(c,vec3(.02,.014,.008),oil*.75*k);
float sc=(1.-smoothstep(0.,.04,abs(vn(vec2(p.x*6.+p.y*2.,p.y*1.6-p.x*.4))-.5)))*step(.6,vn(p*2.3+5.))*metal;c=mix(c,c*1.7+vec3(.07,.05,.035),sc*.55*k);
float ed=clamp(-cv*9.,0.,1.)*metal;c+=ed*vec3(.1,.07,.045)*k;
float ch=smoothstep(.78,.84,vn(p*7.+11.))*metal;c=mix(c,vec3(.1,.045,.02),ch*.7*k);
float bl=smoothstep(.8,.93,vn(vec2(p.x*11.+4.,p.y*.45)))*smoothstep(.5,.72,vn(p*1.1+21.));c=mix(c,vec3(.12,.006,.004),bl*.8*k);
float wet=clamp(oil*.95+bl*.7+smoothstep(.55,.8,fb(p*2.2+40.))*.5+dt*.15+(1.-metal)*.25,0.,1.);
gl_FragColor=vec4(sqrt(max(c,0.)),wet);}`;
let WQ = null;
// one-time GPU bake of a fullscreen fragment shader into a texture (weathering, walls, floors)
export function bakeTexture(THREE, R, fs, w, h, uniforms = {}, mip = true) {
  if (!WQ) { WQ = { s: new THREE.Scene(), c: new THREE.Camera(), q: new THREE.Mesh(new THREE.PlaneGeometry(2, 2)) }; WQ.q.frustumCulled = false; WQ.s.add(WQ.q); }
  const rt = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: mip, minFilter: mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter });
  WQ.q.material = new THREE.ShaderMaterial({ vertexShader: POST_VS, fragmentShader: fs, uniforms, blending: THREE.NoBlending, depthTest: false, depthWrite: false });
  const prev = R.getRenderTarget(); R.setRenderTarget(rt); R.render(WQ.s, WQ.c); R.setRenderTarget(prev); WQ.q.material.dispose();
  return rt.texture;
}
// weather a relief part: k = amount (0 clean … 1 full), ks = soot, wo = its world position (keeps noise continuous)
export function weather(THREE, R, mesh, { k = 1, ks = 1, wo = [0, 0], seed = 0 } = {}) {
  const u = mesh.material.uniforms, { w, h, cw, ch } = mesh.userData.size, old = u.C.value;
  u.C.value = bakeTexture(THREE, R, WEATHER_FS, cw, ch, { C: { value: old }, H: u.H, sz: { value: new THREE.Vector2(w, h) }, wo: { value: new THREE.Vector2(wo[0], wo[1]) }, sd: { value: seed }, k: { value: k }, ks: { value: ks } });
  old.dispose(); u.bk.value = 1; return mesh;
}
