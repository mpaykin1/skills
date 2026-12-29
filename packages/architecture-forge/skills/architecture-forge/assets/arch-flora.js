/* Кузница архитектуры — трава и папоротник («Синий туман», идея 7).
   Трава помнит шаги: шейдер знает 16 последних точек следа героя со временем; трава у следа ложится от него и медленно (≈10 с) встаёт.
   Где никто не ходит (трафик 0, мох) — папоротник; на маршруте трава низкая и редкая. Всё на видеокарте: 2 отрисовки, ветер и след в вершинном шейдере.
   Разное по seed: густота, рост, число листьев папоротника, изгиб, оттенок. ArchFlora({THREE}).make(L, style, uniforms) → { group, update(dt, t, hero), count } */
const ArchFlora = ({ THREE }) => {
const F = ArchForge, TR = 16;

/* пучок травы: 5–7 изогнутых сужающихся лезвий; цвет от тёмного корня к светлому кончику */
function tuftGeo(q, n) { const P = [], Col = [], H = [];
  for (let b = 0; b < n; b++) { const a = q.r(0, 6.28), lean = q.r(.15, .45), h = q.r(.28, .55), w = q.r(.035, .06), ox = Math.cos(a) * q.r(0, .07), oz = Math.sin(a) * q.r(0, .07), seg = 3;
    const pt = (k, side) => { const t = k / seg, wide = w * (1 - t) * side; return [ox + Math.cos(a) * lean * t * t * h + Math.sin(a) * wide, h * t, oz + Math.sin(a) * lean * t * t * h - Math.cos(a) * wide]; };
    for (let k = 0; k < seg; k++) { const a0 = pt(k, -1), a1 = pt(k, 1), b0 = pt(k + 1, -1), b1 = pt(k + 1, 1); P.push(...a0, ...a1, ...b1, ...a0, ...b1, ...b0); for (const v of [k, k, k + 1, k, k + 1, k + 1]) { const t = v / seg; Col.push(.72 + .45 * t); H.push(t); } } }
  return { P, Col, H }; }
/* папоротник: 5–8 дуговых листьев, на каждом листочки-ромбы, к концу мельче */
function fernGeo(q, n) { const P = [], Col = [], H = [], L0 = q.r(.55, .9);
  for (let f = 0; f < n; f++) { const a = f / n * 6.28 + q.r(-.25, .25), arch = q.r(.5, .85), len = L0 * q.r(.8, 1.1), ca = Math.cos(a), sa = Math.sin(a), K = 7;
    const at = t => { const r = len * t, y = len * (Math.sin(t * Math.PI * .5) * arch * .75 - t * t * .35); return [ca * r, Math.max(.01, y), sa * r]; };
    for (let k = 1; k <= K; k++) { const t = k / (K + 1), c = at(t), d = at(t + .06), lw = .09 * (1 - t * .7) * len, tip = [d[0], d[1], d[2]];
      for (const side of [-1, 1]) { const ox = -sa * lw * side, oz = ca * lw * side, out = [c[0] + ox, c[1] - .02 * t, c[2] + oz];
        P.push(...c, ...out, ...tip); for (const v of [t, t + .05, t + .06]) { Col.push(.7 + .45 * v); H.push(Math.min(1, v * 1.2)); } } }
    const s0 = at(0), s1 = at(.95), wv = .012; P.push(s0[0] - sa * wv, s0[1], s0[2] + ca * wv, s0[0] + sa * wv, s0[1], s0[2] - ca * wv, ...s1); Col.push(.62, .62, .95); H.push(0, 0, 1); }
  return { P, Col, H }; }

function geo(g) { const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(g.P, 3)); G.setAttribute('aShade', new THREE.Float32BufferAttribute(g.Col, 1)); G.setAttribute('aH', new THREE.Float32BufferAttribute(g.H, 1)); const N = new Float32Array(g.P.length); for (let k = 1; k < N.length; k += 3) N[k] = 1; G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); /* нормаль вверх: трава освещена как земля под ней, без чёрных изнанок */ return G; }

function make(L, st, U = {}) { const q = F.rng(F.hash(L.seed, L.type, 'flora')), group = new THREE.Group(); group.name = 'arch-flora';
  const dens = q.r(.7, 1.3), tall = q.r(.8, 1.35), onR = new Set(L.route.map(s => L.id(s))), tr = L.traffic || new Map();
  const solid = L.parts.filter(p => p.p && p.s && p.solid !== false && p.shape !== 'none');
  const inside = (x, y, z) => solid.some(p => { const w = Math.max(p.s[0], p.s[2] ?? p.s[0]) / 2 + .1; return Math.abs(p.p[0] - x) < w && Math.abs(p.p[2] - z) < w && p.p[1] - .2 < y + .3 && p.p[1] + (p.s[1] || 0) > y; });
  /* кучками, а не ковром: гладкое поле густоты по seed, трава гуще в пятнах, между ними плешь */
  const ph = [q.r(0, 9), q.r(0, 9), q.r(.18, .32), q.r(.22, .4)], clump = (x, z) => Math.max(0, .5 + .5 * Math.sin(x * ph[2] + ph[0]) * Math.sin(z * ph[3] + ph[1]) + .35 * Math.sin((x + z) * .53 + ph[1]));
  const grass = [], fern = [];
  for (const s of L.nodes()) { if (s.ramp >= 0 || s.kind === 'stair' || s.mat === F.M.water || s.mat === F.M.metal || L.type === 'forest' && s.mat === F.M.soil) continue; /* мокрая тропа леса — без травы */ const green = s.kind === 'ground' || (s.overgrow || 0) > .25 || s.mat === F.M.soil || s.mat === F.M.moss; if (!green) continue;
    const t = tr.get(L.id(s)) || 0, route = onR.has(L.id(s)), y = L.top(s);
    const cl = clump(L.cx(s.i), L.cz(s.j)), nG = Math.round((route ? .6 : 4.2 * cl * cl * (1 - t * .6)) * dens * (s.kind === 'ground' ? 1 : .7) + q.r(0, .9)), nF = !route && t < .05 && (s.overgrow > .3 || s.kind === 'ground') && q.yes(.38 * dens) ? 1 : 0;
    for (let k = 0; k < nG; k++) { const u = q.r(.08, .92), v = q.r(.08, .92), x = L.x0 + (s.i + u) * F.C, z = L.z0 + (s.j + v) * F.C; if (route && Math.abs(u - .5) < .3 && Math.abs(v - .5) < .3) continue; if (!inside(x, y, z)) grass.push([x, y, z, q.r(0, 6.28), (route ? .45 : 1) * tall * q.r(.7, 1.3), q.r(-.06, .06)]); }
    for (let k = 0; k < nF; k++) { const x = L.x0 + (s.i + q.r(.25, .75)) * F.C, z = L.z0 + (s.j + q.r(.25, .75)) * F.C; if (!inside(x, y, z)) fern.push([x, y, z, q.r(0, 6.28), tall * q.r(.8, 1.25), q.r(-.08, .08)]); } }
  if (grass.length > 1400) grass.length = 1400; if (fern.length > 260) fern.length = 260;
  const trail = Array.from({ length: TR }, () => new THREE.Vector4(0, -999, 0, -99)), uni = { uTrail: { value: trail }, uT: { value: 0 }, uWind: { value: 1 }, ...U };
  const tint = new THREE.Color(st.mat.ground).lerp(new THREE.Color(st.mat.moss), .3).offsetHSL(q.r(-.02, .03), .05, .04), fernC = new THREE.Color(st.mat.moss).offsetHSL(q.r(-.03, .02), .04, .06);
  const mk = (G, list, color, stiff) => { if (!list.length) return null; const m = new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, dithering: true });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, uni);
      s.vertexShader = `attribute float aShade, aH; varying float vSh; uniform vec4 uTrail[${TR}]; uniform float uT, uWind; uniform vec4 aBr; uniform float aTime;\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vSh = aShade; vec3 root = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz; float h2 = aH * aH;
        /* след: ближняя свежая точка прижимает траву от себя; память ≈10 с */
        vec2 push = vec2(0.); float fl0 = 0.;
        for (int k = 0; k < ${TR}; k++) { vec4 p = uTrail[k]; vec2 d = root.xz - p.xz; float dist = length(d), age = uT - p.w; float f = exp(-age / 6.) * smoothstep(1.0, .25, dist) * step(abs(root.y - p.y), 1.2); if (f > fl0) { fl0 = f; push = d / max(dist, .05); } }
        float g = sin(uT * 1.3 + root.x * .37 + root.z * .21) * .6 + sin(uT * 2.7 + root.z * .5) * .25;
        vec3 wl = vec3(g * .09 * uWind * ${stiff.toFixed(2)}, 0., g * .05 * uWind * ${stiff.toFixed(2)}) * h2;
        transformed = transformed * vec3(1., 1. - .72 * fl0, 1.); mat3 imF = mat3(instanceMatrix); vec3 wpush = vec3(push.x, 0., push.y) * fl0 * .45 * aH;
        transformed += inverse(imF) * (wl + wpush);
        { float bd = min(1., length(root.xz - aBr.xy) / aBr.z); transformed.y += aBr.w * (1. - bd * bd) * (.5 + .5 * sin(aTime * .55)); }`);
      s.fragmentShader = 'varying float vSh;\n' + s.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( diffuse * vSh, opacity );'); };
    m.customProgramCacheKey = () => 'arch-flora' + stiff;
    const im = new THREE.InstancedMesh(G, m, list.length), o = new THREE.Object3D(); list.forEach((a, k) => { o.position.set(a[0], a[1], a[2]); o.rotation.set(a[5], a[3], a[5] * .7); o.scale.setScalar(a[4]); o.updateMatrix(); im.setMatrixAt(k, o.matrix); });
    im.computeBoundingSphere(); im.frustumCulled = false; group.add(im); return im; };
  const gm = mk(geo(tuftGeo(q, q.int(7, 10))), grass, tint, 1), fm = mk(geo(fernGeo(q, q.int(5, 8))), fern, fernC, .55);
  let last = new THREE.Vector3(0, -999, 0), wi = 0, time = 0;
  return { group, count: { grass: grass.length, fern: fern.length }, trail,
    update(dt, hero, wind = 1) { time += dt; uni.uT.value = time; uni.uWind.value = wind; if (hero && (hero.distanceTo(last) > .45)) { trail[wi].set(hero.x, hero.y, hero.z, time); wi = (wi + 1) % TR; last.copy(hero); } },
    dispose() { for (const m of [gm, fm]) if (m) { m.geometry.dispose(); m.material.dispose(); } } }; }
return { make }; };
if (typeof module !== 'undefined') module.exports = ArchFlora;
