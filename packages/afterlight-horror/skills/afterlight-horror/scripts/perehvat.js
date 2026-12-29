// ПЕРЕХВАТ. Вставляется в страницу до кода игры. Игра о проверке не знает и помогать не обязана.
// 1) Three.js любой сборки (даже сжатой) сам сообщает о своих сценах и рендерере.
// 2) В каждый пиксельный шейдер добавлен режим «глина»: вместо цвета — глубина точки. Краски, туман, зерно и пост в нём не видны.
(() => {
  const T = { scenes: [], renderers: [], pairs: new Map(), frames: 0, errors: [], mode: 0, quiet: 0, gl: null, tri: 0, calls: 0, up: 0, fc: 0, ft: 0, per: [] };
  Object.defineProperty(window, '__OTK', { value: T, configurable: false, writable: false, enumerable: false });
  const raf0 = window.requestAnimationFrame.bind(window), beat = () => { if (T.fc) { T.per.push([T.fc, Math.round(T.ft)]); if (T.per.length > 60) T.per.shift(); } T.fc = T.ft = 0; raf0(beat); }; raf0(beat); // сколько рисует настоящий кадр игры: зеркала и пост тоже считаются
  const dev = new EventTarget();
  dev.addEventListener('observe', e => {
    const o = e.detail; if (!o) return;
    if (o.isScene) { if (!T.scenes.includes(o)) T.scenes.push(o); }
    else if (typeof o.render === 'function' && !T.renderers.includes(o)) { T.renderers.push(o); hookRender(o); }
  });
  function hookRender(r) {
    const f = r.render; r.__raw = f;
    r.render = function (s, c) {
      if (!T.quiet && !T.depth && c && s && s.isScene !== undefined) { const p = T.pairs.get(s) || { n: 0 }; p.c = c; p.r = r; p.n++; p.at = performance.now(); T.pairs.set(s, p); T.frames++; }
      T.depth = (T.depth || 0) + 1; try { return f.apply(this, arguments); } finally { T.depth--; } // вложенный вызов — это зеркало воды, а не камера игрока
    };
  }
  Object.defineProperty(window, '__THREE_DEVTOOLS__', { value: dev, configurable: true, writable: true });
  addEventListener('error', e => T.errors.push(String(e.message)));

  const TAIL = o => `
uniform highp int otkMode;
void main(){ otk_main(); if(otkMode==1){ highp float z=gl_FragCoord.z; if(z>=.999999){ ${o}=vec4(1.); return; } highp vec3 e=fract(z*vec3(1.,255.,65025.)); e-=e.yzz*vec3(1./255.,1./255.,0.); ${o}=vec4(e,1.); } }`;
  function patch(src) {
    if (!/\bvoid\s+main\s*\(\s*(void)?\s*\)/.test(src) || /otk_main/.test(src)) return src;
    let out = 'gl_FragColor';
    if (/^\s*#version\s+300/m.test(src)) {
      const outs = [...src.matchAll(/(layout\s*\(\s*location\s*=\s*(\d+)\s*\)\s*)?\bout\s+(?:highp\s+|mediump\s+|lowp\s+)?(vec4|uvec4|ivec4|float|vec2|vec3)\s+(\w+)\s*;/g)];
      const o = outs.find(m => m[3] === 'vec4' && (!m[2] || m[2] === '0')); if (!o) return src; out = o[4];
    } else if (!/gl_FragColor/.test(src)) { if (/gl_FragData\s*\[\s*0\s*\]/.test(src)) out = 'gl_FragData[0]'; else return src; }
    return src.replace(/\bvoid\s+main\s*\(\s*(void)?\s*\)/, 'void otk_main()') + TAIL(out);
  }
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    if (!C) continue; const P = C.prototype, w = (n, f) => { const o = P[n]; if (o) P[n] = f(o); };
    const kinds = new WeakMap(), st = new WeakMap(), S = g => { let s = st.get(g); if (!s) st.set(g, s = { blend: false, prog: null }); return s; };
    w('createShader', o => function (t) { const s = o.call(this, t); if (s) kinds.set(s, t); return s; });
    w('shaderSource', o => function (s, src) { return o.call(this, s, kinds.get(s) === 0x8B30 ? patch(String(src)) : src); });
    w('enable', o => function (c) { if (c === 0x0BE2) S(this).blend = true; return o.call(this, c); });
    w('disable', o => function (c) { if (c === 0x0BE2) S(this).blend = false; return o.call(this, c); });
    w('useProgram', o => function (p) { S(this).prog = p; return o.call(this, p); });
    const before = g => {
      const s = S(g), p = s.prog; T.gl = g; if (!p) return true;
      if (p.__otkLoc === undefined) { p.__otkLoc = g.getUniformLocation(p, 'otkMode'); p.__otkM = 0; }
      if (p.__otkM !== T.mode && p.__otkLoc) { g.uniform1i(p.__otkLoc, T.mode); p.__otkM = T.mode; }
      return !(T.mode === 1 && (s.blend || !p.__otkLoc)); // в «глине» прозрачное не рисуем: лучи и дымка не считаются предметами
    };
    const cnt = (m, n, k = 1) => { const q = (m === 4 ? n / 3 : m === 5 || m === 6 ? Math.max(0, n - 2) : 0) * k; if (T.quiet) { T.calls++; T.tri += q; } else { T.fc++; T.ft += q; } };
    w('drawElements', o => function (m, n) { if (!before(this)) return; cnt(m, n); return o.apply(this, arguments); });
    w('drawArrays', o => function (m, a, n) { if (!before(this)) return; cnt(m, n); return o.apply(this, arguments); });
    w('drawRangeElements', o => function (m, a, b, n) { if (!before(this)) return; cnt(m, n); return o.apply(this, arguments); });
    w('drawElementsInstanced', o => function (m, n, t, f, k) { if (!before(this)) return; cnt(m, n, k); return o.apply(this, arguments); });
    w('drawArraysInstanced', o => function (m, a, n, k) { if (!before(this)) return; cnt(m, n, k); return o.apply(this, arguments); });
    for (const n of ['texImage2D', 'texSubImage2D', 'texStorage2D']) w(n, o => function () { T.up++; return o.apply(this, arguments); });
  }

  // Главная сцена — та, что рисуется объёмной камерой и в которой больше всего треугольников.
  T.main = () => {
    let best = null; const now = performance.now();
    for (const [s, p] of T.pairs) {
      if (!p.c || p.c.isOrthographicCamera) continue; let tri = 0;
      s.traverseVisible(o => { const g = o.geometry; if (!o.isMesh || !g) return; tri += (g.index ? g.index.count : g.attributes.position?.count || 0) / 3 * (o.isInstancedMesh ? o.count : 1); });
      const v = tri * (now - p.at < 20000 ? 1 : .001); if (!best || v > best.v) best = { v, s, c: p.c, r: p.r, tri };
    }
    return best;
  };
  // Состояние загрузки: пока числа растут, сцена ещё строится
  T.state = () => { const m = T.main(); if (!m) return null; const i = m.r.info || {}, el = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return { tri: Math.round(m.tri), geo: i.memory?.geometries, tex: i.memory?.textures, prog: i.programs?.length, up: T.up, frames: T.frames, cover: !!el && el.tagName !== 'CANVAS' && el !== document.body && el !== document.documentElement && !el.contains(m.r.domElement) && el.getBoundingClientRect().width > innerWidth * .8 && +getComputedStyle(el).opacity > .5 }; };
  T.lamps = () => { const m = T.main(); let on = 0, off = 0; m?.s.traverseVisible(o => { if (o.isPointLight || o.isSpotLight || o.isRectAreaLight) o.intensity > 0 ? on++ : off++; }); return { on, off }; };
  const b64 = a => { let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode.apply(null, a.subarray(i, i + 32768)); return btoa(s); };
  // Снимок сцены чужой камерой: поворот головы dyaw/dpitch и шаг fwd от камеры игры.
  T.snap = (W, H, { yaw = 0, pitch = 0, fwd = 0, up = 0, clay = true, color = true, pose = null } = {}) => {
    const m = T.main(); if (!m) return null; const { s, c, r } = m, g = r.getContext();
    const keep = { tgt: r.getRenderTarget(), pr: r.getPixelRatio(), auto: r.autoClear, sh: r.shadowMap.autoUpdate, need: r.shadowMap.needsUpdate, asp: c.aspect, info: r.info.autoReset };
    const size = r.getSize(new (c.position.constructor)()); // Vector3 годится: читаем x,y
    const pos = c.position.clone(), quat = c.quaternion.clone(), par = c.parent, wm = c.matrixWorld.clone(), wa = c.matrixAutoUpdate, wn = c.matrixWorldAutoUpdate, sco = r.getScissorTest?.();
    T.quiet++; const out = { W, H };
    try {
      r.setRenderTarget(null); r.setPixelRatio(1); r.setSize(W, H, false); r.setScissorTest?.(false); r.setViewport?.(0, 0, W, H); r.autoClear = true;
      // мировое положение камеры, без родителя
      const wp = pos.clone().setFromMatrixPosition(wm), wq = quat.clone().setFromRotationMatrix(wm); if (par) { par.remove(c); }
      const Y = quat.clone().set(0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)), X = quat.clone().set(Math.sin(pitch / 2), 0, 0, Math.cos(pitch / 2));
      c.matrixAutoUpdate = true; c.matrixWorldAutoUpdate = true; c.quaternion.copy(Y).multiply(wq).multiply(X); c.position.copy(wp);
      if (fwd) { const d = pos.clone().set(0, 0, -1).applyQuaternion(c.quaternion); d.y = 0; d.normalize(); c.position.addScaledVector(d, fwd); } c.position.y += up;
      if (pose) { c.position.fromArray(pose.p); c.quaternion.fromArray(pose.q); }
      c.aspect = W / H; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
      out.proj = Array.from(c.projectionMatrix.elements); out.cam = c.position.toArray(); out.pose = { p: c.position.toArray(), q: c.quaternion.toArray() }; out.up = pos.clone().set(0, 1, 0).applyQuaternion(c.quaternion.clone().invert()).toArray();
      const read = () => { const a = new Uint8Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, a); return b64(a); };
      r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false;
      if (color) { T.tri = T.calls = 0; r.__raw.call(r, s, c); out.color = read(); out.tri = Math.round(T.tri); out.calls = T.calls; }
      if (clay) { const bg = s.background, fg = s.fog; T.mode = 1; g.clearColor(1, 1, 1, 1); s.background = null; const cc = r.getClearColor(bg?.isColor ? bg.clone() : new (findColor(s))()), ca = r.getClearAlpha(); r.setClearColor(0xffffff, 1); r.__raw.call(r, s, c); out.clay = read(); T.mode = 0; r.setClearColor(cc, ca); s.background = bg; }
    } finally {
      T.mode = 0; if (par) par.add(c); c.position.copy(pos); c.quaternion.copy(quat); c.matrixAutoUpdate = wa; c.matrixWorldAutoUpdate = wn; c.aspect = keep.asp; c.updateProjectionMatrix(); c.updateMatrixWorld(true);
      r.shadowMap.autoUpdate = keep.sh; r.shadowMap.needsUpdate = keep.need || true; r.autoClear = keep.auto; r.setPixelRatio(keep.pr); r.setSize(size.x, size.y, false); r.setRenderTarget(keep.tgt); if (sco) r.setScissorTest(sco); T.quiet--;
    }
    return out;
  };
  function findColor(s) { let C = null; s.traverse(o => { if (!C) { const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m?.color?.isColor) C = m.color.constructor; else if (o.color?.isColor) C = o.color.constructor; } }); return C; }
})();
