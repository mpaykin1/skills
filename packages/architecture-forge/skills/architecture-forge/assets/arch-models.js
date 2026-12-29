/* Кузница архитектуры · модели владельца в уровнях (Three.js r150+).
   Лапа — его GLB из «Когтей тумана» (GiantMist_v42): кожа из древнего мокрого камня, когти из обсидиана, скелет MONSTER_RIG и анимация GIANT_REACH_BREATHE.
   Лес — его деревья, валуны и крепость из «Синего тумана» (NightForest_v9). Модели сжаты gltfpack, лежат в assets/models/*.glb; на страницу попадают как ArchModelData (scripts/models_data.mjs).
   const AM = ArchModels({ THREE, GLTFLoader, MeshoptDecoder, cloneSkinned: SkeletonUtils.clone });
   AM.hand(g, { ground, open, cut }) — g из L.giants (pose: reach | sleep | gate | ruin, pos, yaw, scale, seed); тот же интерфейс, что у ArchGiant: group, update, reach, state, wet, tris
   AM.forest(L, group, { cut, style }) — деревья, валуны и замки по L.forest (тип «Туманный лес»); update(t) качает кроны ветром */
var ArchModels = (o => {
'use strict';
const { THREE, GLTFLoader, MeshoptDecoder, cloneSkinned } = o;
const hash = (...a) => { let h = 2166136261; for (const v of a) { h ^= typeof v === 'number' ? Math.floor(v * 1000) : [...String(v)].reduce((s, c) => s * 31 + c.charCodeAt(0) | 0, 7); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = s => { const f = () => (s = Math.imul(s ^ s >>> 15, 2246822507) + 0x9e3779b9 >>> 0, (s >>> 8) / 16777216); f.r = (a, b) => a + (b - a) * f(); return f; };
const b64 = s => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; };
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const cache = {}; const load = key => cache[key] ??= (MeshoptDecoder.ready || Promise.resolve()).then(() => loader.parseAsync(b64(ArchModelData[key]), ''));
const api = { ready: null, loaded: 0 };

/* ПОВЕРХНОСТЬ ЛАПЫ — библиотека материалов GIANT MIST владельца, слово в слово (процедурный GLSL, без текстур) */
const GM_materialGLSL = `
varying vec3 vRestSurface;
float gmHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float gmNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(gmHash(i),gmHash(i+vec3(1,0,0)),f.x),mix(gmHash(i+vec3(0,1,0)),gmHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(gmHash(i+vec3(0,0,1)),gmHash(i+vec3(1,0,1)),f.x),mix(gmHash(i+vec3(0,1,1)),gmHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float gmAA(vec3 p){return 1.-smoothstep(.25,1.1,max(length(dFdx(p)),length(dFdy(p))));}
float gmGrain(vec3 p){return mix(.5,gmNoise(p),gmAA(p));}
`;
const GM_materials = { skin: `
vec3 gm_p=vRestSurface*3.2;
float gm_broad=gmNoise(gm_p*.48), gm_warp=gmNoise(gm_p*1.2);
vec3 gm_q=gm_p+vec3(gm_warp, gm_broad, gm_warp-gm_broad)*1.6;
float gm_folds=gmNoise(gm_q*vec3(1.5,3.4,1.5));
float gm_fissure=(1.-smoothstep(.014,.075,abs(gm_folds-.48)))*gmAA(gm_q*3.);
float gm_pores=gmGrain(gm_q*15.);
float gm_patches=gmNoise(gm_q*.72);
float gm_relief=.58*gm_folds+.14*gm_pores-.20*gm_fissure;
float gmRough=mix(.67,.96,gm_patches)-.18*gm_fissure;
vec3 gmTint=mix(vec3(.65,.78,.72),vec3(1.25,1.15,1.04),gm_broad);
diffuseColor.rgb*=gmTint*mix(.78,1.19,gm_folds)*mix(1.,.45,gm_fissure)*mix(.85,1.12,gm_pores);
`, claw: `
vec3 gm_p=vRestSurface*vec3(22.,3.,22.);
float gm_ridge=gmGrain(gm_p+vec3(gmNoise(gm_p*.25))*.7);
float gm_layers=gmNoise(vRestSurface*vec3(4.,11.,4.));
float gm_relief=.65*gm_ridge+.18*gm_layers;
float gmRough=mix(.27,.59,gm_ridge);
diffuseColor.rgb*=mix(vec3(.66,.74,.73),vec3(1.38,1.28,1.11),gm_ridge)*mix(.76,1.15,gm_layers);
` };
/* то же, что Ph() в GiantMist: рельеф кожи и когтей из шума, нормаль сдвигается по рельефу; плюс намокание в дождь */
function surface(m, kind, uWet) { if (m.userData.gmSurface) return; m.userData.gmSurface = kind; const strength = { skin: .070, claw: .035 }[kind];
  const prev = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { prev?.call(m, s, r); s.uniforms.gmWet = uWet;
    s.vertexShader = 'varying vec3 vRestSurface;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRestSurface=position;');
    s.fragmentShader = 'uniform float gmWet;\n' + GM_materialGLSL + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + GM_materials[kind] + 'diffuseColor.rgb*=1.-gmWet*.22;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(mix(roughnessFactor,gmRough,.75)-gmWet*.3,.12,1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 rx=cross(sy,normal),ry=cross(normal,sx);float det=dot(sx,rx);if(abs(det)>1e-7){vec3 bump=sign(det)*${strength.toFixed(3)}*(rx*dFdx(gm_relief)+ry*dFdy(gm_relief))/max(abs(det),1e-5);normal=normalize(normal-bump/max(1.,length(bump)*2.));}`); };
  const key = m.customProgramCacheKey.bind(m); m.customProgramCacheKey = () => key() + '-gm-' + kind; m.needsUpdate = true; }

/* ЛАПА: шаблон грузится один раз, каждая рука — клон со своим скелетом и своей анимацией */
const handTpl = {}; function handTemplate(key) { return handTpl[key] ??= load(key).then(gltf => { const uWet = { value: 0 }; const box = new THREE.Box3(); gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(m => { if (!m.isMesh) return; const claw = /keratin|claw/i.test(m.material.name) || /CLAW/.test(m.name); surface(m.material, claw ? 'claw' : 'skin', uWet); m.material.color.multiplyScalar(claw ? 1.4 : 1.75); /* в нашем свете тусклее, чем у него на светлом небе */ m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)); });
  const pb = new THREE.Vector3(); gltf.scene.traverse(b => { if (b.isBone && b.name === 'palm') b.getWorldPosition(pb); });
  return { gltf, uWet, box, palm: pb }; }); }
const TIP = /^(thumb|index|middle|ring|little)2$/, ROOT = /^(thumb|index|middle|ring|little)0$/;
function hand(g, ctx = {}) { const r = rng(hash('лапа', g.seed)), pose = g.pose, group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  /* масштаб: у владельца лапа 11 м в ширину при 1.25; у нас — по позе: тянущаяся 6–8 м, ворота и спящая 4–5 м */
  const lying = pose === 'palm' || pose === 'bridge';
  const S = lying ? (g.scale ?? .5) : pose === 'reach' ? .95 * (g.scale ?? .9) / .9 : pose === 'sleep' ? .42 * (g.scale ?? .3) / .3 : pose === 'gate' ? .48 * (g.scale ?? .38) / .38 : .5;
  const tint = new THREE.Color().setHSL(r.r(.4, .5), r.r(.02, .1), 1).lerp(new THREE.Color(1, 1, 1), .75);
  const h = { group, variant: { pose, scale: S, model: pose === 'reach' ? 'GiantMist_v42 · GIANT_HAND_SKIN' : 'GiantMist_v42 · облегчённая' }, state: { wake: 0, open: 0, rise: pose === 'reach' ? 0 : 1 }, tris: 0, ready: null,
    update() {}, reach: () => 99, wet: w => { h.wetV = w; if (h.uWet) h.uWet.value = w; } };
  const tips = [], roots = [], tip = new THREE.Vector3(), tmp = new THREE.Vector3(), home = new THREE.Vector3(...g.pos), pos = new THREE.Vector3(), q = new THREE.Quaternion();
  let mixer = null, act = null;
  h.ready = handTemplate(pose === 'reach' ? 'hand' : 'handLo').then(({ gltf, uWet, box, palm }) => { if (h.disposed) return; h.uWet = uWet; if (h.wetV != null) uWet.value = h.wetV;
    const inst = cloneSkinned(gltf.scene); inst.traverse(m => { if (m.isMesh) { m.frustumCulled = false; h.tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3; } if (m.isBone && TIP.test(m.name)) tips.push(m); if (m.isBone && ROOT.test(m.name)) roots.push(m); });
    /* модель стоит пальцами по +z, ладонью вниз (как у владельца) */
    const c = box.getCenter(new THREE.Vector3()); inst.position.set(-c.x, 0, -c.z); body.add(inst); body.scale.setScalar(S);
    if (pose === 'sleep') { body.position.y = -box.min.y * S * .82; body.rotation.y = r.r(0, 6.28); }
    /* ладонь у пути: лежит на спине, ладонь вверх — по ней можно пройти, пальцы подняты к основанию пальцев; центр ладони — в центре площадки */
    if (pose === 'palm') { inst.position.set(0, 0, 0); body.rotation.z = Math.PI; body.position.set(palm.x * S, palm.y * S - .42, -palm.z * S + .3); body.rotation.x = r.r(-.06, .06); }
    /* палец-мост: лапа ладонью вниз через пропасть, тыльная сторона — дорога (сплющена по высоте), запястье у первой скалы, когти на дальней */
    if (pose === 'bridge') { const Lz = box.max.z - box.min.z, k = (g.len ?? 10) / Lz, sy = .42; inst.position.set(0, 0, 0); body.scale.set(k, k * sy, k); body.position.set(-c.x * k, -box.max.y * k * sy - .03, -box.min.z * k); }
    if (pose === 'gate') { body.rotation.x = -Math.PI / 2; body.position.y = -(box.min.z - c.z) * S * .72; body.position.z = .25; }
    if (pose === 'ruin') { body.rotation.set(r.r(-.6, -.3), r.r(0, 6.28), r.r(-.3, .3)); body.position.y = -box.min.y * S * .3; }
    mixer = new THREE.AnimationMixer(inst); if (gltf.animations[0]) { act = mixer.clipAction(gltf.animations[0]); act.play(); act.time = r.r(0, gltf.animations[0].duration); act.timeScale = pose === 'sleep' ? .28 : pose === 'gate' ? .45 : pose === 'ruin' ? 0 : lying ? 0 : r.r(.85, 1.1); /* лежащие лапы окаменели: поза — свой кадр его анимации по seed */ }
    mixer.update(0);
    if (pose === 'palm') { /* центр ладони после позы — точно в центр площадки, чуть ниже её пола */ let pb = null; inst.traverse(b => { if (b.isBone && b.name === 'palm') pb = b; }); if (pb) { group.updateMatrixWorld(true); const P = pb.getWorldPosition(new THREE.Vector3()), T = home.clone(); T.y -= .45; body.position.add(group.worldToLocal(T).sub(group.worldToLocal(P))); } } });
  /* тянущаяся лапа висит в тумане над пустым местом; когда путник рядом и над ним открытое небо — медленно плывёт и зависает над ним, пальцы к нему; как в GiantMist: вес, качание, крен */
  const hover = r.r(4.6, 5.6), lag = r.r(.5, .75), cam = new THREE.Vector3();
  if (pose === 'reach') { pos.copy(home); pos.y = (ctx.ground ? ctx.ground(home.x, home.z) : home.y) + hover + 4; group.position.copy(pos); group.rotation.y = g.yaw ?? r.r(0, 6.28); }
  else { group.position.copy(home); group.rotation.y = g.yaw || 0; }
  h.update = (dt, t, hero) => { if (!mixer) return; dt = Math.min(dt, .1);
    if (pose === 'reach') { const near = hero ? Math.hypot(hero.x - home.x, hero.z - home.z) : 99, sky = hero && (!ctx.open || ctx.open(hero.x, hero.z, hero.y));
      h.state.rise += ((near < 26 && sky ? 1 : 0) - h.state.rise) * (1 - Math.exp(-dt * .8));
      let tx = home.x, tz = home.z, ty = (ctx.ground ? ctx.ground(home.x, home.z) : home.y) + hover + 4 * (1 - h.state.rise);
      if (hero && h.state.rise > .02) { /* зависает перед путником со стороны взгляда камеры, пальцами к нему — лапа над головой и в кадре */
        let ux = hero.x - home.x, uz = hero.z - home.z, ahead = 2.2; if (ctx.camera) { ctx.camera.getWorldPosition(cam); ux = hero.x - cam.x; uz = hero.z - cam.z; if (cam.y - hero.y > 6) ahead = 4.8; /* камера сверху: лапа чуть дальше, чтобы когти висели над героем, а не закрывали его */ } const d = Math.hypot(ux, uz) || 1, k = h.state.rise; ux /= d; uz /= d; tx = home.x + (hero.x + ux * ahead - home.x) * k; tz = home.z + (hero.z + uz * ahead - home.z) * k; ty = ty * (1 - k) + (hero.y + hover) * k;
        const yaw = Math.atan2(hero.x - group.position.x, hero.z - group.position.z); group.rotation.y += Math.atan2(Math.sin(yaw - group.rotation.y), Math.cos(yaw - group.rotation.y)) * (1 - Math.exp(-dt * .7)); }
      const f = 1 - Math.exp(-dt * lag); group.position.x += (tx - group.position.x) * f; group.position.z += (tz - group.position.z) * f; group.position.y += (ty + .3 * Math.sin(t * .65) - group.position.y) * f * 1.6;
      group.rotation.z = -.075 + .018 * Math.sin(t * .62); group.rotation.x = .05 * Math.sin(t * .41); }
    if (pose === 'gate') { const d = hero ? Math.hypot(hero.x - home.x, hero.z - home.z) : 99; h.state.open += ((d < 9 ? 1 : 0) - h.state.open) * (1 - Math.exp(-dt * 1.4)); body.rotation.x = -Math.PI / 2 - h.state.open * .45; h.base ??= group.position.clone(); group.position.copy(h.base); group.translateZ(-h.state.open * 1.2); }
    if (pose === 'sleep') { h.state.wake = Math.max(0, h.state.wake - dt); if (act) act.timeScale += ((h.state.wake > 0 ? 1.8 : .28) - act.timeScale) * (1 - Math.exp(-dt * 4)); body.position.y += 0; }
    mixer.update(dt); };
  h.reach = hero => { if (!tips.length) return 99; let best = 99; for (const c of tips) { c.getWorldPosition(tip); best = Math.min(best, tip.distanceTo(hero)); } return best; };
  h.dispose = () => { h.disposed = true; mixer?.stopAllAction(); };
  return h; }

/* ЛЕС «Синего тумана»: деревья, валуны и крепость владельца; каждое дерево — свой вид, поворот, рост и наклон по seed; кроны качаются ветром на видеокарте */
function forest(L, root, ctx = {}) { const F = L.forest; if (!F) return null; const out = { tris: 0, draws: 0, update() {}, ready: null }, uT = { value: 0 }, uW = { value: 1 };
  const st = ctx.style || {}, wood = new THREE.Color(st.mat?.wood ?? 0x2a2a2c), stone = new THREE.Color(st.mat?.stone ?? 0x5d6a70);
  const mat = (base, sway, tintK) => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, dithering: true, side: THREE.DoubleSide }); m.color.setRGB(1, 1, 1).lerp(base, tintK);
    if (sway) { m.onBeforeCompile = s => { s.uniforms.uT = uT; s.uniforms.uW = uW; s.vertexShader = 'uniform float uT,uW;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  { vec3 ip=vec3(0.);
#ifdef USE_INSTANCING
  ip=instanceMatrix[3].xyz;
#endif
  float hh=max(0.,position.y)/16., k=hh*hh*uW; transformed.x+=(sin(uT*.62+ip.x*.21+ip.z*.13)*.32+sin(uT*1.7+ip.z*.5+position.y*.4)*.06)*k; transformed.z+=(cos(uT*.47+ip.z*.19)*.24+cos(uT*1.3+ip.x*.4+position.y*.3)*.05)*k; }`); }; m.customProgramCacheKey = () => 'nf-sway'; }
    ctx.cut?.(m); if (sway) { const k = m.customProgramCacheKey; m.customProgramCacheKey = () => k() + '-nf'; } return m; };
  const inst = (geo, m, list, name) => { if (!list.length) return; const im = new THREE.InstancedMesh(geo, m, list.length), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    list.forEach((p, k) => { E.set(p.tilt?.[0] ?? 0, p.yaw ?? 0, p.tilt?.[1] ?? 0); Q.setFromEuler(E); M4.compose(new THREE.Vector3(p.x, p.y, p.z), Q, new THREE.Vector3(p.s * (p.flip ? -1 : 1), p.s * (p.sy ?? 1), p.s)); im.setMatrixAt(k, M4); });
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.name = name; root.add(im); out.draws++; out.tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3 * list.length; };
  out.ready = Promise.all([load('trees'), load('stone')]).then(([T, S]) => { if (out.disposed) return; const byName = (g, n) => { let m = null; g.scene.traverse(x => { if (!m && x.isMesh && (x.name === n || x.parent?.name === n || x.material?.name === n)) m = x; }); return m; };
    /* в float и в мировые координаты узла: gltfpack хранит позиции целыми числами, а масштаб — в узле */
    const bake = m => { if (!m) return null; m.updateWorldMatrix(true, false); const g = new THREE.BufferGeometry(), get = ['getX', 'getY', 'getZ', 'getW'];
      for (const n of ['position', 'normal', 'color']) { const a = m.geometry.attributes[n]; if (!a) continue; const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = a[get[c]](i); g.setAttribute(n, new THREE.BufferAttribute(f, a.itemSize)); }
      g.setIndex(m.geometry.index); g.applyMatrix4(m.matrixWorld); return g; };
    const tm = mat(wood, true, .35), sm = mat(stone, false, .35), km = mat(stone, false, .25);
    for (let t = 0; t < 9; t++) { const m = byName(T, 'tree' + t); if (m) inst(bake(m), tm, F.trees.filter(p => p.t === t), 'nf-tree' + t); }
    for (let t = 0; t < 8; t++) { const m = byName(S, 'rock' + t); if (m) inst(bake(m), sm, F.rocks.filter(p => p.t === t), 'nf-rock' + t); }
    const keep = byName(S, 'keep'); if (keep) inst(bake(keep), km, F.keeps, 'nf-keep');
    out.update = (t, wind = 1) => { uT.value = t; uW.value = wind; }; });
  out.dispose = () => { out.disposed = true; };
  return out; }

/* для второго движка (WebGL2 «Живых полей»): лежащие и стоящие лапы в их текущей позе — треугольниками в мире */
function bakeTris(list) { const out = [], v = new THREE.Vector3(); for (const { g, h } of list || []) { if (!['palm', 'bridge', 'gate', 'sleep'].includes(g.pose)) continue; h.group.updateMatrixWorld(true);
    h.group.traverse(m => { if (!m.isSkinnedMesh) return; const geo = m.geometry, idx = geo.index, n = idx ? idx.count : geo.attributes.position.count, C = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) { m.getVertexPosition(idx ? idx.getX(k) : k, v); v.applyMatrix4(m.matrixWorld); C[k * 3] = v.x; C[k * 3 + 1] = v.y; C[k * 3 + 2] = v.z; }
      const claw = m.material.userData.gmSurface === 'claw'; out.push({ C, color: claw ? [.09, .1, .1] : [.36, .39, .37] }); }); }
  return out; }
api.bakeTris = bakeTris;
api.hand = hand; api.forest = forest; api.preload = () => api.ready ??= Promise.all(['hand', 'handLo', 'trees', 'stone'].map(load)).then(() => { api.loaded = 1; });
return api;
});
if (typeof module !== 'undefined') module.exports = { ArchModels };
