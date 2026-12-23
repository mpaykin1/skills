/* Кузница архитектуры · герой-путник из «Синего тумана» и его фонарь. Нужен traveler-data.js.
   const H = ArchHero({ THREE }); const h = H.make(seed, { lamp: 'mist' }); scene.add(h.group);
   каждый кадр: h.update(dt, time, speed) — плащ на ветру (морфы Wind A/B), дыхание (Breath), фонарь качается и мерцает.
   Разные версии без новой модели: цвет и длина плаща, острый или круглый капюшон, ширина плеч, вид фонаря, цвет и характер света. */
var ArchHero = (o => {
'use strict';
const { THREE } = o, D = TRAVELER_DATA;
let base = null;
function decode() { if (base) return base; const bin = Uint8Array.from(atob(D.b64), ch => ch.charCodeAt(0)).buffer; let off = 0;
  const take = (T, n) => { const a = new T(bin.slice(off, off + n * T.BYTES_PER_ELEMENT)); off += n * T.BYTES_PER_ELEMENT; return a; };
  const P = take(Int16Array, D.v * 3), N = take(Int8Array, D.v * 3), C = take(Uint8Array, D.v * 3), M = D.ms.map(() => take(Int8Array, D.v * 3)), I = take(Uint16Array, D.i), W = take(Uint8Array, D.keys * D.ms.length);
  const pos = Float32Array.from(P, v => v / 32767 * D.s), nrm = Float32Array.from(N, v => v / 127), col = Float32Array.from(C, v => Math.pow(v / 255, 2.2)), morph = M.map((m, k) => Float32Array.from(m, v => v / 127 * D.ms[k]));
  return (base = { pos, nrm, col, morph, idx: I, w: W }); }
const hash = (...a) => { let h = 2166136261; for (const v of a) { h ^= typeof v === 'number' ? Math.floor(v * 1000) : [...String(v)].reduce((s, c) => s * 31 + c.charCodeAt(0) | 0, 7); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = s => () => (s = Math.imul(s ^ s >>> 15, 2246822507) + 0x9e3779b9 >>> 0, (s >>> 8) / 16777216);
/* плащи: тёмно-синий оригинал, мох, ржавчина, пепел, слива, охра */ const CLOAKS = [[1, 1, 1], [.75, 1.25, .7], [1.7, .8, .6], [1.25, 1.2, 1.15], [1.3, .8, 1.35], [1.6, 1.3, .7]];
/* свет фонаря: бледно-зелёный оригинал, тёплый, холодный, угольный; характер: ровный, дрожит, гаснет-разгорается */
const LIGHTS = [0xe7fdb4, 0xffc27a, 0x9ad8ff, 0xff8a5a]; const MOODS = ['steady', 'tremble', 'gutter'];
function make(seed = 1, opt = {}) { const B = decode(), r = rng(hash('путник', seed)), pick = a => a[Math.floor(r() * a.length)];
  const v = { cloak: opt.cloak ?? Math.floor(r() * CLOAKS.length), hem: .85 + r() * .4, hood: r() < .5 ? 'peak' : 'round', hoodK: .9 + r() * .22, wide: .92 + r() * .16,
    lamp: opt.lamp ?? pick(['cage', 'orb', 'staff']), color: opt.color ?? LIGHTS[seed === 1 ? 0 : Math.floor(r() * LIGHTS.length)], mood: opt.mood ?? pick(MOODS), power: .85 + r() * .35 };
  const pos = B.pos.slice(), col = B.col.slice(), tint = CLOAKS[v.cloak];
  for (let i = 0; i < pos.length; i += 3) { let x = pos[i], y = pos[i + 1], z = pos[i + 2]; const head = y > 1.17 && Math.abs(x) < .23;
    if (y < .5) y = .5 - (.5 - y) * v.hem; x *= v.wide; if (head) { x *= v.hoodK; z *= v.hoodK; y = 1.17 + (y - 1.17) * v.hoodK; if (v.hood === 'peak' && y > 1.55) { y += (y - 1.55) * .9; z -= (y - 1.55) * .25; } }
    pos[i] = x; pos[i + 1] = y; pos[i + 2] = z; for (let k = 0; k < 3; k++) col[i + k] *= tint[k] * 1.6; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(B.nrm, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(B.idx, 1));
  g.morphAttributes.position = B.morph.map(m => new THREE.BufferAttribute(m, 3)); g.morphTargetsRelative = true;
  const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); mesh.morphTargetInfluences = [.5, .98, .5]; mesh.name = 'traveler';
  const group = new THREE.Group(); group.add(mesh);
  /* фонарь: оправа, светящееся ядро, свет; висит на руке и качается с запаздыванием */
  const lc = new THREE.Color(v.color), arm = new THREE.Group(), swing = new THREE.Group(); group.add(arm); arm.add(swing);
  const iron = new THREE.MeshLambertMaterial({ color: 0x1c2024 }), core = new THREE.MeshBasicMaterial({ color: lc.clone().multiplyScalar(1.6) });
  if (v.lamp === 'staff') { arm.position.set(.36 * v.wide, 0, .12); const st = new THREE.Mesh(new THREE.CylinderGeometry(.022, .03, 1.95, 5), iron); st.position.y = .97; arm.add(st); swing.position.y = 1.9; const hook = new THREE.Mesh(new THREE.BoxGeometry(.24, .03, .03), iron); hook.position.set(.1, 1.93, 0); arm.add(hook); swing.position.x = .2; }
  else { arm.position.set(.46 * v.wide, 1.02, .24); }
  const chain = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .16, 3), iron); chain.position.y = -.08; swing.add(chain);
  const body = new THREE.Group(); body.position.y = -.28; swing.add(body);
  if (v.lamp === 'orb') { const glass = new THREE.Mesh(new THREE.SphereGeometry(.1, 10, 8), core); body.add(glass); const cap = new THREE.Mesh(new THREE.CylinderGeometry(.04, .07, .05, 8), iron); cap.position.y = .1; body.add(cap); }
  else { const glow = new THREE.Mesh(new THREE.OctahedronGeometry(.07, 0), core); body.add(glow); for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const bar = new THREE.Mesh(new THREE.BoxGeometry(.018, .22, .018), iron); bar.position.set(sx * .075, 0, sz * .075); body.add(bar); }
    const top = new THREE.Mesh(new THREE.ConeGeometry(.12, .09, 4), iron); top.position.y = .15; top.rotation.y = Math.PI / 4; body.add(top); const bot = new THREE.Mesh(new THREE.BoxGeometry(.17, .025, .17), iron); bot.position.y = -.11; body.add(bot); }
  const light = new THREE.PointLight(lc, 9 * v.power, 16, 2); body.add(light);
  let ph = 0, sw = 0, swv = 0; const W = B.w, K = D.keys, NT = D.ms.length;
  function update(dt, t, speed = 0, horror = 0) {
    ph = (ph + dt * (1 + speed * .25)) % D.dur; const f = ph / D.dur * (K - 1), a = Math.floor(f), u = f - a, b = Math.min(K - 1, a + 1);
    for (let k = 0; k < NT; k++) { const w = (W[a * NT + k] * (1 - u) + W[b * NT + k] * u) / 255; mesh.morphTargetInfluences[k] = k < 2 ? .5 + (w - .5) * (1 + Math.min(speed, 4) * .25) : w; }
    /* фонарь качается от шага с запаздыванием (пружина), в хорроре иногда гаснет */
    const kick = Math.sin(t * 7.5) * Math.min(1, speed / 3) * .5; swv += ((kick - sw) * 40 - swv * 5) * dt; sw += swv * dt; swing.rotation.x = sw * .6; swing.rotation.z = Math.sin(t * 1.3) * .05 + sw * .2;
    let fl = v.mood === 'steady' ? 1 + .04 * Math.sin(t * 3.1) : v.mood === 'tremble' ? 1 + .07 * Math.sin(t * 3.1) + .04 * Math.sin(t * 11.7) : .8 + .25 * Math.max(0, Math.sin(t * .7)) + .05 * Math.sin(t * 9.3);
    if (horror) { const k = Math.sin(t * 13.1) * Math.sin(t * 2.3 + 1.1) * Math.sin(t * .41); if (k > .55) fl *= .15 + .3 * Math.abs(Math.sin(t * 40)); }
    light.intensity = 9 * v.power * fl * (o.scale ?? 1); core.color.copy(lc).multiplyScalar(1.1 + .6 * fl); }
  return { group, mesh, light, lamp: body, variant: v, update, worldLamp: target => body.getWorldPosition(target) }; }

/* ---------- второй герой: фигура в балахоне из «Когтей тумана». Ткань — запечённый ветер (5 форм), сила и направление ветра меняются по месту ---------- */
let mbase = null;
function decodeMonk() { if (mbase) return mbase; const D = MONK_DATA, bin = Uint8Array.from(atob(D.b64), ch => ch.charCodeAt(0)).buffer; let off = 0;
  const take = (T, n) => { const a = new T(bin.slice(off, off + n * T.BYTES_PER_ELEMENT)); off += n * T.BYTES_PER_ELEMENT; return a; };
  const P = take(Int16Array, D.v * 3), I = take(Uint16Array, D.i), B = D.bs.map(() => take(Int8Array, D.v * 3));
  return (mbase = { pos: Float32Array.from(P, v => v / 32767 * D.s), idx: I, shapes: B.map((b, k) => Float32Array.from(b, v => v / 127 * D.bs[k])) }); }
/* ткань: процедурное плетение и пятна краски (код владельца из «Когтей тумана»), рисунок гаснет вдали — без ряби */
const CLOTH = `float gmHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float gmNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(gmHash(i),gmHash(i+vec3(1,0,0)),f.x),mix(gmHash(i+vec3(0,1,0)),gmHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(gmHash(i+vec3(0,0,1)),gmHash(i+vec3(1,0,1)),f.x),mix(gmHash(i+vec3(0,1,1)),gmHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float gmAA(vec3 p){return 1.-smoothstep(.25,1.1,max(length(dFdx(p)),length(dFdy(p))));}
float gmGrain(vec3 p){return mix(.5,gmNoise(p),gmAA(p));}`;
const DYES = [0x223637, 0x3a2a3e, 0x4a3524, 0x2b3a22, 0x5a1e1e, 0x8a8478, 0x1a1c22];
function makeMonk(seed = 1, opt = {}) { const B = decodeMonk(), r = rng(hash('балахон', seed)), D = MONK_DATA;
  const v = { dye: opt.dye ?? DYES[seed === 1 ? 0 : Math.floor(r() * DYES.length)], ghost: r() < .35 ? .55 + r() * .2 : .85 + r() * .15, tall: .92 + r() * .18, wide: .9 + r() * .2, rag: r() * .6, eyes: r() < .4 ? [0xff6a3a, 0x9fe8ff, 0xd8ff8a][Math.floor(r() * 3)] : 0, wind: 1 };
  const pos = B.pos.slice(); for (let i = 0; i < pos.length; i += 3) { pos[i] *= v.wide; pos[i + 1] *= v.tall; pos[i + 2] *= v.wide; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('rest', new THREE.BufferAttribute(B.pos, 3)); g.setIndex(new THREE.BufferAttribute(B.idx, 1));
  g.morphAttributes.position = B.shapes.map(m => new THREE.BufferAttribute(m, 3)); g.morphTargetsRelative = true; g.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ color: v.dye, transparent: true, opacity: v.ghost, side: THREE.DoubleSide, alphaTest: .03 });
  const uWet = { value: 0 }; let wetT = 0; mat.onBeforeCompile = sh => { sh.uniforms.rag = { value: v.rag }; sh.uniforms.uWet = uWet; sh.vertexShader = 'attribute vec3 rest;varying vec3 vRest;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=rest;');
    sh.fragmentShader = 'varying vec3 vRest;uniform float rag,uWet;\n' + CLOTH + '\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
vec3 gp=vRest;float dye=gmNoise(gp*vec3(4.,8.,4.));vec3 wv=gp*vec3(110.,145.,110.);float th=sin(wv.x+wv.z)*sin(wv.y)*gmAA(wv);float fb=gmGrain(gp*65.);float hem=1.-smoothstep(.035,.25,gp.y);
diffuseColor.rgb*=mix(vec3(.66,.72,.73),vec3(1.28,1.22,1.10),dye)*(1.+th*.16)*mix(.86,1.12,fb)*mix(1.,.69,hem);
diffuseColor.a*=smoothstep(-.025,.30,gp.y-rag*.22*gmNoise(gp*vec3(9.,1.,9.)));
/* мокрые пятна: сначала плечи и капюшон, потом подол; растут от uWet */ float wspot=smoothstep(.75-uWet*.6,.95-uWet*.5,gmNoise(gp*vec3(6.,10.,6.))*.7+clamp(gp.y-1.1,0.,1.)*.6+hem*.35);diffuseColor.rgb*=1.-.38*wspot*uWet;`); };
  mat.customProgramCacheKey = () => 'monk-cloth';
  const mesh = new THREE.Mesh(g, mat); mesh.morphTargetInfluences = new Array(D.k).fill(0); mesh.name = 'monk'; const group = new THREE.Group(); group.add(mesh);
  if (v.eyes) for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(.018, 6, 4), new THREE.MeshBasicMaterial({ color: v.eyes })); e.position.set(sx * .045 * v.wide, 1.52 * v.tall, .13 * v.wide); group.add(e); }
  let ph = 0, wk = 1;
  function update(dt, t, speed = 0, horror = 0, wind = 1) { uWet.value += (wetT - uWet.value) * (1 - Math.exp(-dt * (wetT > uWet.value ? .08 : .03))); ph = (ph + dt * D.fps * (.8 + Math.min(speed, 4) * .1 + wind * .2)) % D.w.length; const a = Math.floor(ph), u = ph - a, b = (a + 1) % D.w.length;
    wk += (wind * (1 + Math.min(speed, 4) * .15) - wk) * (1 - Math.exp(-dt * 1.5)); for (let k = 0; k < D.k; k++) mesh.morphTargetInfluences[k] = (D.w[a][k] * (1 - u) + D.w[b][k] * u) * (k ? wk : Math.min(wk, 1.4)); }
  return { group, mesh, light: null, lamp: null, variant: v, update, worldLamp: () => null, wet: w => { wetT = w; }, get wetNow() { return uWet.value; } }; }
return { make, makeMonk, CLOAKS, LIGHTS, DYES };
});
if (typeof module !== 'undefined') module.exports = { ArchHero };
