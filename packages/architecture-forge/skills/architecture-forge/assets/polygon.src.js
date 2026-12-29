/* Полигон «Кузницы архитектуры»: листать уровни с телефона и видеть разницу.
   Собирается вместе с ядром, жизнью и three.js в один файл: node scripts/build_polygon.mjs polygon.html */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
const F = ArchForge, $ = id => document.getElementById(id);
const TYPES = Object.keys(F.TYPES), STYLE_LIST = ['day', 'noir', 'horror', 'voxel', 'lantern', 'mist'];
const S = { hero: 'traveler', type: F.TYPES.forest ? 'forest' : TYPES[0], /* открывается туманным лесом с замками */ seed: 1, style: null, life: true, years: 0, decor: true, engine: 'three', auto: false };
const q = new URLSearchParams(location.hash.slice(1)); if (q.get('type') && F.TYPES[q.get('type')]) S.type = q.get('type'); if (q.get('seed')) S.seed = +q.get('seed'); if (q.get('style')) S.style = q.get('style'); if (q.get('life') === '0') S.life = false; if (q.get('years')) S.years = +q.get('years'); if (q.get('decor') === '0') S.decor = false; if (q.get('engine') === 'gl2') S.engine = 'gl2'; if (q.get('hero') === 'monk') S.hero = 'monk';
/* ---------- рендер: 80% разрешения, мягкая постобработка (виньетка, лёгкий сдвиг цвета у краёв, без зерна — без ряби) ---------- */
/* без чёрного экрана: потеря WebGL-контекста → через 0,25 с новый холст и новый рендерер, сцена та же (Three.js сам заново зальёт геометрию и текстуры) */
const mkR = cv => { const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); r.outputColorSpace = THREE.SRGBColorSpace; r.info.autoReset = false; return r; };
let canvas = $('c'), renderer = mkR(canvas); const CL = [], onC = (t, f) => { CL.push([t, f]); canvas.addEventListener(t, f); };
function watchLost(cv) { cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (cv === canvas) setTimeout(revive, 250); }, false); }
function revive() { const old = canvas, nc = document.createElement('canvas'); nc.id = old.id; nc.style.cssText = old.style.cssText; old.replaceWith(nc); try { renderer.dispose(); } catch (e) { } canvas = nc; renderer = mkR(nc); for (const [t, f] of CL) nc.addEventListener(t, f); watchLost(nc); resize(); window.__revived = (window.__revived || 0) + 1; }
watchLost(canvas);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(52, 1, .5, 420), rt = new THREE.WebGLRenderTarget(4, 4, { samples: 4 });
const post = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture }, fade: { value: 0 }, ca: { value: .0016 }, mist: { value: 0 }, mistC: { value: new THREE.Color(.8, .86, .92) } }, depthTest: false, depthWrite: false,
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: 'uniform sampler2D t;uniform float fade,ca,mist;uniform vec3 mistC;varying vec2 u;void main(){vec2 d=u-.5;float r=dot(d,d);vec3 c=vec3(texture2D(t,u+d*ca*r*8.).r,texture2D(t,u).g,texture2D(t,u-d*ca*r*8.).b);c*=1.-r*.7;gl_FragColor=vec4(mix(c*fade,mistC,mist),1.);\n#include <colorspace_fragment>\n}' }));
const postScene = new THREE.Scene(), postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); postScene.add(post); post.frustumCulled = false;
function resize() { const w = innerWidth, h = innerHeight, k = Math.min(devicePixelRatio, 2); renderer.setPixelRatio(k); renderer.setSize(w, h); rt.setSize(Math.round(w * k * .8), Math.round(h * k * .8)); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
/* ---------- герой: плащ, голова, фонарик в руке; дышит и кренится в повороте ---------- */
/* ---------- герой: путник в плаще с фонарём из «Синего тумана»; версия меняется с номером уровня (плащ, капюшон, фонарь, свет) ---------- */
const hero = new THREE.Group(), HERO = ArchHero({ THREE }); let HV = null; scene.add(hero);
/* мотыльки у фонаря: летят по своим петлям вокруг огня, догоняют его с запаздыванием; видны только в стиле «только фонарь» */
const MOTH = 9, mothG = new THREE.BufferGeometry(), mothP = new Float32Array(MOTH * 3); mothG.setAttribute('position', new THREE.BufferAttribute(mothP, 3));
const moths = new THREE.Points(mothG, new THREE.PointsMaterial({ color: 0xffe6b0, size: .07, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false })); moths.frustumCulled = false; scene.add(moths);
const mothC = new THREE.Vector3(), lampW = new THREE.Vector3(), glow = new THREE.PointLight(0x9fb6e8, 0, 9, 2); glow.visible = false; scene.add(glow);
function updMoths(t, dt, on) { moths.visible = on; if (!on) return; if (HV.worldLamp) HV.worldLamp(lampW); else lampW.set(heroPos.x, heroPos.y + 1.6, heroPos.z); mothC.lerp(lampW, 1 - Math.exp(-dt * 3));
  for (let k = 0; k < MOTH; k++) { const a = t * (1.3 + k * .23) + k * 2.1, r = .25 + .18 * Math.sin(t * .9 + k), y = .15 * Math.sin(t * (2.1 + k * .3) + k); mothP[k * 3] = mothC.x + Math.cos(a) * r; mothP[k * 3 + 1] = mothC.y + y + .1; mothP[k * 3 + 2] = mothC.z + Math.sin(a * 1.07) * r; }
  mothG.attributes.position.needsUpdate = true; }
function setHero(seed) { if (HV) { hero.remove(HV.group); HV.mesh.geometry.dispose(); } HV = S.hero === 'monk' ? HERO.makeMonk(seed) : HERO.make(seed); hero.add(HV.group); }
/* ветер для ткани: на мостах и крышах сильнее, в залах и подземелье тише */ const WIND = { bridges: 2.2, roofs: 1.8, station: 1.7, rockcity: 1.5, castle: 1.2, ruins: 1.2, city: 1, flooded: .55, househouse: .4, dungeon: .3 };
/* ---------- уровень ---------- */
let G = null, Ginfo = null, c2 = $('c2');
/* второй движок тоже без чёрного экрана: новый холст и новый движок, тот же уровень */
function watchLost2(cv) { cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (cv === c2) setTimeout(() => { const nc = document.createElement('canvas'); nc.id = 'c2'; nc.style.cssText = cv.style.cssText; cv.replaceWith(nc); try { G && G.dispose(); } catch (e) { } c2 = nc; G = null; watchLost2(nc); if (S.engine === 'gl2') useEngine('gl2'); window.__revived = (window.__revived || 0) + 1; }, 250); }, false); }
watchLost2(c2);
function useEngine(e) { S.engine = e; if (e === 'gl2' && !G && window.__mountGL2) G = window.__mountGL2(c2, { ArchForge: F, ArchMesh, handTris: L2 => MODELS && V && V.L === L2 ? MODELS.bakeTris(V.giants) : null }); const on = S.engine === 'gl2' && G; c2.style.display = on ? 'block' : 'none'; canvas.style.opacity = on ? 0 : 1; if (on) { sizeC2(); const L0 = L; Promise.all((V?.giants || []).map(x => x.h.ready).filter(Boolean)).then(() => { if (S.engine === 'gl2' && G && L === L0) Ginfo = G.show(L, { style: S.style || L.style || 'day', life: S.life, styles: A.STYLES }); }); } } /* лапы — после загрузки модели */
function sizeC2() { const k = Math.min(devicePixelRatio, 1.6) * .85; c2.width = Math.round(innerWidth * k); c2.height = Math.round(innerHeight * k); }
addEventListener('resize', () => { if (S.engine === 'gl2') sizeC2(); });
const MODELS = typeof ArchModels !== 'undefined' && typeof ArchModelData !== 'undefined' ? ArchModels({ THREE, GLTFLoader, MeshoptDecoder, cloneSkinned }) : null; MODELS?.preload();
let A = ArchThree({ THREE, scene, camera, models: MODELS }), V = null, L = null, st = null, fade = 0, passT = 0, mistK = 0, built = 0, autoPath = null, autoK = 0, autoBack = false;
const heroPos = new THREE.Vector3(), camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), vel = new THREE.Vector2();
let yaw = 0, camYaw = 0, camYawT = 0, heading = 0, lean = 0, walkT = 0;
function open(o = {}) { Object.assign(S, o); const t0 = performance.now(); if (V) V.dispose();
  L = F.level(S.type, S.seed); setHero(S.seed); if (S.years) L = F.evolve(L, S.years); const style = S.style || L.style || 'day';
  V = A.show(L, { style, life: true, lifeOn: S.life, decor: S.decor, hero: () => heroPos });
  const s0 = L.marks.start; st = F.walker(L, L.cx(s0.i), L.cz(s0.j), s0.y); st.s = s0; heroPos.set(st.x, st.y, st.z);
  const g = L.marks.goal, dx = L.cx(g.i) - st.x, dz = L.cz(g.j) - st.z; camYaw = camYawT = Math.atan2(dx, dz) + Math.PI; heading = Math.atan2(dx, dz);
  camPos.set(heroPos.x + Math.sin(camYaw) * 13.5, heroPos.y + 10, heroPos.z + Math.cos(camYaw) * 11); camLook.copy(heroPos); fade = 0; autoPath = null; S.auto = false; built = performance.now() - t0;
  goalMark.position.set(L.cx(g.i), L.top(g) + .05, L.cz(g.j)); goalMark.visible = !V.portal; passT = 0; if (L.marks.cache) cacheMark.position.set(L.cx(L.marks.cache.i), L.top(L.marks.cache) + .06, L.cz(L.marks.cache.j)); if (S.engine === 'gl2') useEngine('gl2'); updateMenu(); location.hash = `type=${S.type}&seed=${S.seed}` + (S.style ? '&style=' + S.style : '') + (S.years ? '&years=' + S.years : '') + (S.engine === 'gl2' ? '&engine=gl2' : '') + (S.hero === 'monk' ? '&hero=monk' : ''); }
/* толчок от руки: герой отлетает назад с затуханием, камера вздрагивает */
function push(from, k) { const dx = heroPos.x - from.x, dz = heroPos.z - from.z, l = Math.hypot(dx, dz) || 1; vel.set(dx / l * k, dz / l * k); shake = .5; }
let shake = 0; const cacheMark = new THREE.Mesh(new THREE.RingGeometry(.3, .45, 6), new THREE.MeshBasicMaterial({ color: 0x9fe8c8, transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false })); cacheMark.rotation.x = -Math.PI / 2; cacheMark.visible = false; scene.add(cacheMark);
/* цель: светящийся знак-кольцо на полу, без надписей */
const goalMark = new THREE.Mesh(new THREE.RingGeometry(.45, .7, 24), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false })); goalMark.rotation.x = -Math.PI / 2; scene.add(goalMark);
/* ---------- управление: джойстик слева, поворот камеры справа, клавиши ---------- */
const joy = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, look = { id: null, x: 0 }, keys = new Set(); let touched = false;
const firstTouch = () => { if (touched) return; touched = true; $('hint').style.opacity = 0; setTimeout(() => $('hint').remove(), 900); };
onC('pointerdown', e => { firstTouch(); if (e.clientX < innerWidth * .5 && joy.id === null) { joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY; joy.x = joy.y = 0; showJoy(e.clientX, e.clientY); } else if (look.id === null) { look.id = e.pointerId; look.x = e.clientX; } canvas.setPointerCapture(e.pointerId); S.auto = false; });
onC('pointermove', e => { if (e.pointerId === joy.id) { const dx = e.clientX - joy.ox, dy = e.clientY - joy.oy, l = Math.hypot(dx, dy), m = Math.min(l, 55) / Math.max(l, 1); joy.x = dx * m / 55; joy.y = dy * m / 55; $('knob').style.transform = `translate(${dx * m}px,${dy * m}px)`; } if (e.pointerId === look.id) { camYawT -= (e.clientX - look.x) * .006; look.x = e.clientX; } });
const up = e => { if (e.pointerId === joy.id) { joy.id = null; joy.x = joy.y = 0; $('joy').style.opacity = 0; } if (e.pointerId === look.id) look.id = null; }; onC('pointerup', up); onC('pointercancel', up);
function showJoy(x, y) { const j = $('joy'); j.style.left = x - 60 + 'px'; j.style.top = y - 60 + 'px'; j.style.opacity = 1; $('knob').style.transform = ''; }
addEventListener('keydown', e => { keys.add(e.code); firstTouch(); }); addEventListener('keyup', e => keys.delete(e.code));
/* ---------- значки и меню ---------- */
const go = (o) => () => open(o);
$('bNew').onclick = () => open({ seed: S.seed + 1 }); $('bType').onclick = () => open({ type: TYPES[(TYPES.indexOf(S.type) + 1) % TYPES.length], seed: 1 });
$('bLife').onclick = () => { S.life = !S.life; if (V.life) V.life.enabled = S.life; $('bLife').classList.toggle('off', !S.life); if (S.engine === 'gl2') useEngine('gl2'); };
$('bWalk').onclick = () => { S.auto = !S.auto; autoPath = S.auto ? L.route : null; autoK = 1; autoBack = false; if (S.auto) { st = F.walker(L, L.cx(L.route[0].i), L.cz(L.route[0].j), L.route[0].y); st.s = L.route[0]; } };
$('bHero').onclick = () => { S.hero = S.hero === 'monk' ? 'traveler' : 'monk'; setHero(S.seed); updateMenu(); };
$('bMenu').onclick = () => $('menu').classList.toggle('open');
function updateMenu() { const m = $('mlist'); m.innerHTML = ''; const row = (txt, on, fn) => { const b = document.createElement('button'); b.textContent = txt; if (on) b.className = 'on'; b.onclick = fn; m.appendChild(b); };
  const h = t => { const d = document.createElement('div'); d.className = 'h'; d.textContent = t; m.appendChild(d); };
  h('Тип уровня'); for (const t of TYPES) row(F.TYPES[t].ru, t === S.type, go({ type: t, seed: 1 }));
  h('Стиль'); for (const s of STYLE_LIST) row({ day: 'День', noir: 'Нуар', horror: 'Хоррор', voxel: 'Воксели', lantern: 'Только фонарь', mist: 'Синий туман' }[s], (S.style || L.style) === s, go({ style: s }));
  h('Время'); row('Новое здание', !S.years, go({ years: 0 })); row('Прошло 30 лет', S.years === 30, go({ years: 30 })); row('Руина, 150 лет', S.years === 150, go({ years: 150 }));
  h('Детали'); row('Колонны, карнизы, швы', S.decor, go({ decor: !S.decor }));
  h('Движок'); row('Three.js', S.engine !== 'gl2', () => { useEngine('three'); updateMenu(); }); if (window.__mountGL2) row('WebGL2 · Живые поля и стаи', S.engine === 'gl2', () => { useEngine('gl2'); updateMenu(); });
  const s = V.stats(); h('Цена кадра'); const p = document.createElement('div'); p.className = 'p'; p.textContent = `${s.draws} отрисовок · ${Math.round(s.triangles / 1000)} тыс. треугольников · уровень ${S.seed} · собран за ${Math.round(built)} мс`; m.appendChild(p); }
/* ---------- кадр: инерция героя, тяжёлая камера с запаздыванием ---------- */
const clock = new THREE.Clock(); let fps = 60, fixedCam = false; const ray = new THREE.Raycaster(); let camReach = 1, reachT = 1, rayK = 0;
function frame() { const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime; fps += (1 / Math.max(dt, 1e-3) - fps) * .05;
  let ix = joy.x + (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0), iz = joy.y + (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0) - (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0);
  let want = new THREE.Vector2(); if (Math.hypot(ix, iz) > .08) { const c = Math.cos(camYaw), s = Math.sin(camYaw); want.set(ix * c + iz * s, -ix * s + iz * c).multiplyScalar(4.2 * Math.min(1, Math.hypot(ix, iz))); }
  if (S.auto && autoPath) { const g = autoPath[autoK]; if (!g) { if (!autoBack) { autoPath = L.back; autoK = 1; autoBack = true; } else { S.auto = false; autoPath = null; } } else { const dx = L.cx(g.i) - st.x, dz = L.cz(g.j) - st.z, d = Math.hypot(dx, dz); if (d < .3 || (st.s === g && d < .7)) autoK++; else want.set(dx / d * 3.4, dz / d * 3.4); } }
  vel.lerp(want, 1 - Math.exp(-dt * 7)); if (vel.lengthSq() > .01) { F.move(L, st, vel.x * dt, vel.y * dt); const h = Math.atan2(vel.x, vel.y); let d = h - heading; d = Math.atan2(Math.sin(d), Math.cos(d)); heading += d * (1 - Math.exp(-dt * 9)); lean += (F.clamp(d * 2, -.25, .25) - lean) * (1 - Math.exp(-dt * 6)); walkT += dt * vel.length() * 2.2; if (!look.id && !S.auto) camYawT += Math.sin(heading + Math.PI - camYawT) * dt * .25; if (S.auto) camYawT += Math.sin(heading + Math.PI - camYawT) * dt * .9; } else lean *= Math.exp(-dt * 4);
  heroPos.x = st.x; heroPos.z = st.z; heroPos.y += (st.y + (V?.breatheAt ? V.breatheAt(st.x, st.z) : 0) - heroPos.y) * (1 - Math.exp(-dt * 18));
  /* руки: тянущаяся отталкивает, если герой стоит у когтей; спящая просыпается от путника (фонарь), фигуру в балахоне не замечает */
  if (V?.giants) for (const { g, h } of V.giants) { if (g.pose === 'reach' && h.reach(heroPos) < 1.7 && !S.auto) push(h.group.position, 7);
    if (g.pose === 'sleep') { const d = Math.hypot(heroPos.x - g.pos[0], heroPos.z - g.pos[2]); if (S.hero !== 'monk' && d < 2.6) { h.state.wake = 2.5; push(h.group.position, 6); } } }
  /* тайник виден только в свете фонаря путника */ cacheMark.visible = !!L.marks.cache && S.hero !== 'monk' && heroPos.distanceTo(cacheMark.position) < 7.5; cacheMark.rotation.z = -t * .6;
  const sp = vel.length(), bob = Math.abs(Math.sin(walkT)) * .035 * Math.min(1, sp / 3); hero.position.set(heroPos.x, heroPos.y + bob, heroPos.z); hero.rotation.set(0, heading, lean); const lan = (S.style || L.style) === 'lantern'; if (HV.light) { HV.light.distance = lan ? 24 : 16; HV.light.decay = lan ? 1.6 : 2; } HV.update(dt, t, sp, (S.style || L.style) === 'horror' ? 1 : 0, (WIND[S.type] ?? 1) * (1 + .25 * Math.sin(t * .37) * Math.sin(t * .13)));
  V.wind = WIND[S.type] ?? 1; HV.wet?.(V.rain ? 1 : 0); /* балахон намокает под дождём за ~20 с, сохнет медленнее */ if (HV.light && lan) HV.light.intensity *= 2.4; glow.intensity = lan && !HV.light ? 3.2 + .4 * Math.sin(t * 1.7) : 0; glow.visible = glow.intensity > 0; /* выключенная лампа не считается видеокартой */ if (glow.intensity) glow.position.set(heroPos.x, heroPos.y + 1.5, heroPos.z); updMoths(t, dt, lan && !!HV.light);
  /* плащ и дыхание — морфы самой модели (ветер A/B, дыхание) внутри HV.update */
  /* камера: тяжёлая, догоняет с задержкой, чуть дышит */ camYaw += Math.atan2(Math.sin(camYawT - camYaw), Math.cos(camYawT - camYaw)) * (1 - Math.exp(-dt * 2.2));
  const inHall = !!L.afterlight, wood = L.type === 'forest', dist = (inHall ? 8.5 : wood ? 9.5 : 13.5) + Math.sin(t * .23) * .3, hgt = (inHall ? 6.5 : wood ? 4.4 : 10) + Math.sin(t * .17) * .2, want3 = new THREE.Vector3(heroPos.x + Math.sin(camYaw) * dist, heroPos.y + hgt, heroPos.z + Math.cos(camYaw) * dist);
  /* во втором движке нет выреза стен: камера сама подходит ближе, если между ней и героем стена (луч раз в 3 кадра, плавно) */
  if (S.engine === 'gl2' && V) { if (rayK++ % 3 === 0) { const from = new THREE.Vector3(heroPos.x, heroPos.y + 1.6, heroPos.z), d = want3.clone().sub(from), len = d.length(); ray.set(from, d.normalize()); ray.far = len; const hits = ray.intersectObjects([...V.meshes.entries()].filter(([k]) => k !== 'water' && k !== 'glass').map(e => e[1]), false); reachT = hits.length ? Math.max(.18, (hits[0].distance - .8) / len) : 1; }
    camReach += (reachT - camReach) * (1 - Math.exp(-dt * (reachT < camReach ? 7 : 1.2))); want3.sub(heroPos).multiplyScalar(camReach).add(heroPos).setY(Math.max(want3.y, heroPos.y + 1.8)); }
  if (L.afterlight?.box) { const b = L.afterlight.box; want3.x = F.clamp(want3.x, b[0], b[1]); want3.z = F.clamp(want3.z, b[2], b[3]); want3.y = Math.min(want3.y, b[4]); } /* в зале камера остаётся внутри стен */
  if (!fixedCam) { camPos.lerp(want3, 1 - Math.exp(-dt * 2.6)); camLook.lerp(new THREE.Vector3(heroPos.x, heroPos.y + (L.type === 'forest' ? 2.6 : 1.2), heroPos.z), 1 - Math.exp(-dt * 4)); } camera.position.copy(camPos); if (shake > 0) { shake = Math.max(0, shake - dt * 1.6); camera.position.x += Math.sin(t * 47) * shake * .25; camera.position.y += Math.sin(t * 39) * shake * .2; } camera.lookAt(camLook);
  goalMark.rotation.z = t * .4; goalMark.material.opacity = .55 + .3 * Math.sin(t * 2.2);
  /* шаг в завесу ворот: туман заливает экран, за ним — следующий уровень другого типа */
  if (V?.portal && !passT && Math.hypot(heroPos.x - V.portal.pos.x, heroPos.z - V.portal.pos.z) < .75 && Math.abs(heroPos.y - V.portal.pos.y) < 1) passT = 1e-3;
  if (passT) { passT += dt; mistK = Math.min(1, passT / 1.1); if (passT > 1.25) { const k = TYPES.indexOf(S.type); open({ type: TYPES[(k + 1 + (S.seed % 3)) % TYPES.length], seed: S.seed + 1 }); fade = 1; mistK = 1; } } else mistK = Math.max(0, mistK - dt * .7);
  post.material.uniforms.mist.value = mistK * mistK * (3 - 2 * mistK); if (passT === 0 && mistK > 0) fade = 1;
  if (V && S.engine !== 'gl2') V.update(dt, heroPos); fade = Math.min(1, fade + dt * 1.4); post.material.uniforms.fade.value = fade * fade * (3 - 2 * fade);
  if (S.engine === 'gl2' && G) { const s2 = G.draw({ time: t, eye: [camPos.x, camPos.y, camPos.z], target: [camLook.x, camLook.y, camLook.z], hero: [heroPos.x, heroPos.y, heroPos.z], yaw: heading }); lastInfo = { calls: s2?.calls, triangles: s2?.triangles, engine: 'gl2' }; requestAnimationFrame(frame); return; }
  renderer.info.reset(); renderer.setRenderTarget(rt); renderer.render(scene, camera); lastInfo = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }; renderer.setRenderTarget(null); renderer.render(postScene, postCam); requestAnimationFrame(frame); }
/* ---------- для бота ---------- */
window.__poly = { tp: (x, z) => { const y = V.ground(x, z); if (st) Object.assign(st, { x, y, z }); heroPos.set(x, y, z); }, models: () => MODELS ? MODELS.loaded : -1, open, S, get G() { return G; }, get L() { return L; }, get V() { return V; }, stats: () => ({ ...V.stats(), render: lastInfo, fps: Math.round(fps), gl2: Ginfo && { tris: Math.round(Ginfo.tris), groups: Ginfo.groups, life: Ginfo.why.length } }), cam: (x, y, z, tx, ty, tz) => { if (x == null) { fixedCam = false; return; } fixedCam = true; camPos.set(x, y, z); camLook.set(tx, ty, tz); camYaw = camYawT = Math.atan2(x - tx, z - tz); }, hero: heroPos, walkTo(i) { const s = L.route[Math.min(i, L.route.length - 1)]; st = F.walker(L, L.cx(s.i), L.cz(s.j), s.y); st.s = s; heroPos.set(st.x, st.y, st.z); vel.set(0, 0); }, get renderer() { return renderer; }, scene, camera };
renderer.info.autoReset = false; let lastInfo = {};
open(); frame();
