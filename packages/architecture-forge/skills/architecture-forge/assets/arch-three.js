/* Кузница архитектуры · слой Three.js (r140+). Нужны arch-core.js, arch-types.js, arch-mesh.js; для жизни — life-core.js и life-three.js.
   const A = ArchThree({ THREE, scene, camera });
   const v = A.show(ArchForge.level('castle', 7), { style: 'noir', life: true, decor: true });
   v.ground(x, z, y) — пол под героем · v.update(dt, heroPos) — один раз за кадр · v.dispose() */
var ArchThree = (o => {
'use strict';
const { THREE, scene, camera } = o, F = ArchForge, M = F.M;
/* Форма и стиль — разные настройки: одна и та же геометрия днём, в нуаре, в хорроре и вокселями */
const STYLES = {
  day: { sky: 0xb9cbe0, fog: [0xb9cbe0, 40, 190], sun: [0xfff1dc, 2.1], hemi: [0xdbe8ff, 0x6a5a48, 1.1], lampK: .6,
    mat: { stone: 0xb3a895, brick: 0xa8603f, plaster: 0xd8cfbd, concrete: 0xa9a7a0, metal: 0x6f7478, wood: 0x8a6440, roof: 0x7d3b2c, glass: 0x364856, rock: 0x8f857a, ground: 0x7c8a4e, water: 0x4f7f96, cloth: 0xb2453a, lamp: 0xffe2a0, dark: 0x2c2a28, asphalt: 0x4a4a4c, soil: 0x7a6a4a, moss: 0x5d7a2e } },
  noir: { sky: 0x1a2030, fog: [0x1a2030, 22, 120], sun: [0x8fa6d8, .9], hemi: [0x3a4a6a, 0x0c0e14, .9], lampK: 1.4,
    mat: { stone: 0x5b6272, brick: 0x5a3a38, plaster: 0x707686, concrete: 0x5e6370, metal: 0x3c4250, wood: 0x4a3a32, roof: 0x2e2a36, glass: 0x1b2433, rock: 0x434a58, ground: 0x2c3340, water: 0x1c2a3c, cloth: 0x8a2a36, lamp: 0xffcf7a, dark: 0x111318, asphalt: 0x2a2d34, soil: 0x3a3630, moss: 0x3c5236 } },
  horror: { sky: 0x2a2f26, fog: [0x2a2f26, 12, 80], sun: [0xb8c2a0, .55], hemi: [0x56604a, 0x141410, .8], lampK: 1.2,
    mat: { stone: 0x6d6c5c, brick: 0x5e4034, plaster: 0x7c7a66, concrete: 0x666656, metal: 0x4a4a40, wood: 0x4a3c2c, roof: 0x3a3028, glass: 0x23281e, rock: 0x55554a, ground: 0x3c4032, water: 0x2c3a2e, cloth: 0x6a2420, lamp: 0xff9a5a, dark: 0x141410, asphalt: 0x34342e, soil: 0x3e382c, moss: 0x48602c } } };
STYLES.voxel = { ...STYLES.day, voxel: true };
/* «только фонарь»: мир почти чёрный, видно лишь то, что освещает фонарь путника; окна и лампы еле тлеют */
STYLES.lantern = { sky: 0x05070b, fog: [0x05070b, 5, 38], sun: [0x41506e, .1], hemi: [0x1a2232, 0x030405, .2], lampK: .55, lantern: true, mat: { ...STYLES.noir.mat, stone: 0x8a90a0, plaster: 0x9aa0ae, ground: 0x46505e, wood: 0x6a5446, moss: 0x4c6a42 } };
/* «Синий туман» (NightForest_v9 владельца): сине-зелёный туман, мокрая тропа светлее земли, тёмные стволы, фонари тёплые */
STYLES.mist = { sky: 0x2a4f57, fog: [0x2a4f57, 9, 78], sun: [0xa9d2dc, .7], hemi: [0x86b4bc, 0x14222a, 1.25], lampK: 1.35, mat: { ...STYLES.noir.mat, stone: 0x66737a, plaster: 0x7c8a90, ground: 0x344a52, soil: 0x7d98a2, rock: 0x6a7a82, wood: 0x3a3d40, moss: 0x38524a, water: 0x29505c, dark: 0x0e1316, lamp: 0xd8f0e8 } };
const shown = [];
function show(L, opt = {}) { const st = STYLES[opt.style || L.style || 'day'] || STYLES.day, group = new THREE.Group(); group.name = 'arch-' + L.type; scene.add(group);
  const MOD = o.models && typeof ArchModelData !== 'undefined' && opt.models !== false ? o.models : null; /* с моделями лапы из стержней и камня (gm) не рисуются — вместо них его лапа */
  const ALP = L.afterlight && typeof makeGothicPool === 'function' && opt.afterlight !== false, B = ArchMesh.build(L, { decor: opt.decor !== false, zguard: opt.zguard !== false, skip: ALP || MOD ? (p => ALP && p.al || MOD && p.gm) : null, skipFloor: ALP ? (t => t.kind === 'floor') : null }), /* пол купален рисует оригинал */ kit = B.kit, mats = [], meshes = new Map();
  scene.background = new THREE.Color(st.sky);
  /* туман своей густоты у каждого типа (подземелье и собор густые, крыши и город прозрачные), ±15% по seed, и медленно дышит */
  const FOGK = { forest: 1, dungeon: .55, cathedral: .7, flooded: .75, ruins: .8, bridges: .85, househouse: .9, castle: 1, rockcity: 1, station: 1.1, city: 1.2, roofs: 1.3 }, fq = F.rng(F.hash(L.seed, 'fog')), fk = (FOGK[L.type] ?? 1) * fq.r(.85, 1.15) * (opt.fogK ?? 1);
  const fog0 = [st.fog[1] * fk, st.fog[2] * fk]; scene.fog = new THREE.Fog(st.fog[0], ...fog0); const fogPh = fq.r(0, 6.28), fogA = fq.r(.06, .14);
  const sun = new THREE.DirectionalLight(...st.sun); sun.position.set(-40, 70, 30); const hemi = new THREE.HemisphereLight(...st.hemi); group.add(sun, hemi);
  /* срез: всё, что встаёт между камерой и героем выше его головы, не рисуется — герой всегда виден */
  const br = L.breathe, cutU = { aCam: { value: new THREE.Vector3() }, aHero: { value: new THREE.Vector3(0, -999, 0) }, aBr: { value: new THREE.Vector4(br?.x ?? 0, br?.z ?? 0, br?.r ?? 1, br ? br.amp : 0) }, aTime: { value: 0 }, aRain: { value: 0 } };
  /* дождь по материалам (Когти тумана, 7): решается по seed и стилю; мокрый камень темнее, по стенам потёки */
  const rainQ = F.rng(F.hash(L.seed, 'rain')), rain = opt.rain ?? (!['dungeon', 'baths'].includes(L.type) && rainQ.yes({ day: .2, noir: .7, horror: .5, lantern: .4 }[opt.style || L.style] ?? 0)); cutU.aRain.value = rain ? 1 : 0;
  /* дышащая земля: рука под двором поднимает и опускает всё в круге, плавно к краю; герой стоит на той же высоте (view.breatheAt) */
  const breatheAt = (x, z, t) => br ? br.amp * (1 - Math.min(1, Math.hypot(x - br.x, z - br.z) / br.r) ** 2) * (.5 + .5 * Math.sin(t * .55)) : 0;
  const cut = m => { const old = m.onBeforeCompile; m.onBeforeCompile = s => { old?.(s); Object.assign(s.uniforms, cutU); s.vertexShader = 'varying vec3 aW;uniform vec4 aBr;uniform float aTime;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec3 wq=(modelMatrix*vec4(transformed,1.)).xyz; float bd=min(1.,length(wq.xz-aBr.xy)/aBr.z); transformed.y+=aBr.w*(1.-bd*bd)*(.5+.5*sin(aTime*.55)); }').replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n#ifdef USE_INSTANCING\naW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;\n#else\naW=(modelMatrix*vec4(transformed,1.)).xyz;\n#endif');
      s.fragmentShader = 'varying vec3 aW;uniform vec3 aCam,aHero;uniform float aRain;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  if (aRain > 0.) { vec3 wn = normalize(cross(dFdx(aW), dFdy(aW))); float vert = 1. - abs(wn.y), u = dot(aW.xz, normalize(vec2(-wn.z, wn.x) + 1e-4)); float stripe = fract(sin(floor(u * 5.) * 91.3) * 437.5); float streak = smoothstep(.55, .9, stripe) * (.6 + .4 * sin(aW.y * .9 + stripe * 6.));
    diffuseColor.rgb *= 1. - aRain * (.1 + .25 * vert * streak); }`).replace('void main() {', `void main() {
  { vec3 d=aCam-aHero; float t=clamp(dot(aW-aHero,d)/dot(d,d),0.,1.); vec3 q=aHero+d*t; float r=length(aW-q); if(aW.y>aHero.y+1.25&&t>.06&&r<2.6+t*2.2) discard; }`); }; m.customProgramCacheKey = () => 'arch-cut'; };
  let vox = null; if (st.voxel) vox = voxelize(kit);
  const src = vox || kit, byMat = new Map(); for (let t = 0; t < src.K.length; t++) { const k = src.K[t]; (byMat.get(k) || byMat.set(k, []).get(k)).push(t); }
  const moss = new THREE.Color(st.mat.moss), tmp = new THREE.Color();
  for (const [k, list] of byMat) { const name = F.MAT[k], pos = new Float32Array(list.length * 9), colr = new Float32Array(list.length * 9), base = new THREE.Color(st.mat[name] ?? 0x888888);
    list.forEach((t, n) => { for (let v = 0; v < 9; v++) pos[n * 9 + v] = src.C[t * 9 + v]; tmp.copy(base).multiplyScalar(src.S[t]); if (src.G[t] > 0) tmp.lerp(moss, Math.min(.8, src.G[t] * .7)); if (src.W[t] > 0 && name !== 'water') tmp.multiplyScalar(1 - src.W[t] * .25); for (let v = 0; v < 3; v++) tmp.toArray(colr, n * 9 + v * 3); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(colr, 3)); g.computeVertexNormals(); g.computeBoundingSphere();
    const glow = name === 'lamp', water = name === 'water', m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: glow ? new THREE.Color(st.mat.lamp).multiplyScalar(st.lampK) : 0x000000, transparent: water, opacity: water ? .82 : 1, dithering: true }); /* дизеринг: в темноте свет фонаря без колец-ступенек */
    if (name !== 'ground' && name !== 'water' && name !== 'rock' || name === 'rock' && L.type !== 'bridges') cut(m); else if (name === 'rock') cut(m);
    const mesh = new THREE.Mesh(g, m); mesh.name = 'arch-' + name; mesh.userData.mat = name; group.add(mesh); meshes.set(name, mesh); mats.push(m); }
  /* окна с огнём из «Бесконечной архитектуры»: стекло подсвечено у горящих окон */
  const lit = L.parts.filter(p => p.shape === 'pane' && p.lit); if (lit.length && meshes.get('glass')) meshes.get('glass').material.emissive = new THREE.Color(st.mat.lamp).multiplyScalar(.08 * st.lampK);
  /* пол под героем на его высоте: та же логика, что у столкновений */
  const ground = (x, z, y = 99) => { const [i, j] = L.cellOf(x, z); let best = null; for (const s of L.slabs(i, j)) { const h = L.heightAt(s, F.clamp((x - L.x0) / F.C - i), F.clamp((z - L.z0) / F.C - j)); if (h <= y + .6 && (best === null || h > best)) best = h; } return best ?? (L.terrainH ? L.terrainH(x, z) : 0); };
  const blocked = (x, z, y) => { const [i, j] = L.cellOf(x, z); return !L.slabs(i, j).some(s => !s.blocked && Math.abs(s.y - (y ?? s.y)) < 1.2); };
  const view = { L, group, meshes, kit, decor: B.decor, zguard: B.zguard, style: st, ground, blocked, life: null, report: null,
    time: 0, giants: [], breatheAt: (x, z) => breatheAt(x, z, view.time),
    update(dt, hero) { view.time += dt; { const b = 1 + fogA * Math.sin(view.time * .09 + fogPh) * Math.sin(view.time * .023 + fogPh * 2); scene.fog.near = fog0[0] * b; scene.fog.far = fog0[1] * b; } cutU.aTime.value = view.time; if (hero) { cutU.aHero.value.copy(hero); camera.getWorldPosition(cutU.aCam.value); } if (view.life) view.life.update(dt); for (const g of view.giants) g.h.update(dt, view.time, hero); view.forest?.update(view.time, view.wind ?? 1); if (view.flora) view.flora.update(dt, hero, view.wind ?? 1); if (view.pool) view.pool.update(view.time); if (view.dolls) view.dolls.update(view.time, camera); },
    stats() { let draws = 0, tris = 0; group.traverse(m => { if (m.isMesh && m.visible) { draws++; tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 * (m.isInstancedMesh ? m.count : 1); } }); const l = view.life?.stats(); return { draws: draws + (l?.draws || 0), triangles: tris + (l?.triangles || 0), arch: { draws, tris }, life: l }; },
    dispose() { for (const g of view.giants) g.h.dispose?.(); view.forest?.dispose(); view.pool?.dispose(); view.dolls?.dispose(); if (view.life) view.life.dispose(); scene.remove(group); group.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); } };
  /* ЖИЗНЬ: архитектура отдаёт список мест, life-forge включает подходящие приёмы */
  if (opt.life !== false && typeof LifeThree !== 'undefined') { const life = LifeThree({ THREE, scene, camera, seed: L.seed, hero: opt.hero || (() => null), ground, palette: { dark: st.mat.dark, warm: st.mat.cloth, green: st.mat.moss, mid: st.mat.stone, light: st.mat.plaster, glow: st.mat.lamp } });
    for (const [name, kind] of [['stone', 'stone'], ['brick', 'stone'], ['plaster', 'plaster'], ['concrete', 'concrete'], ['metal', 'metal'], ['wood', 'wood'], ['rock', 'stone']]) if (meshes.get(name)) life.patina(meshes.get(name), { kind, strength: .55 + .4 * (L.years ? 1 : 0), base: 0 });
    view.report = life.fromSpots(L.spots, { blocked, air: { day: 'leaf', noir: 'dust', horror: 'ash', voxel: 'leaf', lantern: 'dust' }[opt.style || L.style] || 'leaf' }); view.life = life; if (opt.lifeOn === false) life.enabled = false; }
  /* СУЩЕСТВА «Когтей тумана»: руки строятся генератором по seed, места выбрал уровень (L.giants) */
  view.models = !!MOD;
  /* над пустым местом открытое небо: над героем нет пола следующего яруса и крыши — туда лапа может спуститься */
  const open = (x, z, y) => { const [i, j] = L.cellOf(x, z); if (L.slabs(i, j).some(t => t.y > y + 1.2)) return false; for (const p of L.parts) { if (!p.p || p.part === 'far' || p.solid === false && p.shape !== 'box') continue; const sx = p.s?.[0] ?? (p.r ? p.r * 2 : 0), sz = p.s?.[2] ?? sx; if (Math.max(sx, sz) < 1.6) continue; const c = Math.cos(p.yaw || 0), sn = Math.sin(p.yaw || 0), dx = x - p.p[0], dz = z - p.p[2], lx = dx * c - dz * sn, lz = dx * sn + dz * c; if (Math.abs(lx) < sx / 2 + .6 && Math.abs(lz) < sz / 2 + .6 && p.p[1] + (p.s?.[1] ?? p.h ?? 0) > y + 2.6) return false; } return true; }; /* над головой только то, в чьём следе стоит герой: крыша, перекрытие, арка; стены сбоку и фонари не мешают */
  if (MOD) for (const p of L.parts) if (p.hand) { const h = MOD.hand(p.hand, {}); group.add(h.group); view.giants.push({ g: p.hand, h }); } /* ладонь у пути и палец-мост — тоже его лапа */
  if (opt.giants !== false && MOD && L.giants) for (const g of L.giants) { const h = MOD.hand(g, { ground: (x, z) => ground(x, z, g.pos[1] + 1), open, camera }); if (g.pose === 'gate') { h.group.rotation.y = (g.yaw || 0) + Math.PI / 2; h.group.position.x -= Math.sin(h.group.rotation.y) * 2.4; h.group.position.z -= Math.cos(h.group.rotation.y) * 2.4; } group.add(h.group); view.giants.push({ g, h }); }
  else if (opt.giants !== false && typeof ArchGiant !== 'undefined' && L.giants) { const AG = ArchGiant({ THREE }); for (const g of L.giants) { const h = AG.make(g.seed, { pose: g.pose, scale: g.scale }); h.group.position.set(...g.pos); h.group.rotation.y = g.yaw || 0; if (g.pose === 'gate') { h.group.rotation.y = (g.yaw || 0) + Math.PI / 2; h.group.position.x -= Math.sin(h.group.rotation.y) * 2.4; h.group.position.z -= Math.cos(h.group.rotation.y) * 2.4; } group.add(h.group); view.giants.push({ g, h }); } }
  /* ЛЕС «Синего тумана»: деревья, валуны и замки владельца по местам из L.forest */
  if (L.forest && MOD) view.forest = MOD.forest(L, group, { cut, style: st });
  /* ворота руин на цели (Синий туман, 8): два столба из неровных барабанов, перемычка — стрельчатая из клиньев, ровная или переломленная; между ними туманная завеса — шаг в неё ведёт на следующий уровень */
  if (opt.portal !== false && L.marks.goal) { const g = L.marks.goal, R = L.route, pv = R[R.length - 2] || g, q = F.rng(F.hash(L.seed, 'portal')), yaw = Math.atan2(L.cx(g.i) - L.cx(pv.i), L.cz(g.j) - L.cz(pv.j)), y0 = L.top(g);
    const pg = new THREE.Group(); pg.position.set(L.cx(g.i), y0, L.cz(g.j)); pg.rotation.y = yaw; const kind = q.of(['arch', 'lintel', 'broken']), half = q.r(.95, 1.15), H = q.r(2.4, 3.1);
    const stone = new THREE.MeshLambertMaterial({ color: new THREE.Color(st.mat.stone).multiplyScalar(.9), dithering: true }), drum = new THREE.CylinderGeometry(.2, .23, 1, 7), blk = new THREE.BoxGeometry(1, 1, 1), parts = [];
    for (const sx of [-1, 1]) { let y = 0; const top = H * (kind === 'broken' && sx > 0 ? q.r(.55, .75) : 1); while (y < top - .05) { const h = Math.min(top - y, q.r(.35, .55)); parts.push([drum, sx * half + q.r(-.03, .03), y + h / 2, q.r(-.03, .03), 1 + q.r(-.06, .1), h, 1 + q.r(-.06, .1), q.r(0, 1)]); y += h; } }
    if (kind === 'arch') { const n = 9; for (let k = 0; k < n; k++) { const a0 = Math.PI * (k + .5) / n, rx = half, ry = q.r(.9, 1.3); parts.push([blk, Math.cos(a0) * rx, H + Math.sin(a0) * ry, 0, .34, .3, .42, -a0 + Math.PI / 2]); } }
    else if (kind === 'lintel') parts.push([blk, 0, H + .2, 0, half * 2 + .55, .38, .48, q.r(-.03, .03)]);
    else { parts.push([blk, -half * .45, H + .2, 0, half + .3, .36, .46, q.r(-.06, -.02)]); parts.push([blk, half * .25, H * .62 - .4, .25, half * .9, .32, .42, q.r(.5, .8)]); }
    cut(stone);
    /* две отрисовки на всю кладку ворот: барабаны и клинья — экземпляры */
    for (const G of [drum, blk]) { const list = parts.filter(p => p[0] === G); if (!list.length) continue; const im = new THREE.InstancedMesh(G, stone, list.length), o3 = new THREE.Object3D(); list.forEach(([, x, y, z, sx, sy, sz, rot], k) => { o3.position.set(x, y, z); o3.scale.set(sx, sy, sz); o3.rotation.set(0, G === blk ? 0 : rot, G === blk ? rot : 0); o3.updateMatrix(); im.setMatrixAt(k, o3.matrix); }); pg.add(im); }
    const veilC = { day: 0xcfe2ff, noir: 0x7fd6d0, horror: 0xb6d48a, voxel: 0xcfe2ff, lantern: 0xffd9a0 }[opt.style || L.style] ?? 0xcfe2ff;
    const vU = { uT: cutU.aTime, uC: { value: new THREE.Color(veilC) } }, veil = new THREE.Mesh(new THREE.PlaneGeometry(half * 2 - .3, H + (kind === 'arch' ? .9 : .1), 1, 1), new THREE.ShaderMaterial({ uniforms: vU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float uT;uniform vec3 uC;varying vec2 vU;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
        void main(){vec2 p=vU*vec2(2.,3.);float a=n(p+vec2(uT*.13,-uT*.21))*.6+n(p*2.1-vec2(uT*.07,uT*.17))*.4;float e=smoothstep(0.,.18,vU.x)*smoothstep(1.,.82,vU.x)*smoothstep(0.,.12,vU.y)*smoothstep(1.,.75,vU.y);gl_FragColor=vec4(uC*(.25+.55*a)*e,1.);}` }));
    veil.position.y = (H + (kind === 'arch' ? .9 : .1)) / 2; pg.add(veil); group.add(pg); view.portal = { group: pg, pos: pg.position.clone(), yaw, kind }; }
  /* окна живут (Синий туман, 10): часть окон тёмные ниши, часть тускло тлеет и медленно гаснет/зажигается, на части подоконников вороны — вертят головой, при подходе героя вспархивают */
  if (opt.windows !== false) { const q = F.rng(F.hash(L.seed, 'windows')), W = L.spots.filter(sp => sp.kind === 'window').map(sp => ({ p: sp.pos, n: sp.normal, w: sp.size[0], h: sp.size[1] }));
    let mx = 0, mz = 0, nn = 0; for (const t of L.nodes()) { mx += L.cx(t.i); mz += L.cz(t.j); nn++; } mx /= nn || 1; mz /= nn || 1;
    for (const p of L.parts) if (p.shape === 'lancet' && !p.sill) { const c = Math.cos(p.yaw || 0), sn = Math.sin(p.yaw || 0); let n = [-sn, 0, c]; if ((p.p[0] - mx) * n[0] + (p.p[2] - mz) * n[2] < 0) n = [sn, 0, -c]; W.push({ p: [p.p[0], p.p[1] + p.h * .45, p.p[2]], n, w: p.w, h: p.h * .9, lancet: true }); }
    const lit = [], crows = [], pLit = q.r(.18, .4), pCrow = q.r(.1, .25);
    for (const w of q.shuffle(W)) { const u = q(); if (u < pLit && lit.length < 40) lit.push(w); else if (u < pLit + pCrow && crows.length < 14 && w.p[1] < 30) crows.push(w); }
    const ob = new THREE.Object3D(), lampC = new THREE.Color(st.mat.lamp);
    if (lit.length) { const G = new THREE.PlaneGeometry(1, 1); G.translate(0, 0, 0); const ph = new Float32Array(lit.length); lit.forEach((_, k) => ph[k] = q.r(0, 100)); G.setAttribute('aPh', new THREE.InstancedBufferAttribute(ph, 1));
      const m = new THREE.ShaderMaterial({ uniforms: { uT: cutU.aTime, uC: { value: lampC.clone().multiplyScalar(.55 * st.lampK + .2) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: 'attribute float aPh;varying float vK;varying vec2 vU;uniform float uT;void main(){vU=uv;float on=smoothstep(-.2,.35,sin(uT*.035+aPh));vK=on*(.75+.18*sin(uT*1.7+aPh*3.)+.07*sin(uT*7.3+aPh));gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
        fragmentShader: 'uniform vec3 uC;varying float vK;varying vec2 vU;void main(){vec2 d=vU-vec2(.5,.35);float g=exp(-dot(d,d)*5.);gl_FragColor=vec4(uC*vK*(.35+.65*g),1.);}' });
      const im = new THREE.InstancedMesh(G, m, lit.length); lit.forEach((w, k) => { ob.position.set(w.p[0] + w.n[0] * .07, w.p[1], w.p[2] + w.n[2] * .07); ob.rotation.set(0, Math.atan2(w.n[0], w.n[2]), 0); ob.scale.set(w.w * .78, w.h * .82, 1); ob.updateMatrix(); im.setMatrixAt(k, ob.matrix); }); im.frustumCulled = false; group.add(im); }
    if (crows.length) { /* ворона из 9 граней-клиньев: тело, голова с клювом, хвост; голова — вершины с aHead=1 */
      const P = [], Hd = [], tri = (a, b, c, h = 0) => { P.push(...a, ...b, ...c); Hd.push(h, h, h); };
      const b0 = [0, .12, -.16], b1 = [0, .14, .12], l = [-.07, .1, 0], rr = [.07, .1, 0], up = [0, .2, 0], dn = [0, .05, 0];
      for (const sd of [l, rr]) { tri(b0, sd, up); tri(sd, b1, up); tri(b0, dn, sd); tri(dn, b1, sd); }
      const tl = [0, .1, -.34], t1 = [-.05, .12, -.15], t2 = [.05, .12, -.15]; tri(t1, tl, t2);
      const h0 = [0, .2, .13], hl = [-.045, .22, .17], hr = [.045, .22, .17], ht = [0, .27, .17], bk = [0, .21, .27]; tri(h0, hl, ht, 1); tri(h0, ht, hr, 1); tri(hl, bk, ht, 1); tri(ht, bk, hr, 1); tri(hl, hr, bk, 1);
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('aHead', new THREE.Float32BufferAttribute(Hd, 1)); G.computeVertexNormals();
      const ph = new Float32Array(crows.length); crows.forEach((_, k) => ph[k] = q.r(0, 50)); G.setAttribute('aPh', new THREE.InstancedBufferAttribute(ph, 1));
      const m = new THREE.MeshLambertMaterial({ color: new THREE.Color(st.mat.dark).lerp(new THREE.Color(0x202432), .5), side: THREE.DoubleSide, dithering: true });
      m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { uT: cutU.aTime, uHero: cutU.aHero });
        sh.vertexShader = 'attribute float aHead, aPh; uniform float uT; uniform vec3 uHero;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          float turn = floor(sin(uT * .6 + aPh) * 2.5 + .5) * .45; if (aHead > .5) { vec2 p = transformed.xz - vec2(0., .13); float c = cos(turn), s = sin(turn); transformed.xz = vec2(p.x * c - p.y * s, p.x * s + p.y * c) + vec2(0., .13); }
          vec3 root = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz; float f = smoothstep(4.5, 1.8, length(root.xz - uHero.xz)) * step(abs(root.y - uHero.y), 6.);
          mat3 im3 = mat3(instanceMatrix); transformed += inverse(im3) * vec3(0., f * (1.6 + .08 * sin(uT * 23. + aPh)), 0.) + vec3(0., 0., f * .6);`); };
      m.customProgramCacheKey = () => 'arch-crow';
      const im = new THREE.InstancedMesh(G, m, crows.length); crows.forEach((w, k) => { ob.position.set(w.p[0] + w.n[0] * .16, w.p[1] - w.h / 2 + .02, w.p[2] + w.n[2] * .16); ob.rotation.set(0, Math.atan2(w.n[0], w.n[2]) + q.r(-.7, .7), 0); ob.scale.setScalar(q.r(1.5, 2.1)); ob.updateMatrix(); im.setMatrixAt(k, ob.matrix); }); im.frustumCulled = false; group.add(im); }
    /* лучи сквозь окна (Когти тумана, 6): из стрельчатых и высоких окон внутрь и вниз — прозрачная призма, ярче у окна и в середине, в ней дрейфует пыль */
    const sty = opt.style || L.style, rayK = { day: .16, noir: .2, horror: .14 }[sty] ?? 0, src = W.filter(w => w.lancet || (!['city', 'roofs', 'househouse'].includes(L.type) && w.h > .9)).slice(0, 12);
    if (rayK && src.length) { const P = [], AL = [], AE = [], dn = .62;
      for (const w of src) { const din = [-w.n[0] * .78, -dn, -w.n[2] * .78], ln = q.r(6, 9), sx = [w.n[2], 0, -w.n[0]], hw = w.w * .42, hh = w.h * .4, grow = 1.5;
        const c0 = (a, b) => [w.p[0] + sx[0] * a * hw, w.p[1] + b * hh, w.p[2] + sx[2] * a * hw], c1 = (a, b) => [w.p[0] + din[0] * ln + sx[0] * a * hw * grow, w.p[1] + din[1] * ln + b * hh * grow, w.p[2] + din[2] * ln + sx[2] * a * hw * grow];
        for (const [a0, b0, a1, b1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { const v = [c0(a0, b0), c0(a1, b1), c1(a1, b1), c1(a0, b0)]; for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...v[k]); AL.push(k >= 2 ? 1 : 0); AE.push(k === 1 || k === 2 ? 1 : -1); } } }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('aL', new THREE.Float32BufferAttribute(AL, 1)); G.setAttribute('aE', new THREE.Float32BufferAttribute(AE, 1));
      const rc = new THREE.Color(sty === 'day' ? 0xfff1d0 : sty === 'noir' ? 0xa8c4ff : 0xd8e4b0).multiplyScalar(rayK);
      const m = new THREE.ShaderMaterial({ uniforms: { uT: cutU.aTime, uC: { value: rc } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: 'attribute float aL, aE; varying float vL, vE; varying vec3 vW; void main(){ vL = aL; vE = aE; vW = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }',
        fragmentShader: 'uniform float uT; uniform vec3 uC; varying float vL, vE; varying vec3 vW; float h(vec3 p){ return fract(sin(dot(floor(p), vec3(12.9, 78.2, 37.7))) * 43758.5); } void main(){ float a = pow(1. - vL, 1.4) * (1. - vE * vE * .85); float dust = step(.985, h(vW * 9. + vec3(0., uT * .25, uT * .1))) * 1.5; gl_FragColor = vec4(uC * a * (1. + dust), 1.); }' });
      const rays = new THREE.Mesh(G, m); rays.frustumCulled = false; group.add(rays); }
    view.windows = { rays: rayK && src.length ? src.length : 0, at: crows[0]?.p, n0: crows[0]?.n, lit: lit.length, crows: crows.length, dark: W.length - lit.length - crows.length }; }
  /* морось (Когти тумана, 6–7): косые штрихи вокруг камеры, одна отрисовка, движутся в шейдере; ветер наклоняет */
  if (rain) { const NR = 700, P = new Float32Array(NR * 6), E = new Float32Array(NR * 2), rq = F.rng(F.hash(L.seed, 'drizzle')); for (let k = 0; k < NR; k++) { const x = rq.r(-12, 12), y = rq.r(0, 14), z = rq.r(-12, 12); P.set([x, y, z, x, y, z], k * 6); E[k * 2 + 1] = 1; }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('aEnd', new THREE.BufferAttribute(E, 1));
    const m = new THREE.ShaderMaterial({ uniforms: { uT: cutU.aTime, uCam: cutU.aCam, uC: { value: new THREE.Color(st.fog[0]).lerp(new THREE.Color(0xffffff), .55) } }, transparent: true, depthWrite: false,
      vertexShader: 'attribute float aEnd; uniform float uT; uniform vec3 uCam; varying float vA; void main(){ vec3 p = position; p.y = mod(p.y - uT * 9., 14.) - 5.; p.xz = mod(p.xz - uCam.xz + 12., 24.) - 12.; p += vec3(uCam.x, uCam.y - 4., uCam.z); p += aEnd * vec3(.12, .42, .05); vA = .2 * (1. - aEnd * .7); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }',
      fragmentShader: 'uniform vec3 uC; varying float vA; void main(){ gl_FragColor = vec4(uC, vA); }' });
    const lines = new THREE.LineSegments(G, m); lines.frustumCulled = false; group.add(lines); view.rain = true; }
  /* Готические купальни: оригинальная геометрия Afterlight (3 отрисовки, свои шейдеры) и стена кукол (оригинальный набор, экземпляры) поверх нашего плана */
  if (ALP) { const a = L.afterlight.pool, sty = opt.style || L.style; view.pool = makeGothicPool(THREE, group, null, a.seed, { style: sty === 'day' ? 'day' : 'horror' }); view.pool.group.scale.setScalar(a.S); view.pool.group.position.set(a.ox, 0, a.oz);
    if (typeof makeDollKit === 'function' && L.afterlight.dolls.length) view.dolls = makeDollKit(THREE, group, L.afterlight.dolls, { seed: L.seed, style: sty === 'day' ? 'day' : 'horror' }); }
  /* трава помнит шаги, папоротник там, где не ходят */
  if (opt.flora !== false && typeof ArchFlora !== 'undefined' && !st.voxel) { view.flora = ArchFlora({ THREE }).make(L, st, { aBr: cutU.aBr, aTime: cutU.aTime }); group.add(view.flora.group); }
  shown.push(view); return view; }
/* ВОКСЕЛИ: та же форма, другой стиль — кубы 0.5 м, только видимые грани, одна отрисовка на материал */
function voxelize(kit, G = .5) { const cells = new Map(), key = (i, j, k) => i + ',' + j + ',' + k;
  for (let t = 0; t < kit.K.length; t++) { if (kit.K[t] === M.water || kit.K[t] === M.ground && false) continue; const o = t * 9, A = [kit.C[o], kit.C[o + 1], kit.C[o + 2]], B = [kit.C[o + 3], kit.C[o + 4], kit.C[o + 5]], C = [kit.C[o + 6], kit.C[o + 7], kit.C[o + 8]];
    const L = Math.max(Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]), Math.hypot(B[0] - C[0], B[1] - C[1], B[2] - C[2]), Math.hypot(A[0] - C[0], A[1] - C[1], A[2] - C[2])); if (L > 60) continue; const S = Math.min(120, Math.ceil(L / (G * .7)));
    for (let i = 0; i <= S; i++) for (let j = 0; j <= S - i; j++) { const u = i / S, v = j / S, w = 1 - u - v, x = A[0] * w + B[0] * u + C[0] * v, y = A[1] * w + B[1] * u + C[1] * v, z = A[2] * w + B[2] * u + C[2] * v, k = key(Math.floor(x / G), Math.floor(y / G - .01), Math.floor(z / G)); if (!cells.has(k)) cells.set(k, t); } }
  const out = { C: [], K: [], S: [], W: [], G: [], P: [] }, F6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  for (const [k, t] of cells) { const [i, j, kk] = k.split(',').map(Number); for (const [a, b, c] of F6) { if (cells.has(key(i + a, j + b, kk + c))) continue; const x0 = i * G, y0 = j * G, z0 = kk * G, q = [];
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const p = a ? [a > 0 ? G : 0, u * G, v * G] : b ? [u * G, b > 0 ? G : 0, v * G] : [u * G, v * G, c > 0 ? G : 0]; q.push([x0 + p[0], y0 + p[1], z0 + p[2]]); }
      for (const tri of [[0, 1, 2], [0, 2, 3]]) { for (const n of tri) out.C.push(...q[n]); out.K.push(kit.K[t]); out.S.push(kit.S[t] * (b > 0 ? 1.06 : a ? .94 : .88)); out.W.push(kit.W[t]); out.G.push(kit.G[t]); out.P.push(kit.P[t]); } } }
  return out; }
return { show, STYLES, voxelize };
});
if (typeof module !== 'undefined' && module.exports) module.exports = ArchThree;
