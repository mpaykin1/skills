// ===== Кузница текстур · texture-forge · JS-часть =====
// Всё в своей области видимости; наружу один объект TextureForge.
// Зерно -> параметры формы (uTfP0, uTfP1) и палитра (uTfC0..uTfC2). Шейдер один на все зёрна: смена зерна = смена чисел, без перекомпиляции.
(function (root) {
  'use strict';
  const GLSL = { core: '/*CORE*/', recipes: '/*RECIPES*/', wear: '/*WEAR*/', live: '/*LIVE*/', atmos: '/*ATMOS*/' };
  const NAMES = ['stone', 'brick', 'concrete', 'plaster', 'metal', 'rust', 'wood', 'fabric', 'tiles', 'glass'];
  const LIVE = { breath: 1, bloodBack: 2, scratch: 4, veins: 8, paper: 16, faces: 32, hands: 64, rustGrow: 128, stepCrack: 256, uvBlood: 512, fogText: 1024, eyes: 2048 };
  // диспетчер: один шейдер на все рецепты
  const DISPATCH = 'uniform int uTfRecipe;\nTFm tfRecipe(int r,TFs s){switch(r){' +
    NAMES.map((n, i) => `case ${i}:return tf_${n}(s);`).join('') + '}return tf_plaster(s);}\n' +
    'TFm tfSurface(TFs s){tfUse();tfAtmosUse();TFm m=tfRecipe(uTfRecipe,s);tfWear(m,s);tfLive(m,s);return m;}\n';
  const glsl = () => GLSL.core + '\n' + GLSL.recipes + '\n' + GLSL.wear + '\n' + GLSL.live + '\n' + GLSL.atmos + '\n' + DISPATCH;

  // детерминированный генератор (mulberry32)
  function rng(seed) { let a = (seed * 2654435761) >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  // семьи палитр: [основной, второй, тёмный/шов]
  const PAL = {
    stone: [['#77736d', '#9a948a', '#3a3632'], ['#8f7454', '#b39673', '#45372a'], ['#3d3d3f', '#5a5853', '#1c1b1a'], ['#5c5f4e', '#7d7b66', '#2a2c22'], ['#6e5f5a', '#8d7c72', '#2c2421']],
    brick: [['#7a2f22', '#9a4632', '#2c2a27'], ['#5e3a26', '#7c5236', '#2a241f'], ['#a88b5a', '#c2a36d', '#3d3a33'], ['#6b6b66', '#83827b', '#2b2a27'], ['#4a2420', '#693128', '#1d1a18']],
    concrete: [['#7c7b77', '#9a9893', '#3d3c3a'], ['#6f716f', '#8e908b', '#33352f'], ['#857a6c', '#a29684', '#3e382f'], ['#5d5e5f', '#78797a', '#262728']],
    plaster: [['#5d7d6e', '#b8ad97', '#8a8678'], ['#a8874f', '#c2b8a3', '#8c8270'], ['#7a93a3', '#c4bcaa', '#8b8679'], ['#c9c2b0', '#9c937f', '#7e7766'], ['#9a6a68', '#c0b19c', '#857b6c'], ['#3f4d58', '#b3a993', '#7f7a6d']],
    metal: [['#8a8d90', '#6d7073', '#333'], ['#3c5a4a', '#2f4a3c', '#222'], ['#5d6266', '#4a4e52', '#222'], ['#2f3134', '#45484c', '#111'], ['#6b4a3a', '#7d5a46', '#2a1c14']],
    rust: [['#6b2d10', '#9c4a1c', '#2c140a'], ['#5a2a14', '#8a5428', '#1f0f08'], ['#7a3a1a', '#b0622a', '#3a1a0c']],
    wood: [['#5a3d22', '#7a5532', '#2a1a0e'], ['#3b2617', '#55382a', '#1a100a'], ['#6e6a60', '#8a857a', '#2e2b26'], ['#8a6a3e', '#a8854f', '#3e2c16'], ['#4a3526', '#664a33', '#3a4a40']],
    fabric: [['#5a2f2f', '#7a4a3a', '#6a5a3a'], ['#2f3d55', '#4a5a6a', '#5a4a3a'], ['#6a6650', '#8a8668', '#4a3a2a'], ['#4a4a4a', '#7a7a72', '#5a2a2a'], ['#7a6a55', '#9a8a70', '#3a2a1a']],
    tiles: [['#d9d6cc', '#c9c6bb', '#5a564e'], ['#5e8a72', '#d0cfc2', '#3e3c36'], ['#e0ddd2', '#202020', '#4a4740'], ['#6a8aa8', '#d8d6cc', '#45423b'], ['#b9a37a', '#8a6a4a', '#3a342a']],
    glass: [['#1a2226', '#6a6558', '#000'], ['#16201c', '#5e6450', '#000'], ['#221c1a', '#6e5e50', '#000']]
  };
  const R = (r, a, b) => a + (b - a) * r();
  // форма из зерна: каждая строка — что меняется от зерна
  const SHAPE = {
    stone: r => [[R(r, .18, .45), R(r, 0, .8), r(), R(r, .6, 1)], [r(), 0, 0, 0]],
    brick: r => [[R(r, .85, 1.25), R(r, .9, 1.35), r(), R(r, .006, .016)], [r(), r(), 0, 0]],
    concrete: r => [[0, r(), R(r, 1.2, 2.4), R(r, .6, 1.2)], [r() < .6 ? 1 : 0, R(r, .3, 1), 0, 0]],
    plaster: r => [[r(), R(r, .6, 1.6), r(), r()], [0, 0, 0, 0]],
    metal: r => [[R(r, .8, 2), R(r, .6, 1.6), R(r, .5, 2), r() < .6 ? 1 : 0], [r() < .55 ? 1 : 0, 0, 0, 0]],
    rust: r => [[R(r, .6, 1.6), R(r, .7, 1.4), r(), 0], [0, 0, 0, 0]],
    wood: r => [[R(r, .09, .2), R(r, 1.2, 3), R(r, 4, 12), R(r, .5, 1.5)], [r() < .3 ? 1 : 0, 0, 0, 0]],
    fabric: r => [[R(r, .6, 1.4), R(r, .5, 2), r(), r()], [r(), r(), 0, 0]],
    tiles: r => [[R(r, .1, .3), 0, r(), R(r, .003, .008)], [r(), R(r, .7, 1.), 0, 0]],
    glass: r => [[r(), R(r, .3, 1), r(), 0], [0, 0, 0, 0]]
  };
  function jitter(c, r) { // небольшой сдвиг тона/насыщенности/яркости
    const v = R(r, .86, 1.14), w = R(r, -.04, .04);
    return [Math.min(1, c[0] * v + w), Math.min(1, c[1] * v + w * .5), Math.min(1, c[2] * v - w * .5)];
  }
  // главное: рецепт + зерно -> все числа для шейдера
  function params(recipe, seed) {
    const id = typeof recipe === 'number' ? recipe : NAMES.indexOf(recipe), name = NAMES[id];
    const r = rng((seed | 0) * 31 + id * 7919 + 1);
    const fam = PAL[name][Math.floor(r() * PAL[name].length)];
    const [P0, P1] = SHAPE[name](r);
    return { recipe: id, seed: seed % 100000, P0, P1, C0: jitter(hex(fam[0]), r), C1: jitter(hex(fam[1]), r), C2: jitter(hex(fam[2]), r) };
  }
  // износ: уровень 0..1 -> силы слоёв (у каждого зерна своя смесь)
  function wear(level, seed, only) {
    const r = rng((seed | 0) * 13 + 77), f = () => level * R(r, .45, 1);
    const w = { W0: [f(), f(), f(), f() * .8], W1: [f() * .9, f() * .8, f(), f() * .7] };
    if (only) { const keys = ['chips', 'cracks', 'grime', 'crumble', 'blood', 'claws', 'mold', 'rust']; keys.forEach((k, i) => { if (!only.includes(k)) (i < 4 ? w.W0 : w.W1)[i % 4] = 0; }); }
    return w;
  }
  // атмосфера и погода из зерна (небо, туман, ореолы, вид мокрого) — те же пределы, что tfAtmosVary
  const SKY = [['#0d121f', '#262d3a', '#fff5dc'], ['#0f140f', '#2a3128', '#f2f0d8'], ['#170a0d', '#33232a', '#ff7350'], ['#0a0c14', '#1f2333', '#dfe6ff']];
  function atmos(seed, o) { const r = rng((seed | 0) * 17 + 401), f = SKY[Math.floor(r() * SKY.length)];
    const A = { A0: [R(r, .2, .95), R(r, .3, 1.3), r(), r() * r()], A1: [R(r, .004, .034), R(r, -.2, .4), R(r, .7, 2.3), R(r, .3, 1.3)],
      A2: [Math.floor(r() * 4), R(r, .3, 1.2), R(r, .5, 1.3), Math.floor(r() * 5)], A3: [r(), R(r, .4, 1.2), r(), R(r, .3, 1)],
      sky: hex(f[0]), fog: hex(f[1]), moon: hex(f[2]) };
    if (o) { if (o.halo != null) A.A2[0] = o.halo; if (o.wet != null) A.A2[3] = o.wet; if (o.fog != null) A.A1[0] = o.fog; if (o.cloud != null) A.A0[0] = o.cloud; }
    return A; }
  const ACC = { snow: 0, frost: 1, mud: 2, ash: 3 };
  // строки надписей (белым по чёрному). Холст рисуется один раз и уходит в видеокарту.
  function textCanvas(lines) {
    lines = lines || ['НЕ ОБОРАЧИВАЙСЯ', 'ОН ЗА ТОБОЙ', 'ВЫПУСТИ НАС', 'ПОМОГИ МНЕ'];
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 256); g.fillStyle = '#fff'; g.textBaseline = 'middle';
    lines.slice(0, 4).forEach((s, row) => {
      let size = 52; g.font = `bold ${size}px Georgia, 'Times New Roman', serif`;
      while (g.measureText(s).width > 960 && size > 20) { size -= 2; g.font = `bold ${size}px Georgia, serif`; }
      let x = (1024 - g.measureText(s).width) / 2; const r = rng(row * 101 + 5);
      for (const ch of s) { g.save(); g.translate(x, row * 64 + 32 + R(r, -4, 4)); g.rotate(R(r, -.12, .12)); g.fillText(ch, 0, 0); g.restore(); x += g.measureText(ch).width; }
    });
    return c;
  }

  // «Пока игрок не смотрит»: один расчёт на предмет за кадр (угол между взглядом камеры и предметом)
  class Watcher {
    constructor() { this.items = []; this.steps = []; for (let i = 0; i < 8; i++) this.steps.push([0, 0, 0, -1]); this.stepArr = new Float32Array(32); }
    // o: {pos:[x,y,z], r: радиус, pts: [[x,y,z]...] точки предмета, grow: скорость в сек^-1, decay, passR}
    add(o) { const it = Object.assign({ r: 1, grow: .08, decay: .35, passR: 2.2, prog: 0, seenT: 0, near: false, pass: 0, seen: false }, o); this.items.push(it); return it; }
    // cam: [x,y,z], dir: единичный взгляд, halfFov: радианы (берите по большей стороне экрана)
    update(dt, cam, dir, halfFov) {
      const lim = Math.cos(halfFov * .92);
      for (const it of this.items) {
        const pts = it.pts || [it.pos]; let seen = false;
        for (const p of pts) { const vx = p[0] - cam[0], vy = p[1] - cam[1], vz = p[2] - cam[2], d = Math.hypot(vx, vy, vz) || 1e-6; if ((vx * dir[0] + vy * dir[1] + vz * dir[2]) / d > lim) { seen = true; break; } }
        it.seen = seen;
        if (seen) { it.seenT += dt; it.prog = Math.max(0, it.prog - it.decay * dt); }
        else { it.seenT = 0; it.prog = Math.min(1, it.prog + it.grow * dt); }
        const c = it.pos, d = Math.hypot(c[0] - cam[0], c[2] - cam[2]);
        if (d < it.passR) it.near = true; else if (it.near && !seen) it.pass = Math.min(1, it.pass + dt * .25);
      }
      for (const s of this.steps) if (s[3] >= 0) s[3] += dt;
      this.steps.forEach((s, i) => this.stepArr.set(s, i * 4));
    }
    // шаг героя (координаты пола). Самый новый — первый.
    step(x, z) { this.steps.pop(); this.steps.unshift([x, z, 0, 0]); }
    uTfLv(it, row) { return [it.prog, it.seenT, it.pass, row || 0]; }
  }

  // Подключение к Three.js: MeshStandardMaterial получает рецепт, износ и живые слои.
  // Все материалы делят ОДНУ программу (один ключ кэша), различаются только числами.
  function three(THREE, mat, o) {
    o = Object.assign({ recipe: 'plaster', seed: 1, wear: 0, live: 0, scale: [1, 1, 1], y0: 0, bump: 1, row: 0 }, o);
    const g = three.globals || (three.globals = makeGlobals(THREE));
    const p = params(o.recipe, o.seed), w = wear(o.wear, o.seed, o.wearOnly);
    const u = {
      uTfRecipe: { value: p.recipe }, uTfSeed: { value: p.seed }, uTfP0: { value: new THREE.Vector4(...p.P0) }, uTfP1: { value: new THREE.Vector4(...p.P1) },
      uTfC0: { value: new THREE.Color(...p.C0) }, uTfC1: { value: new THREE.Color(...p.C1) }, uTfC2: { value: new THREE.Color(...p.C2) },
      uTfW0: { value: new THREE.Vector4(...w.W0) }, uTfW1: { value: new THREE.Vector4(...w.W1) }, uTfLive: { value: o.live | 0 },
      uTfLv: { value: new THREE.Vector4(0, 0, 0, o.row) }, uTfAcc: { value: new THREE.Vector4(...(o.acc || [0, 0, 0, 0])) }, uTfTouch: { value: new THREE.Vector4(0, 0, 0, -1) },
      uTfTxt: { value: new THREE.Vector2(...(o.txt || [0, 0])) }, uTfScale: { value: new THREE.Vector3(...o.scale) }, uTfY0: { value: o.y0 }, uTfBump: { value: o.bump }
    };
    mat.userData.tf = u; mat.metalness = 1; mat.roughness = 1;
    mat.customProgramCacheKey = () => 'texture-forge-1';
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u, g.u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uTfScale;varying vec3 vTfL,vTfN,vTfW;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTfL=position*uTfScale;vTfN=normal;')
        .replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 tw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\ntw=instanceMatrix*tw;\n#endif\nvTfW=(modelMatrix*tw).xyz;}');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTfL,vTfN,vTfW;uniform float uTfY0,uTfBump;uniform vec3 uTfCamDir,uTfLight,uTfLightDir;uniform vec2 uTfCone;uniform float uTfFov;\n' + glsl())
        .replace('#include <map_fragment>', `#include <map_fragment>
float tfWl;vec3 tfn=normalize(vTfN);vec2 tfp=tfPlanar(vTfL,tfn,tfWl);TFs tfs;tfs.p=tfp;tfs.lp=vTfL;tfs.n=tfn;tfs.fw=length(fwidth(vTfL));tfs.wall=tfWl;tfs.y=vTfL.y-uTfY0;
vec3 tfL=vTfW-uTfLight;float tfd=length(tfL);tfs.beam=smoothstep(uTfCone.x,uTfCone.y,dot(tfL/tfd,uTfLightDir))*clamp(3./(1.+tfd*tfd*.3),0.,1.);
float tfk=dot(normalize(vTfW-cameraPosition),uTfCamDir);tfs.look=tfk;tfs.ecc=clamp((1.-tfk)/(1.-uTfFov),0.,1.);
vec4 tfD0=diffuseColor;TFm tfm=tfSurface(tfs);diffuseColor.rgb*=tfm.c*(1.-.35*tfm.wet);diffuseColor.a*=tfm.a;`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness*mix(tfm.r,.08,tfm.wet);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metalness*tfm.m;')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=tfBump(-vViewPosition,normal,tfm.h*uTfBump);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(uTfAcc.x>0.){tfAccum(tfm,tfs,normalize((vec4(normal,0.)*viewMatrix).xyz));diffuseColor=tfD0*vec4(tfm.c*(1.-.35*tfm.wet),tfm.a);roughnessFactor=roughness*mix(tfm.r,.08,tfm.wet);metalnessFactor=metalness*tfm.m;}\ntotalEmissiveRadiance+=tfm.e;');
    };
    mat.needsUpdate = true; return u;
  }
  function makeGlobals(THREE) {
    const tex = new THREE.CanvasTexture(textCanvas()); tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.colorSpace = THREE.NoColorSpace;
    const u = {
      uTfTime: { value: 0 }, uTfText: { value: tex }, uTfSteps: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, -1)) },
      uTfCamDir: { value: new THREE.Vector3(0, 0, -1) }, uTfLight: { value: new THREE.Vector3() }, uTfLightDir: { value: new THREE.Vector3(0, 0, -1) },
      uTfCone: { value: new THREE.Vector2(.82, .95) }, uTfFov: { value: .8 },
      uTfL: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) }, uTfLc: { value: Array.from({ length: 8 }, () => new THREE.Vector4(1, 1, 1, 0)) }
    };
    const at = atmos(1); Object.assign(u, { uTfA0: { value: new THREE.Vector4(...at.A0) }, uTfA1: { value: new THREE.Vector4(...at.A1) }, uTfA2: { value: new THREE.Vector4(...at.A2) }, uTfA3: { value: new THREE.Vector4(...at.A3) },
      uTfSkyC: { value: new THREE.Vector3(...at.sky) }, uTfFogC: { value: new THREE.Vector3(...at.fog) }, uTfMoonC: { value: new THREE.Vector3(...at.moon) } });
    return { u };
  }
  // раз в кадр для Three: время, камера, фонарь, шаги, прогресс «не смотрит»
  three.tick = (THREE, camera, t, watcher, light) => {
    const g = three.globals; if (!g) return; const u = g.u; u.uTfTime.value = t;
    camera.getWorldDirection(u.uTfCamDir.value);
    const hf = Math.atan(Math.tan(camera.fov * Math.PI / 360) * Math.hypot(1, camera.aspect)); u.uTfFov.value = Math.cos(hf);
    if (light) { light.getWorldPosition(u.uTfLight.value); if (light.target) { const tp = new THREE.Vector3(); light.target.getWorldPosition(tp); u.uTfLightDir.value.copy(tp).sub(u.uTfLight.value).normalize(); } u.uTfCone.value.set(Math.cos(light.angle || .6), Math.cos((light.angle || .6) * (1 - (light.penumbra || .3)))); }
    if (watcher) watcher.steps.forEach((s, i) => u.uTfSteps.value[i].set(s[0], s[1], s[2], s[3]));
  };

  const API = { glsl, NAMES, LIVE, ACC, params, wear, atmos, textCanvas, Watcher, three, rng, version: '1.1.0' };
  root.TextureForge = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof globalThis !== 'undefined' ? globalThis : this);
