/* Кузница архитектуры · гигантская рука из «Когтей тумана» как генератор: пропорции взяты со скелета MONSTER_RIG владельца,
   а число пальцев, суставов, длина и излом когтей, камень или обсидиан, поза — по seed. Своя модель не нужна: ~2–3 тыс. треугольников.
   const G = ArchGiant({ THREE }); const h = G.make(seed, { pose: 'reach' | 'ruin' | 'gate' | 'sleep', scale: 1 });
   h.group — в сцену; h.update(dt, t, hero) — дышит, тянется к герою, когти скребут; h.reach(hero) — достаёт ли до героя; h.open — ворота разжаты (0..1). */
var ArchGiant = (o => {
'use strict';
const { THREE } = o;
const hash = (...a) => { let h = 2166136261; for (const v of a) { h ^= typeof v === 'number' ? Math.floor(v * 1000) : [...String(v)].reduce((s, c) => s * 31 + c.charCodeAt(0) | 0, 7); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = s => () => (s = Math.imul(s ^ s >>> 15, 2246822507) + 0x9e3779b9 >>> 0, (s >>> 8) / 16777216);
/* основа пальцев со скелета владельца (ладонь в начале координат, пальцы вдоль +z): [x основания, длины фаланг] */
const RIG = { thumb: [3.1, [2.6, 1.9]], index: [.6, [3.2, 2.3, 1.2]], middle: [-1.2, [3.0, 2.2, 1.2]], ring: [-2.6, [2.6, 1.9, 1.0]], little: [-3.8, [2.0, 1.5, .8]] };
/* поверхность кожи-камня и когтя — код владельца (GM_materials skin/claw), рисунок гаснет вдали (gmAA) — без ряби */
const GLSL = `float gmHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float gmNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(gmHash(i),gmHash(i+vec3(1,0,0)),f.x),mix(gmHash(i+vec3(0,1,0)),gmHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(gmHash(i+vec3(0,0,1)),gmHash(i+vec3(1,0,1)),f.x),mix(gmHash(i+vec3(0,1,1)),gmHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float gmAA(vec3 p){return 1.-smoothstep(.25,1.1,max(length(dFdx(p)),length(dFdy(p))));}
float gmGrain(vec3 p){return mix(.5,gmNoise(p),gmAA(p));}`;
const SKIN = `vec3 gm_p=vRest*3.2;float gm_broad=gmNoise(gm_p*.48),gm_warp=gmNoise(gm_p*1.2);vec3 gm_q=gm_p+vec3(gm_warp,gm_broad,gm_warp-gm_broad)*1.6;float gm_folds=gmNoise(gm_q*vec3(1.5,3.4,1.5));
float gm_fissure=(1.-smoothstep(.014,.075,abs(gm_folds-.48)))*gmAA(gm_q*3.);float gm_pores=gmGrain(gm_q*15.);
diffuseColor.rgb*=mix(vec3(.65,.78,.72),vec3(1.25,1.15,1.04),gm_broad)*mix(.78,1.19,gm_folds)*mix(1.,.45,gm_fissure)*mix(.85,1.12,gm_pores)*mix(1.,.72,uWet*smoothstep(.3,.7,gmNoise(vRest*vec3(6.,.6,6.))));`;
const CLAW = `vec3 gm_p=vRest*vec3(22.,3.,22.);float gm_ridge=gmGrain(gm_p+vec3(gmNoise(gm_p*.25))*.7);float gm_layers=gmNoise(vRest*vec3(4.,11.,4.));
diffuseColor.rgb*=mix(vec3(.66,.74,.73),vec3(1.38,1.28,1.11),gm_ridge)*mix(.76,1.15,gm_layers);`;
const LOOKS = { stone: [0x8a8f86, 0x2a2c2e], moss: [0x6f7c62, 0x1f2420], obsidian: [0x24262c, 0x0c0d10], bone: [0xb8ad96, 0x3a342c], rust: [0x7c5a48, 0x221a16] };
const shared = new Map(); function mats(look, wet) { const k = look; if (shared.has(k)) return shared.get(k); const [a, b] = LOOKS[look] || LOOKS.stone, uWet = { value: wet };
  const mk = (c, code) => { const m = new THREE.MeshLambertMaterial({ color: c }); m.onBeforeCompile = s => { s.uniforms.uWet = uWet; s.vertexShader = 'attribute vec3 rest;varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=rest;'); s.fragmentShader = 'varying vec3 vRest;uniform float uWet;\n' + GLSL + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + code); }; m.customProgramCacheKey = () => 'giant-' + code.length; return m; };
  const v = { skin: mk(a, SKIN), claw: mk(b, CLAW), uWet }; shared.set(k, v); return v; }
/* сужающаяся кривая труба по точкам: сечение чуть мнётся шумом — живой камень, а не цилиндр */
function tube(pts, r0, r1, seg = 9, rough = .12, seed = 1) { const r = rng(seed), P = [], I = [], R = [], n = pts.length;
  for (let k = 0; k < n; k++) { const p = pts[k], q = pts[Math.min(n - 1, k + 1)], pp = pts[Math.max(0, k - 1)], t = new THREE.Vector3().subVectors(q, pp).normalize(), u = Math.abs(t.y) < .9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0), a = new THREE.Vector3().crossVectors(t, u).normalize(), b = new THREE.Vector3().crossVectors(t, a);
    const rad = r0 + (r1 - r0) * k / (n - 1); for (let j = 0; j < seg; j++) { const an = j / seg * Math.PI * 2, w = rad * (1 + (r() - .5) * rough) * (j % 3 === 0 && k % 2 ? 1.06 : 1); const v = p.clone().addScaledVector(a, Math.cos(an) * w).addScaledVector(b, Math.sin(an) * w * .86); P.push(v.x, v.y, v.z); } }
  for (let k = 0; k + 1 < n; k++) for (let j = 0; j < seg; j++) { const a = k * seg + j, b = k * seg + (j + 1) % seg, c = a + seg, d = b + seg; I.push(a, b, c, b, d, c); }
  const cap = P.length / 3; const e = pts[n - 1]; P.push(e.x, e.y, e.z); for (let j = 0; j < seg; j++) I.push((n - 1) * seg + j, (n - 1) * seg + (j + 1) % seg, cap);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('rest', new THREE.Float32BufferAttribute(P.slice(), 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
function merge(list) { let n = 0, ni = 0; for (const g of list) { n += g.attributes.position.count; ni += g.index.count; } const out = new THREE.BufferGeometry(), A = {}, idx = new Uint32Array(ni);
  for (const name of ['position', 'normal', 'rest', 'skinIndex', 'skinWeight']) { const src = list[0].attributes[name], arr = new src.array.constructor(n * src.itemSize); let o = 0; for (const g of list) { arr.set(g.attributes[name].array, o); o += g.attributes[name].array.length; } out.setAttribute(name, new THREE.BufferAttribute(arr, src.itemSize)); }
  let o = 0, base = 0; for (const g of list) { for (let k = 0; k < g.index.count; k++) idx[o++] = g.index.array[k] + base; base += g.attributes.position.count; } out.setIndex(new THREE.BufferAttribute(idx, 1)); return out; }
function make(seed = 1, opt = {}) { const r = rng(hash('рука', seed)), pick = a => a[Math.floor(r() * a.length)];
  const names = Object.keys(RIG), nf = opt.fingers ?? (seed === 1 ? 5 : 3 + Math.floor(r() * 3)), keep = nf === 5 ? names : nf === 4 ? ['thumb', 'index', 'middle', 'ring'] : ['thumb', 'index', 'middle'];
  const v = { fingers: nf, joints: opt.joints ?? (r() < .7 ? 3 : 2), claw: opt.claw ?? pick(['long', 'long', 'hook', 'broken']), look: opt.look ?? (seed === 1 ? 'stone' : pick(Object.keys(LOOKS))), thick: .8 + r() * .45, long: .85 + r() * .35, scale: opt.scale ?? 1, pose: opt.pose ?? 'reach', spread: .7 + r() * .6 };
  const M = mats(v.look, 0), group = new THREE.Group(), wrist = new THREE.Bone(), palm = new THREE.Bone(); group.add(wrist); wrist.add(palm); group.scale.setScalar(v.scale);
  /* запястье и ладонь: толстая труба и сплющенный ком */ const arm = new THREE.Mesh(tube([new THREE.Vector3(0, -9, -7), new THREE.Vector3(0, -4, -5), new THREE.Vector3(0, -.5, -2.6), new THREE.Vector3(0, .2, -.6)], 2.2 * v.thick, 2 * v.thick, 12, .16, seed), M.skin); wrist.add(arm);
  const pg = new THREE.SphereGeometry(1, 14, 10); { const p = pg.attributes.position, rr = rng(seed + 7); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (rr() - .5) * .12; p.setXYZ(i, x * 3.4 * v.spread * k, y * 1.25 * v.thick * k, z * 2.3 * k + .5); } pg.setAttribute('rest', new THREE.Float32BufferAttribute(p.array.slice(), 3)); pg.computeVertexNormals(); }
  palm.add(new THREE.Mesh(pg, M.skin));
  const fingers = [], tips = [];
  for (const name of keep) { const [bx, lens] = RIG[name], root = new THREE.Bone(), thumb = name === 'thumb'; root.position.set(bx * v.spread * (nf < 5 ? 1.15 : 1), .25, thumb ? .2 : 2.2); if (thumb) root.rotation.set(0, -1.05, -.35); else root.rotation.y = -bx * .05; palm.add(root);
    let parent = root; const segs = [], L = lens.slice(0, thumb ? 2 : v.joints).map(l => l * v.long); let rad = (thumb ? .72 : name === 'little' ? .55 : .66) * v.thick;
    for (let k = 0; k < L.length; k++) { const seg = new THREE.Bone(); seg.position.z = k ? L[k - 1] : 0; parent.add(seg);
      const m = new THREE.Mesh(tube([new THREE.Vector3(0, 0, -.15), new THREE.Vector3(0, .08, L[k] * .5), new THREE.Vector3(0, 0, L[k] + .1)], rad, rad * .86, 9, .14, seed + k * 13 + bx * 7), M.skin); seg.add(m); segs.push(seg); parent = seg; rad *= .86; }
    /* коготь: длинный, крюк или обломанный */ const cl = new THREE.Bone(); cl.position.z = L[L.length - 1]; parent.add(cl); const cn = v.claw === 'broken' ? 3 : 6, cp = [];
    for (let k = 0; k <= cn; k++) { const t = k / 6; cp.push(new THREE.Vector3(0, -(v.claw === 'hook' ? 1.6 : .8) * t * t, t * (v.claw === 'hook' ? 1.6 : 2.2))); }
    const cg = tube(cp, rad * .78, v.claw === 'broken' ? rad * .5 : .02, 7, .05, seed + 99 + bx); cl.add(new THREE.Mesh(cg, M.claw)); tips.push(cl);
    fingers.push({ name, segs, thumb, base: root.rotation.clone(), ph: r() * 6.28 }); }
  /* поза: тянется, лежит руиной (окаменела, наполовину в земле), ворота (два пальца-арки), спит (свернулась) */
  const state = { curl: v.pose === 'sleep' ? 1 : v.pose === 'ruin' ? .25 : .45, open: 0, rise: v.pose === 'reach' ? 0 : 1, wake: 0, scrape: 0 };
  /* основа позы: тянется — ладонь вверх-вперёд из-под земли; ворота — стоит ребром, пальцы аркой; спит — ладонь вверх, пальцы сомкнуты; руина — на боку, вросла */
  if (v.pose === 'ruin') { wrist.rotation.set(-1.35, r() * 6.28, (r() - .5) * .5); }
  if (v.pose === 'gate') { wrist.rotation.set(-1.57, 0, 0); wrist.position.y = 1; }
  if (v.pose === 'sleep') { wrist.rotation.set(.1, 0, 0); wrist.position.y = .55 * v.thick; }
  const tmp = new THREE.Vector3(), tip = new THREE.Vector3();
  function pose(t) { const breathe = Math.sin(t * .55) * .5 + .5;
    for (const f of fingers) f.segs.forEach((s, k) => { const scr = state.scrape * Math.max(0, Math.sin(t * 9 + f.ph + k)) * .35, c = state.curl + (k ? .12 : 0) + breathe * .06 + scr - state.open * .9; s.rotation.x = c * (f.thumb ? .45 : .62); if (!k && !f.thumb) s.rotation.y = state.open * (f.base.y > 0 ? .3 : -.3); });
    palm.position.y = Math.sin(t * .55) * .12; }
  function update(dt, t, hero) { if (v.pose === 'ruin') { pose(0); return; }
    const local = hero ? group.worldToLocal(tmp.copy(hero)) : null, d = local ? Math.hypot(local.x, local.z) * v.scale : 99;
    if (v.pose === 'reach') { state.rise += (Math.min(1, Math.max(0, (24 - d) / 10)) - state.rise) * (1 - Math.exp(-dt * .6)); wrist.position.y = -11 + state.rise * 12.5;
      if (local) { const yaw = Math.atan2(local.x, local.z); wrist.rotation.y += Math.atan2(Math.sin(yaw - wrist.rotation.y), Math.cos(yaw - wrist.rotation.y)) * (1 - Math.exp(-dt * .8)); wrist.rotation.x = -1.35 + Math.min(.55, Math.max(0, (14 - d) / 14)); }
      state.curl += ((d < 9 ? .75 : .35) - state.curl) * (1 - Math.exp(-dt * 1.2)); state.scrape += ((d < 11 ? 1 : 0) - state.scrape) * (1 - Math.exp(-dt * 2)); }
    if (v.pose === 'gate') { state.curl = .62; state.open += ((d < 9 ? 1 : 0) - state.open) * (1 - Math.exp(-dt * 1.4)); }
    if (v.pose === 'sleep') { state.curl += ((state.wake > 0 ? .9 : .12 + Math.sin(t * .3) * .03) - state.curl) * (1 - Math.exp(-dt * 3)); state.wake = Math.max(0, state.wake - dt); }
    pose(t); }
  /* достаёт ли до героя: самый близкий кончик когтя ближе 1.6 м */
  function reach(hero) { let best = 99; for (const c of tips) { c.getWorldPosition(tip); best = Math.min(best, tip.distanceTo(hero)); } return best; }
  /* все куски — в две сетки со скелетом (кожа и когти): 2 отрисовки на руку вместо двадцати */
  group.updateMatrixWorld(true); const bones = []; wrist.traverse(b => { if (b.isBone) bones.push(b); }); const inv = new THREE.Matrix4().copy(group.matrixWorld).invert(), parts = { skin: [], claw: [] };
  wrist.traverse(m => { if (!m.isMesh) return; const g = m.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld)), bi = bones.indexOf(m.parent), n = g.attributes.position.count;
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Array(n * 4).fill(0).map((_, k) => k % 4 ? 0 : bi), 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Array(n * 4).fill(0).map((_, k) => k % 4 ? 0 : 1), 4));
    parts[m.material === M.claw ? 'claw' : 'skin'].push(g); m.geometry.dispose(); });
  const drop = []; wrist.traverse(m => { if (m.isMesh) drop.push(m); }); drop.forEach(m => m.parent.remove(m));
  const skeleton = new THREE.Skeleton(bones);
  for (const [k, list] of Object.entries(parts)) { if (!list.length) continue; const sm = new THREE.SkinnedMesh(merge(list), M[k]); group.add(sm); sm.updateMatrixWorld(true); sm.bind(skeleton); sm.frustumCulled = false; }
  pose(0);
  let tris = 0; group.traverse(m => { if (m.isMesh) tris += m.geometry.index.count / 3; });
  return { group, variant: v, state, update, reach, wet: w => { M.uWet.value = w; }, tris }; }
return { make, LOOKS, RIG };
});
if (typeof module !== 'undefined') module.exports = { ArchGiant };
