// «Кукольная машина» — demo of MECHANISM FORGE: 3D mechanism + sprite-stacked doll parts + 2.5D parallax world.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.min.js';
import * as K from '../../kit/mechanism-kit.mjs';
import * as ART from './art.mjs';
{
const { TAU, clamp, damp } = K;
const Q = { low: false };
try { Q.low = localStorage.getItem('mf-low') === '1'; } catch (e) {}
const R = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
R.setClearColor(0x05100d); document.body.prepend(R.domElement);
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x0a1a16, 18, 42);
const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
const rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: true });
const post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  vertexShader: K.POST_VS, fragmentShader: K.POST_FS, depthTest: false,
  uniforms: { T: { value: rt.texture }, t: { value: 0 }, ab: { value: .012 }, gr: { value: .06 }, gl: { value: 0 }, vig: { value: .9 } } }));
const postScene = new THREE.Scene(), postCam = new THREE.Camera(); postScene.add(post);

// ---------- procedural textures ----------
const cnv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function matcap(dark, mid, hi) {
  return tex(cnv(128, 128, (x, w) => {
    let g = x.createRadialGradient(46, 40, 4, 64, 64, 64); g.addColorStop(0, hi); g.addColorStop(.35, mid); g.addColorStop(.85, dark); g.addColorStop(1, '#050302');
    x.fillStyle = g; x.fillRect(0, 0, w, w);
    g = x.createRadialGradient(84, 96, 2, 84, 96, 40); g.addColorStop(0, 'rgba(90,200,170,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); // green bounce from the wall
  }));
}
const MC = { cu: matcap('#3a1808', '#a8542a', '#ffd2a0'), br: matcap('#2e220c', '#9a7a3a', '#fff0b8'), fe: matcap('#0b0d0c', '#3c3a34', '#a8a090'), rd: matcap('#2a0404', '#8e1a12', '#ff8f70') };
const lightTint = new THREE.Color(1, 1, 1);
const mats = [];
const M = (k, extra = {}) => { const m = new THREE.MeshMatcapMaterial({ matcap: MC[k], ...extra }); mats.push(m); return m; };
const mCu = M('cu'), mBr = M('br'), mFe = M('fe'), mRd = M('rd');

// ---------- helpers ----------
const add = (o, x = 0, y = 0, z = 0, p = scene) => { o.position.set(x, y, z); p.add(o); return o; };
const box = (w, h, d, m, x, y, z, p) => add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), x, y, z, p);
const cylZ = (r, h, m, x, y, z, p, seg = 20) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m); o.rotation.x = Math.PI / 2; return add(o, x, y, z, p); };
const cylY = (r, h, m, x, y, z, p, seg = 20) => add(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), m), x, y, z, p);
function pipe(pts, r, m) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .1); return add(new THREE.Mesh(new THREE.TubeGeometry(c, pts.length * 10, r, 8), m)); }
function halo(color, size) {
  const t = tex(cnv(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }));
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  s.scale.setScalar(size); return s;
}

// ---------- 2.5D WORLD: wall, arch, chains, floor, fog ----------
const wall = add(new THREE.Mesh(new THREE.PlaneGeometry(40, 26), new THREE.MeshBasicMaterial({ map: tex(cnv(512, 512, (x, w) => {
  x.fillStyle = '#0c2a23'; x.fillRect(0, 0, w, w);
  for (let j = 0; j < 22; j++) for (let i = 0; i < 16; i++) { const v = 26 + rnd() * 18; x.fillStyle = `rgb(${v * .45 | 0},${v * 1.5 | 0},${v * 1.25 | 0})`; x.fillRect(i * 32 + (j % 2) * 16 + 1, j * 24 + 1, 30, 22); }
  for (let i = 0; i < 120; i++) { x.fillStyle = `rgba(0,0,0,${rnd() * .35})`; x.fillRect(rnd() * w, rnd() * w * .5, 2 + rnd() * 3, 30 + rnd() * 160); } // drips
  const g = x.createLinearGradient(0, 0, 0, w); g.addColorStop(0, 'rgba(0,0,0,.65)'); g.addColorStop(.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); x.fillStyle = g; x.fillRect(0, 0, w, w);
})) })), 0, 9, -4.5);
const arch = add(new THREE.Mesh(new THREE.PlaneGeometry(9, 16), new THREE.MeshBasicMaterial({ transparent: true, map: tex(cnv(256, 456, (x, w, h) => {
  x.strokeStyle = '#1d3d35'; x.lineWidth = 26; x.beginPath(); x.moveTo(40, h); x.lineTo(40, 170); x.arc(128, 170, 88, Math.PI, 0); x.lineTo(216, h); x.stroke();
  x.strokeStyle = '#2f5a4e'; x.lineWidth = 3; for (let k = 0; k < 9; k++) { const a = Math.PI + k * Math.PI / 8; x.beginPath(); x.moveTo(128 + 75 * Math.cos(a), 170 + 75 * Math.sin(a)); x.lineTo(128 + 101 * Math.cos(a), 170 + 101 * Math.sin(a)); x.stroke(); }
  const g = x.createLinearGradient(0, 180, 0, h); g.addColorStop(0, 'rgba(60,110,95,.35)'); g.addColorStop(1, 'rgba(20,40,35,0)'); x.fillStyle = g; x.fillRect(58, 180, 140, h);
})) })), 7.5, 8.5, -3.6);
const chains = [];
for (let i = 0; i < 6; i++) {
  const c = add(new THREE.Mesh(new THREE.PlaneGeometry(.22, 9), new THREE.MeshBasicMaterial({ transparent: true, map: tex(cnv(16, 256, (x) => { x.strokeStyle = '#26302c'; x.lineWidth = 3; for (let j = 0; j < 22; j++) { x.beginPath(); x.ellipse(8, 6 + j * 11.5, j % 2 ? 2 : 5, 6, 0, 0, TAU); x.stroke(); } })) })), -8 + i * 3.4 + rnd(), 15 - rnd() * 2, -2.6 + rnd() * 1.5);
  c.userData.ph = rnd() * 9; chains.push(c);
}
const floor = add(new THREE.Mesh(new THREE.PlaneGeometry(40, 20), new THREE.MeshBasicMaterial({ map: tex(cnv(256, 256, (x, w) => {
  const g = x.createRadialGradient(128, 40, 10, 128, 40, 200); g.addColorStop(0, '#2a2016'); g.addColorStop(.4, '#0f1a16'); g.addColorStop(1, '#030706'); x.fillStyle = g; x.fillRect(0, 0, w, w);
  for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(120,170,150,${rnd() * .12})`; x.fillRect(rnd() * w, rnd() * w, 10 + rnd() * 40, 1.5); } // wet streaks
})) })), 0, 0, 3); floor.rotation.x = -Math.PI / 2;
const fogMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, a: { value: .3 }, c: { value: new THREE.Color(0x6fa598) } },
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 v;uniform float t,a;uniform vec3 c;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  void main(){vec2 p=v*vec2(5.,2.);float f=n(p+vec2(t*.05,0.))*.6+n(p*2.1-vec2(t*.09,t*.02))*.4;float e=smoothstep(0.,.25,v.y)*smoothstep(1.,.45,v.y)*smoothstep(0.,.15,v.x)*smoothstep(1.,.85,v.x);gl_FragColor=vec4(c,f*e*a);}` });
const fogs = [add(new THREE.Mesh(new THREE.PlaneGeometry(30, 7), fogMat), 0, 1.4, 3.2), add(new THREE.Mesh(new THREE.PlaneGeometry(36, 10), fogMat.clone()), 0, 6, -2.2)];
fogs[1].material.uniforms.a.value = .18;

// ---------- MACHINE: one big RELIEF STACK (painted colour + height) + moving relief/sprite stacks + thin 3D rods ----------
// Every static part is painted once (ART.paintBody) and becomes ONE stack of slices; height carves pipes, rivets, recesses.
// One shared light {tint, fireC, fireP} relights every relief part per frame: fire flicker, danger red.
const mach = new THREE.Group(); scene.add(mach);
const LIGHT = { tint: { value: new THREE.Color(1, 1, 1) }, fireC: { value: new THREE.Color(1, .5, .2) }, fireP: { value: new THREE.Vector3(-.15, 1.9, 1.3) } };
const slices = n => Math.max(3, Math.round(n * (Q.low ? .6 : 1)));
const relief = (o, x, y, z, p = mach) => add(K.makeRelief(THREE, { ppu: 80, ...o, n: slices(o.n), light: LIGHT, rnd }), x, y, z, p);
const body = relief({ w: 10.4, h: 13.2, ppu: Q.low ? 56 : 72, n: 10, depth: 1.2, paint: P => { P.c.translate(0, -6.9); P.h.translate(0, -6.9); ART.paintBody(P); } }, 0, 6.9, 0);
relief({ w: 12, h: 1.6, ppu: 40, n: 5, depth: .7, paint: P => ART.paintBeam(P, 12) }, 0, 13.45, -.8);
// furnace: fire plane sits on the firebox floor, the painted grate bars stand in front of it
const fireMat = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, k: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 v;uniform float t,k;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  void main(){float f=n(vec2(v.x*6.,v.y*3.-t*2.2))*.7+n(vec2(v.x*13.,v.y*6.-t*3.7))*.3;float fl=clamp((1.-v.y)*1.3*f*k,0.,1.);
  vec3 c=mix(vec3(.5,.05,0.),vec3(1.,.62,.18),fl);c=mix(c,vec3(1.,.95,.7),smoothstep(.75,1.,fl));gl_FragColor=vec4(c*fl*1.4,1.);}` });
add(new THREE.Mesh(new THREE.PlaneGeometry(1.62, .76), fireMat), -.15, 1.89, .06, mach);
const fireHalo = add(halo(0xff7a26, 3.2), -.15, 1.9, .9, mach);
// transmission tree (ONE master angle → everything): the player spins the flywheel; a belt drives the pulley, gears follow
const MOD = .075;
const meet = (a, na, b, nb, n, s) => { // centre of a gear (n teeth) meshing both a and b, side s = ±1
  const ra = K.meshDistance(na, n, MOD), rb = K.meshDistance(nb, n, MOD), dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), q = (ra * ra - rb * rb + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, ra * ra - q * q));
  return [a.x + (q * dx - s * hh * dy) / d, a.y + (q * dy + s * hh * dx) / d]; };
const FW = { id: 'fw', radius: .45, x: 2.8, y: 8.6 };
const PUL = { id: 'pul', parent: 'fw', kind: 'belt', radius: .32, x: -.35, y: 8.25 };
const G0 = { id: 'g0', parent: 'pul', kind: 'shaft', teeth: 12, x: PUL.x, y: PUL.y };
const GB = { id: 'gb', teeth: 22, x: -2.12, y: 8.97 };
const GI = { id: 'gi', parent: 'g0', kind: 'gear', teeth: 14 }; [GI.x, GI.y] = meet(G0, 12, GB, 22, 14, 1);
Object.assign(GB, { parent: 'gi', kind: 'gear' });
const GC = { id: 'gc', parent: 'gb', kind: 'gear', teeth: 14 }; { const a = Math.atan2(7.64 - GB.y, -2.36 - GB.x), d = K.meshDistance(22, 14, MOD); GC.x = GB.x + d * Math.cos(a); GC.y = GB.y + d * Math.sin(a); }
const CR = { id: 'crank', parent: 'fw', kind: 'shaft', x: -.4, y: 3.55 };
const train = [FW, PUL, G0, GI, GB, GC, CR];
const gearMesh = {};
for (const [g, col, sp, z] of [[G0, ART.COL.brs, 0, .62], [GI, ART.COL.cop, 0, .55], [GB, ART.COL.cop, 5, .62], [GC, ART.COL.brs, 0, .55]]) {
  const s = g.teeth * MOD + .4; gearMesh[g.id] = relief({ w: s, h: s, ppu: 90, n: 4, depth: .35, paint: P => ART.paintGear(P, g.teeth, MOD, col, sp) }, g.x, g.y, z);
}
const pul = relief({ w: .8, h: .8, ppu: 90, n: 4, depth: .3, paint: P => ART.paintPulley(P, .34) }, PUL.x, PUL.y, .95);
// flywheel: a relief stack (spokes, rim, rivets) + additive blur disc that fades in with speed
const fw = add(new THREE.Group(), FW.x, FW.y, .3, mach);
const fwHit = add(new THREE.Mesh(new THREE.CircleGeometry(1.7, 20), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })), 0, 0, 1, fw); // big invisible touch target
relief({ w: 3.1, h: 3.1, n: 8, depth: .9, paint: P => ART.paintFlywheel(P, 1.45) }, 0, 0, 0, fw);
const ecc = relief({ w: .6, h: .6, ppu: 90, n: 3, depth: .25, paint: P => ART.paintEccentric(P, .26) }, 0, .55, .95, fw);
const blur = add(new THREE.Mesh(new THREE.RingGeometry(.35, 1.5, 40), new THREE.MeshBasicMaterial({ color: 0x8a6040, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })), 0, 0, 1.0, fw);
const beltPts = K.beltPath(PUL.x, PUL.y, .34, FW.x, FW.y, .47, 14).map(([x, y]) => new THREE.Vector3(x, y, 1.22));
const beltTex = tex(cnv(64, 8, (x) => { x.fillStyle = '#2a1a10'; x.fillRect(0, 0, 64, 8); x.fillStyle = '#5a3a22'; for (let j = 0; j < 8; j++) x.fillRect(j * 8, 0, 3, 8); }));
beltTex.wrapS = beltTex.wrapT = THREE.RepeatWrapping; beltTex.repeat.set(24, 1);
add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(beltPts, true), 90, .05, 5, true), new THREE.MeshMatcapMaterial({ matcap: MC.fe, map: beltTex })), 0, 0, 0, mach);
add(new THREE.Mesh(new THREE.CylinderGeometry(.47, .47, .14, 18), mBr), FW.x, FW.y, 1.22, mach).rotation.x = Math.PI / 2;
// crankshaft window: boxer engine, crank-slider pistons (3D matcap inside the painted recess)
const crankDisc = cylZ(.34, .12, mFe, CR.x, CR.y, .3, mach, 16);
const crankPin = cylZ(.06, .34, mBr, 0, 0, .42, mach, 8);
const pistons = [];
for (const side of [0, Math.PI]) {
  const housing = cylY(.26, .6, mBr, CR.x + (side ? -1.38 : 1.38), CR.y, .45, mach, 14); housing.rotation.z = Math.PI / 2;
  const rod = box(.8, .07, .05, mCu, 0, CR.y, .5, mach), head = box(.3, .38, .38, mFe, 0, CR.y, .45, mach);
  pistons.push({ side, rod, head });
}
for (let i = 0; i < 4; i++) cylZ(.11, .5, mBr, CR.x - 1.05 + i * .7, 2.98, .3, mach, 10); // cam followers along the shaft
const cams = [-1.05, -.35, .35, 1.05].map(x => box(.12, .2, .1, mCu, CR.x + x, 3.1, .58, mach));
// hand rack on a cam, three sprite-stacked doll hands on lagging springs
const rack = add(new THREE.Group(), 0, 5.9, .3, mach); box(2.1, .09, .1, mBr, 0, 0, 0, rack);
function handSlice(c, i, n, s) {
  const t = (i + .5) / n - .5, k = .78 + .22 * Math.sqrt(1 - (2 * t) ** 2), l = 1 - Math.abs(t) * .9;
  c.translate(s / 2, 4); c.scale(k, 1); c.translate(-s / 2, 0);
  c.fillStyle = `rgb(${200 * l | 0},${178 * l | 0},${150 * l | 0})`; c.strokeStyle = c.fillStyle; c.lineCap = 'round';
  c.fillStyle = '#4a3a2c'; c.fillRect(s * .36, 0, s * .28, s * .16); c.fillStyle = `rgb(${200 * l | 0},${178 * l | 0},${150 * l | 0})`;
  c.beginPath(); c.roundRect(s * .3, s * .14, s * .4, s * .34, 8); c.fill(); c.lineWidth = s * .075;
  [[.34, .78], [.45, .86], [.56, .84], [.66, .74]].forEach(([fx, fy]) => { c.beginPath(); c.moveTo(s * fx, s * .44); c.lineTo(s * fx, s * fy); c.stroke(); });
  c.beginPath(); c.moveTo(s * .7, s * .3); c.lineTo(s * .8, s * .5); c.stroke();
  if (Math.abs(t) < .3) { c.fillStyle = 'rgba(90,10,10,.8)'; c.fillRect(s * .44, s * .8, s * .05, s * .08); }
}
const hands = [-.65, 0, .65].map((x, i) => {
  const piv = add(new THREE.Group(), x, -.05, 0, rack);
  box(.03, .36, .03, mFe, 0, -.18, 0, piv);
  const h = K.makeStack(THREE, { n: 8, size: 64, width: .6, height: .6, depth: .16, paintSlice: handSlice }); add(h, 0, -.64, 0, piv);
  return { piv, spring: K.makeSpring(26 + i * 6, 2.6), ph: i * .9 };
});
// vacuum tubes are painted; their filaments glow additively and pulse with pressure
const tubes = [-.5, .05, .6].map(x => ({ h: add(halo(0xff8a3a, 1.1), x, 7.3, .65, mach), ph: rnd() * 9 }));
// cage: legs (sprite stacks) behind painted bars, hung on a plunger driven from the flywheel eccentric
const plunger = box(.08, 1.2, .08, mFe, FW.x, 0, .42, mach), hanger = box(.8, .07, .08, mBr, FW.x, 0, .42, mach);
const conrod = box(1, .09, .06, mCu, 0, 0, 1.28, mach), cross = box(.3, .24, .24, mBr, FW.x, 0, 1.15, mach);
function limbSlice(foot) {
  return (c, i, n, s) => {
    const t = (i + .5) / n - .5, k = Math.sqrt(1 - (2 * t) ** 2) * .5 + .5, l = .55 + .45 * k;
    c.translate(s / 2, 0); c.scale(k, 1); c.translate(-s / 2, 0); c.fillStyle = `rgb(${214 * l | 0},${186 * l | 0},${160 * l | 0})`;
    c.beginPath(); c.roundRect(s * .36, s * .04, s * .28, s * .82, s * .12); c.fill();
    if (foot) { c.beginPath(); c.ellipse(s * .56, s * .9, s * .16, s * .08, 0, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(60,30,20,.7)'; c.beginPath(); c.arc(s * .5, s * .06, s * .1, 0, TAU); c.fill();
    if (Math.abs(t) < .3) { c.strokeStyle = 'rgba(70,15,10,.8)'; c.lineWidth = 2; for (let j = 0; j < 4; j++) { c.beginPath(); c.moveTo(s * .42, s * (.3 + j * .08)); c.lineTo(s * .58, s * (.33 + j * .08)); c.stroke(); } }
  };
}
const legs = [-.24, .24].map((x, i) => {
  const hip = add(new THREE.Group(), x, 0, 0, hanger);
  const th = K.makeStack(THREE, { n: 10, size: 64, width: .5, height: .9, depth: .3, paintSlice: limbSlice(false) }); add(th, 0, -.45, 0, hip);
  const knee = add(new THREE.Group(), 0, -.86, 0, hip);
  const sh = K.makeStack(THREE, { n: 10, size: 64, width: .5, height: .95, depth: .28, paintSlice: limbSlice(true) }); add(sh, 0, -.47, 0, knee);
  return { hip, knee, s1: K.makeSpring(30, 3), s2: K.makeSpring(42, 2.4), ph: i * 1.3 };
});
// dangling arm on a chain from the beam (left), sways on a spring and twitches with the machine
const armPiv = add(new THREE.Group(), -4.62, 13.1, .25, mach);
relief({ w: .4, h: 3.2, ppu: 50, n: 3, depth: .2, paint: P => ART.paintChain(P, 3.1) }, 0, -1.55, 0, armPiv);
const arm = add(new THREE.Group(), 0, -3.05, .05, armPiv);
add(K.makeStack(THREE, { n: 10, size: 64, width: .5, height: 1.0, depth: .3, paintSlice: limbSlice(false) }), 0, -.5, 0, arm);
const fore = add(new THREE.Group(), 0, -.95, 0, arm);
add(K.makeStack(THREE, { n: 10, size: 64, width: .5, height: .7, depth: .26, paintSlice: handSlice }), 0, -.32, 0, fore);
const armS = [K.makeSpring(14, 1.6), K.makeSpring(30, 2.2)];
// gauge needles over painted faces (spring-damped, overshoot like real ones)
function needle(x, y, r, z) {
  const g = add(new THREE.Group(), x, y, z, mach); box(Math.max(.025, r * .07), r * .82, .015, mRd, 0, r * .36, 0, g); cylZ(r * .12, .04, mBr, 0, 0, .01, g, 8);
  return { nd: g, n: K.makeNeedle(Math.PI * .75, -Math.PI * .75) };
}
const gP = needle(2.1, 10.72, .58, 1.0), gS = needle(-2.55, 10.22, .27, .82), gT = needle(-1.32, 7.08, .3, .68);
const gX = [[.12, 9.35, .3, .8], [3.4, 11.75, .3, .86], [-2.98, 9.72, .2, .82], [-2.1, 11.95, .24, .82]].map(([x, y, r, z], i) => ({ ...needle(x, y, r, z), ph: i * 1.7 }));
// red valve wheel (interactive relief, spins open)
const valve = relief({ w: 1.4, h: 1.4, ppu: 90, n: 4, depth: .3, paint: P => ART.valveWheel(P, 0, 0, .58, .25) }, .85, 9.85, .72);
const chimney = new THREE.Vector3(2.12, 13.3, .6);
// jars: sprite-stacked eyeballs float in painted liquid, warm/green glow in front reads as glass
const eyeSlice = (c, i, n, s) => { const t = (i + .5) / n - .5, r = K.sliceR(t, s * .46), l = .5 + .5 * (t + .5);
  c.fillStyle = `rgb(${230 * l | 0},${222 * l | 0},${205 * l | 0})`; c.beginPath(); c.arc(s / 2, s / 2, r, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(150,20,20,.5)'; c.lineWidth = 1; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(s / 2 + r * Math.cos(k * 1.3), s / 2 + r * Math.sin(k * 1.3)); c.lineTo(s / 2, s / 2); c.stroke(); }
  if (t > .25) { c.fillStyle = '#6a4a10'; c.beginPath(); c.arc(s / 2, s / 2, s * .2, 0, TAU); c.fill(); c.fillStyle = '#080404'; c.beginPath(); c.arc(s / 2, s / 2, s * .09, 0, TAU); c.fill(); } };
const eyeballs = [], jarGlow = [];
for (const [jx, jy, h, n, col] of [[-3.42, 8.4, 1.6, 3, 0xff9a30], [-3.42, 5.55, 1.1, 2, 0x9ac050]]) {
  for (let k = 0; k < n; k++) { const e = K.makeStack(THREE, { n: 8, size: 48, width: .34, height: .34, depth: .3, paintSlice: eyeSlice }); add(e, jx - .2 + k * .2, jy - h / 2 + .32 + (k % 2) * .3, .3, mach); e.userData = { ph: rnd() * 9, y0: e.position.y }; eyeballs.push(e); }
  const g = add(halo(col, h * 1.3), jx, jy, .62, mach); g.material.opacity = .35; jarGlow.push(g);
}
// ---------- DOLL HEAD: sprite stack along Z + 3D eyes ----------
const face = cnv(256, 256, (c, w) => ART.paintFace(c, w, rnd));
const head = add(new THREE.Group(), -1.3, 10.65, .55, mach);
const headStack = K.makeStack(THREE, { n: slices(24), size: 128, width: 2.3, height: 2.4, depth: 1.4, paintSlice: (c, i, n, s) => {
  const t = (i + .5) / n - .5, k = Math.sqrt(Math.max(0, 1 - (2 * t) ** 2)), l = .35 + .65 * (t + .5);
  c.save(); c.beginPath(); c.ellipse(s / 2, s / 2, s * .47 * k, s * .5 * k, 0, 0, TAU); c.clip();
  c.drawImage(face, 0, 0, s, s); c.fillStyle = `rgba(0,0,0,${1 - l})`; c.fillRect(0, 0, s, s); c.restore();
  if (t > -.05) { c.globalCompositeOperation = 'destination-out'; for (const [x, r] of [[.34, .1], [.67, .09]]) { c.beginPath(); c.ellipse(s * x, s * .48, s * r, s * r * .82, 0, 0, TAU); c.fill(); } c.globalCompositeOperation = 'source-over'; }
} });
head.add(headStack);
const eyeTex = tex(cnv(128, 64, (c) => { c.fillStyle = '#e6ddc8'; c.fillRect(0, 0, 128, 64); const g = c.createRadialGradient(32, 32, 2, 32, 32, 16); g.addColorStop(0, '#000'); g.addColorStop(.35, '#000'); g.addColorStop(.4, '#ffb030'); g.addColorStop(1, '#7a3a08'); c.fillStyle = g; c.beginPath(); c.arc(32, 32, 16, 0, TAU); c.fill(); })); // iris at u=.25 → faces +z
const eyeMat = new THREE.MeshBasicMaterial({ map: eyeTex, color: 0xffffff });
const EX = [-.37, .39];
const eyes = EX.map(x => add(new THREE.Mesh(new THREE.SphereGeometry(.21, 16, 12), eyeMat), x, .05, .22, head));
const lids = EX.map(x => add(new THREE.Mesh(new THREE.SphereGeometry(.225, 14, 8, 0, TAU, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xb8a284 })), x, .05, .22, head));
const eyeHalos = EX.map(x => add(halo(0xffa030, .6), x, .05, .45, head));
// produced dolls (small sprite stacks that drop from the chute)
const dollSlice = (c, i, n, s) => { const t = (i + .5) / n - .5, k = Math.sqrt(1 - (2 * t) ** 2) * .4 + .6, l = .5 + .5 * (t + .5);
  c.translate(s / 2, 0); c.scale(k, 1); c.translate(-s / 2, 0); c.fillStyle = `rgb(${220 * l | 0},${196 * l | 0},${170 * l | 0})`;
  c.beginPath(); c.arc(s * .5, s * .22, s * .18, 0, TAU); c.fill(); c.fillStyle = `rgb(${90 * l | 0},${30 * l | 0},${34 * l | 0})`; c.beginPath(); c.moveTo(s * .3, s * .4); c.lineTo(s * .7, s * .4); c.lineTo(s * .78, s * .82); c.lineTo(s * .22, s * .82); c.fill();
  c.fillStyle = `rgb(${220 * l | 0},${196 * l | 0},${170 * l | 0})`; c.fillRect(s * .36, s * .82, s * .09, s * .16); c.fillRect(s * .55, s * .82, s * .09, s * .16);
  if (t > .2) { c.fillStyle = '#100808'; c.fillRect(s * .42, s * .2, s * .05, s * .05); c.fillRect(s * .53, s * .2, s * .05, s * .05); } };
const dollPool = Array.from({ length: 6 }, () => { const d = K.makeStack(THREE, { n: 8, size: 48, width: .6, height: .8, depth: .22, paintSlice: dollSlice }); d.visible = false; scene.add(d); return d; });
const hatch = box(.74, .7, .06, mFe, -2.25, 1.73, .34, mach);

// ---------- PARTICLES: steam (normal blend) + ash (additive), GPU-driven by age ----------
function particles(n, add) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), v = new Float32Array(n * 4);
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('vel', new THREE.BufferAttribute(v, 4));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { t: { value: 0 }, px: { value: 300 } },
    vertexShader: `attribute vec4 vel;uniform float t,px;varying float a;void main(){float age=${add ? 'mod(t-vel.w,14.)' : 't-vel.w'};vec3 q=position+vel.xyz*age+vec3(sin(age*1.7+position.x)*.15*age,0.,0.);
      a=${add ? 'sin(age/14.*3.1416)*.6' : 'clamp(age*3.,0.,1.)*clamp(1.-age/2.6,0.,1.)*.32'};vec4 mv=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*mv;gl_PointSize=px*${add ? '.06' : '(.25+age*.45)'}/-mv.z;}`,
    fragmentShader: `varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(${add ? 'vec3(1.,.7,.4)' : 'vec3(.72,.82,.78)'},a*smoothstep(.5,0.,d));}` });
  for (let i = 0; i < n; i++) v[i * 4 + 3] = -100; // all steam starts dead
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts); return { g, p, v, n, i: 0, m };
}
const steam = particles(Q.low ? 70 : 140, false), ash = particles(Q.low ? 160 : 320, true);
for (let i = 0; i < ash.n; i++) { ash.p.set([(rnd() - .5) * 18, rnd() * 14, (rnd() - .5) * 8 + 1], i * 3); ash.v.set([(rnd() - .5) * .1, .12 + rnd() * .2, 0, -rnd() * 14], i * 4); }
ash.g.attributes.position.needsUpdate = ash.g.attributes.vel.needsUpdate = true;
function puff(o, n, sp, now) { for (let k = 0; k < n; k++) { const i = steam.i++ % steam.n; steam.p.set([o.x + (rnd() - .5) * .2, o.y, o.z + (rnd() - .5) * .2], i * 3); steam.v.set([(rnd() - .5) * sp + sp * .3, sp * (1 + rnd()), (rnd() - .5) * sp * .5, now], i * 4); } steam.g.attributes.position.needsUpdate = steam.g.attributes.vel.needsUpdate = true; }

// ---------- STATE ----------
const drive = K.makeDrive({ inertia: 5, friction: .55, maxOmega: 12 });
const boiler = K.makeBoiler({ leak: .3, gain: .32 }); // equilibrium p = heat·gain/leak → idle ≈ .3, full bellows overshoots into danger
const ticker = K.makeTicker(6);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches ? .3 : 1;
const S = { bellows: 0, valve: 0, heat: .35, danger: 0, burst: 0, prog: 0, dolls: 0, idle: 0, yaw: 0, pitch: 0, tYaw: 0, tPitch: 0, shake: 0, glitch: 0, look: new THREE.Vector2(), started: false };
try { S.dolls = +localStorage.getItem('mf-dolls') || 0; } catch (e) {}
const $ = id => document.getElementById(id);
const ring = $('ring'), cnt = $('cnt'); cnt.textContent = S.dolls;

// ---------- SOUND (WebAudio, unlocked on first touch → works on iPhone) ----------
const A = { on: true, ctx: null };
try { A.on = localStorage.getItem('mf-snd') !== '0'; } catch (e) {}
function audioInit() {
  if (A.ctx) { A.ctx.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = A.ctx = new C();
  const b = c.createBuffer(1, 1, 22050), s0 = c.createBufferSource(); s0.buffer = b; s0.connect(c.destination); s0.start(0); // iOS unlock
  A.master = c.createGain(); A.master.gain.value = A.on ? .5 : 0; A.master.connect(c.destination);
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300; A.drone = c.createGain(); A.drone.gain.value = 0; lp.connect(A.drone); A.drone.connect(A.master);
  A.osc = [55, 82.5, 110.3].map((f, i) => { const o = c.createOscillator(); o.type = i ? 'triangle' : 'sawtooth'; o.frequency.value = f; const g = c.createGain(); g.gain.value = i ? .25 : .35; o.connect(g); g.connect(lp); o.start(); return o; });
  const nb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const ns = c.createBufferSource(); ns.buffer = nb; ns.loop = true; const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = .6;
  A.hiss = c.createGain(); A.hiss.gain.value = 0; ns.connect(bp); bp.connect(A.hiss); A.hiss.connect(A.master); ns.start();
}
const SCALE = [220, 261.6, 293.7, 329.6, 392, 440, 523.3];
let note = 0;
function pluck(f, v = .12, dur = .9, type = 'sine') { if (!A.ctx || !A.on) return; const c = A.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, c.currentTime); g.gain.exponentialRampToValueAtTime(.0005, c.currentTime + dur); o.connect(g); g.connect(A.master); o.start(); o.stop(c.currentTime + dur); }

// ---------- INPUT ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let drag = null;
const valveHit = valve;
function pick(e) { ndc.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1); ray.setFromCamera(ndc, cam); return ray; }
R.domElement.addEventListener('pointerdown', e => {
  audioInit(); S.idle = 0; S.started = true; const r = pick(e);
  if (r.intersectObject(valveHit, true).length) { S.valveTap = 1.2; return; }
  const fwP = new THREE.Vector3(); fw.getWorldPosition(fwP);
  const hit = r.intersectObject(fwHit, false).length || r.intersectObjects([gearMesh.gb, gearMesh.gi, pul], false).length;
  drag = { x: e.clientX, y: e.clientY, spin: !!hit, c: fwP.clone().project(cam) };
  R.domElement.setPointerCapture(e.pointerId);
});
R.domElement.addEventListener('pointermove', e => {
  S.look.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1);
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; S.idle = 0;
  if (drag.spin) { // tangential swipe around the wheel centre → angular impulse (inertial, not teleport)
    const cx = (drag.c.x + 1) / 2 * innerWidth, cy = (1 - drag.c.y) / 2 * innerHeight, rx = e.clientX - cx, ry = e.clientY - cy, rl = Math.hypot(rx, ry) || 1;
    drive.impulse(-(rx * dy - ry * dx) / rl * .09);
  } else { S.tYaw = clamp(S.tYaw + dx * .004, -.55, .55); S.tPitch = clamp(S.tPitch + dy * .003, -.2, .3); }
});
const up = () => { drag = null; }; R.domElement.addEventListener('pointerup', up); R.domElement.addEventListener('pointercancel', up);
function hold(el, key) {
  const on = e => { e.preventDefault(); audioInit(); S[key] = 1; S.idle = 0; S.started = true; el.classList.add('on'); }, off = () => { S[key] = 0; el.classList.remove('on'); };
  el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointerleave', off); el.addEventListener('pointercancel', off);
}
hold($('bel'), 'bellows'); hold($('val'), 'valve');
addEventListener('keydown', e => { if (e.code === 'Space') { S.bellows = 1; audioInit(); } if (e.code === 'KeyV') S.valve = 1; });
addEventListener('keyup', e => { if (e.code === 'Space') S.bellows = 0; if (e.code === 'KeyV') S.valve = 0; });
$('mb').onclick = () => { audioInit(); $('menu').classList.toggle('open'); };
$('snd').onclick = () => { A.on = !A.on; if (A.master) A.master.gain.value = A.on ? .5 : 0; $('snd').classList.toggle('off', !A.on); try { localStorage.setItem('mf-snd', A.on ? '1' : '0'); } catch (e) {} };
$('snd').classList.toggle('off', !A.on);
$('ql').onclick = () => { Q.low = !Q.low; try { localStorage.setItem('mf-low', Q.low ? '1' : '0'); } catch (e) {} resize(); $('ql').classList.toggle('off', Q.low); };
$('ql').classList.toggle('off', Q.low);

// ---------- LAYOUT ----------
function resize() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio, 2);
  R.setPixelRatio(dpr); R.setSize(w, h); const k = (Q.low ? .6 : .8); rt.setSize(Math.round(w * dpr * k), Math.round(h * dpr * k));
  cam.aspect = w / h; const needV = 2 * Math.atan(7.3 / 26), needH = 2 * Math.atan(5.3 / 26);
  cam.fov = Math.max(needV, 2 * Math.atan(Math.tan(needH / 2) / cam.aspect)) * 180 / Math.PI; cam.updateProjectionMatrix();
  steam.m.uniforms.px.value = ash.m.uniforms.px.value = h * dpr * .9;
}
addEventListener('resize', resize); resize();

// ---------- LOOP ----------
const clock = new THREE.Clock(); const tmp = new THREE.Vector3();
let frames = 0, slowT = 0;
function frame() {
  const dt = Math.min(clock.getDelta(), 1 / 20), t = clock.elapsedTime;
  // --- input & idle auto-drive (gentle, never rushes) ---
  S.idle += dt; const auto = S.idle > 8 && boiler.p < .55 ? .7 : 0;
  S.heat = damp(S.heat, .3 + S.bellows * 1.5 + auto, 1.6, dt);
  if (S.valveTap > 0) S.valveTap -= dt;
  const valveOpen = Math.max(S.valve, S.valveTap > 0 ? 1 : 0);
  boiler.heat = S.heat; boiler.valve = damp(boiler.valve, valveOpen, 6, dt);
  const p = boiler.step(dt);
  // --- danger / burst ---
  if (p > .95 && S.burst <= 0) S.danger += dt; else S.danger = Math.max(0, S.danger - dt * 1.5);
  if (S.danger > 3.2) { S.burst = 2.5; S.danger = 0; boiler.p = .2; drive.omega *= .4; S.prog = 0; S.shake = 1.2; S.glitch = 1; puff(chimney, 40, 2.2, t); puff(tmp.set(.85, 9.85, 1.2), 30, 2.6, t); pluck(155.6, .1, 1.2, 'square'); pluck(110, .1, 1.4, 'square'); }
  S.burst -= dt;
  const dang = clamp(S.danger / 3.2, 0, 1);
  // --- mechanics: torque from pressure, everything derived from ONE angle ---
  drive.torque = p * 7.5 - .4; drive.step(dt);
  const th = drive.theta, w = drive.omega;
  K.solveTrain(train, th);
  for (const g of [G0, GI, GB, GC]) gearMesh[g.id].rotation.z = g.theta;
  fw.rotation.z = FW.theta; pul.rotation.z = PUL.theta; beltTex.offset.x = -th * .47 / .9;
  blur.material.opacity = clamp((Math.abs(w) - 2) * .05, 0, .3); blur.rotation.z = -th * .3;
  const ct = CR.theta; crankDisc.rotation.y = ct; const cp = [.24 * Math.cos(ct), .24 * Math.sin(ct)];
  crankPin.position.set(CR.x + cp[0], CR.y + cp[1], .42);
  for (const P of pistons) {
    const cs = K.crankSlider(ct, .24, .8, P.side);
    P.head.position.set(CR.x + cs.slide[0] + (P.side ? -.15 : .15), CR.y + cs.slide[1], .45);
    P.rod.position.set(CR.x + (cs.pin[0] + cs.slide[0]) / 2, CR.y + (cs.pin[1] + cs.slide[1]) / 2, .52); P.rod.rotation.z = cs.rodAngle;
  }
  cams.forEach((c, i) => { c.position.y = 3.1 + K.camLift(ct + i * TAU / 4, { rise: .3, dwell: .2 }) * .18; });
  // flywheel crank pin → plunger into the cage (crank-slider, axis straight down)
  const pl = K.crankSlider(FW.theta + Math.PI / 2, .55, 1.6, -Math.PI / 2); // pin sits at local +y of the wheel
  const slY = FW.y + pl.slide[1]; cross.position.y = slY;
  conrod.position.set(FW.x + (pl.pin[0] + pl.slide[0]) / 2, FW.y + (pl.pin[1] + pl.slide[1]) / 2, 1.28); conrod.rotation.z = pl.rodAngle; conrod.scale.x = 1.6;
  const hy = slY - 1.15; hanger.position.y = hy; plunger.position.y = hy + .6; // rigid rod: slider → hanger
  // hand rack on a cam (dwell-rise-dwell-fall), hands lag on springs → wave down the row
  const lift = K.camLift(th * .5, { rise: .25, dwell: .25 }); rack.position.y = 5.9 + lift * .2;
  hands.forEach((h, i) => { const tgt = Math.sin(th * .5 - h.ph) * .25 * Math.min(1, Math.abs(w) * .25) + (lift - .5) * .3; h.piv.rotation.z = h.spring.step(tgt, dt) + Math.sin(t * .9 + i) * .03; });
  // legs: hip & knee springs kicked by the plunger, knee lags the hip
  const kick = (1.6 - pl.s) * 1.2;
  legs.forEach((L, i) => { const hip = L.s1.step(kick * .5 + Math.sin(t * 1.3 + L.ph) * .05, dt); L.hip.rotation.z = hip * (i ? -1 : 1); L.knee.rotation.z = -Math.abs(L.s2.step(hip * 1.6, dt)) * (i ? -1 : 1) - .05; });
  // tubes & fire flicker with pressure, lights tint metals (cheap "lighting")
  const flick = .85 + .15 * Math.sin(t * 13.1) * Math.sin(t * 7.3) + p * .3;
  fireMat.uniforms.t.value = t; fireMat.uniforms.k.value = .55 + S.heat * .45 + Math.sin(t * 9) * .05; fireHalo.material.opacity = .5 + S.heat * .3;
  tubes.forEach(tb => { const f = clamp(.35 + p * .8 + .25 * Math.sin(t * 17 + tb.ph) * Math.sin(t * 5.3 + tb.ph), 0, 1.3); tb.h.material.opacity = f * .75; tb.h.scale.setScalar(.9 + f * .5); });
  lightTint.setRGB(.8 + .2 * flick * S.heat, .78 + .12 * flick, .74 + .08 * flick); for (const m of mats) m.color.copy(lightTint);
  LIGHT.tint.value.setRGB(.86 + .14 * flick * S.heat, .84 - dang * .25, .82 - dang * .3); const fk = (.45 + S.heat * .4) * flick; LIGHT.fireC.value.setRGB(fk, fk * .48, fk * .18);
  jarGlow.forEach((g, i) => { g.material.opacity = .28 + .08 * Math.sin(t * (1.1 + i * .4)) + p * .1; });
  // gauges (spring-damped needles overshoot like real ones)
  gP.nd.rotation.z = gP.n.step(p / 1.2, dt); gS.nd.rotation.z = gS.n.step(Math.abs(w) / 12, dt); gT.nd.rotation.z = gT.n.step(S.heat / 1.9, dt);
  gX.forEach(g => { g.nd.rotation.z = g.n.step(p * .7 + .15 * Math.sin(t * .6 + g.ph) + (Math.abs(w) > 6 ? .05 * Math.sin(t * 23 + g.ph) : 0), dt); });
  // dangling arm: chain sways slowly, forearm lags (overlapping motion), twitches when the machine shudders
  armPiv.rotation.z = armS[0].step(Math.sin(t * .45) * .05 + w * .004 + dang * Math.sin(t * 17) * .03, dt); fore.rotation.z = armS[1].step(armPiv.rotation.z * -1.4 + Math.sin(t * .8) * .06, dt);
  valve.rotation.z += (valveOpen ? -6 : 0) * dt;
  // doll head: breathing, eyes follow the player, blink, danger → red stare
  head.rotation.z = Math.sin(t * .7) * .04 + dang * Math.sin(t * 31) * .05; head.position.y = 10.65 + Math.sin(t * .9) * .03;
  eyes.forEach(e => { e.rotation.y = damp(e.rotation.y, S.look.x * .55, 6, dt); e.rotation.x = damp(e.rotation.x, -S.look.y * .4, 6, dt); });
  const blink = (t % 4.3) < .14 || dang > .3 && (t % .6) < .08 ? 1 : 0;
  lids.forEach(l => { l.rotation.x = damp(l.rotation.x, blink ? 1.45 : .15 - dang * .6, 28, dt); }); // lid cap swings forward over the eye
  eyeMat.color.setRGB(1, 1 - dang * .7, 1 - dang * .8); eyeHalos.forEach(h => { h.material.color.setRGB(1, .6 - dang * .5, .2); h.material.opacity = .45 + dang * .5 + p * .2; });
  eyeballs.forEach(e => { const d = e.userData; e.position.y = d.y0 + Math.sin(t * .8 + d.ph) * .05; e.rotation.z = Math.sin(t * .5 + d.ph) * .4; e.rotation.y = Math.sin(t * .35 + d.ph) * .5 + S.look.x * .3; });
  // production: green pressure zone = full speed assembling
  const green = p > .45 && p < .9;
  S.prog += Math.abs(w) * dt / TAU / 3 * (green ? 1 : .2);
  if (S.prog >= 1) {
    S.prog = 0; S.dolls++; cnt.textContent = S.dolls; try { localStorage.setItem('mf-dolls', S.dolls); } catch (e) {}
    const d = dollPool[S.dolls % dollPool.length]; d.visible = true; d.position.set(-2.25, 1.73, .6); d.userData = { vx: -.4 - rnd() * .5, vy: 1.6, vz: 1.4 + rnd() * .6, born: t, spin: (rnd() - .5) * 4 };
    [0, 2, 4, 5].forEach((k, i) => setTimeout(() => pluck(SCALE[k] * 2, .1, 1.4), i * 140)); hatch.rotation.x = -1;
    $('cnt').parentNode.classList.remove('pop'); void $('cnt').offsetWidth; $('cnt').parentNode.classList.add('pop');
  }
  hatch.rotation.x = damp(hatch.rotation.x, 0, 3, dt);
  ring.style.strokeDashoffset = (1 - S.prog) * 113;
  for (const d of dollPool) if (d.visible) { const u = d.userData, a = t - u.born, fl = .42; u.vy -= 9 * dt; d.position.x += u.vx * dt; d.position.z += u.vz * dt; d.position.y += u.vy * dt; if (d.position.y <= fl) { d.position.y = fl; u.vy = u.vy < -1 ? -u.vy * .3 : 0; u.vx *= .9; u.vz *= .9; u.spin *= .5; } d.rotation.z += u.spin * dt; if (a > 9) d.visible = false; }
  // steam: chimney puffs per crank tick, valve hiss, leaks
  const tick = ticker(th);
  if (tick) { puff(chimney, Q.low ? 2 : 3, .6 + p * .8, t); if (A.ctx) { pluck(SCALE[note = (note + (w > 0 ? 1 : 6)) % SCALE.length], .035 + Math.min(.05, Math.abs(w) * .006), .5); } }
  if (valveOpen && (frames & 1)) puff(tmp.set(1.25, 10.2, 1.1), 2, 1.8, t);
  if (dang > 0 && (frames % 4 === 0)) puff(tmp.set(-3.4 + rnd() * 3, 2 + rnd() * 9, 1.2), 1, 1.2, t);
  if (dang > .2 && (frames % 20 === 0)) pluck(466.2, .03, .25, 'triangle'); // dissonant alarm: quieter than harmony (ЗВУК)
  steam.m.uniforms.t.value = ash.m.uniforms.t.value = t;
  // world life at different tempos
  chains.forEach(c => { c.rotation.z = Math.sin(t * .35 + c.userData.ph) * .02; });
  fogMat.uniforms.t.value = t; fogs[1].material.uniforms.t.value = t * .6; fogMat.uniforms.a.value = .25 + boiler.valve * .25 + dang * .15;
  // sound
  if (A.ctx) { const aw = Math.abs(w); A.drone.gain.value = damp(A.drone.gain.value, .05 + Math.min(.3, aw * .03), 4, dt); A.osc.forEach((o, i) => o.frequency.value = [55, 82.5, 110.3][i] * (.8 + aw * .03)); A.hiss.gain.value = damp(A.hiss.gain.value, boiler.valve * .18 + dang * .06 + (S.burst > 0 ? .25 : 0), 8, dt); }
  // camera: heavy, inertial, never copies a position
  if (!drag) { S.tYaw = damp(S.tYaw, 0, .35, dt); S.tPitch = damp(S.tPitch, 0, .35, dt); }
  S.yaw = damp(S.yaw, S.tYaw + Math.sin(t * .11) * .06, 2.2, dt); S.pitch = damp(S.pitch, S.tPitch + Math.sin(t * .07) * .03, 2.2, dt);
  S.shake = Math.max(0, S.shake - dt * .8); const sh = (S.shake + dang * .25) * .12 * calm;
  const D = 26; cam.position.set(Math.sin(S.yaw) * D + (rnd() - .5) * sh, 6.9 + Math.sin(S.pitch) * D * .5 + (rnd() - .5) * sh, Math.cos(S.yaw) * D);
  cam.lookAt(0, 6.9 + S.pitch * 2, 0);
  // post: chromatic aberration, grain, glitch rise with danger
  S.glitch = Math.max(0, S.glitch - dt * .8);
  const U = post.material.uniforms; U.t.value = t; U.ab.value = .012 + dang * .05 + S.glitch * .05; U.gl.value = (dang * .7 + S.glitch + (rnd() < .004 ? .6 : 0)) * calm; U.gr.value = .055 + dang * .04;
  R.setRenderTarget(rt); R.render(scene, cam); R.setRenderTarget(null); R.render(postScene, postCam);
  // adaptive quality: sustained slow frames → lower internal resolution once
  frames++; slowT = dt > .045 ? slowT + dt : Math.max(0, slowT - dt * .5); if (slowT > 3 && !Q.low) { Q.low = true; resize(); slowT = 0; $('ql').classList.add('off'); }
  $('pr').style.setProperty('--p', p);
  requestAnimationFrame(frame);
}
document.body.classList.add('ready');
requestAnimationFrame(frame);
}
