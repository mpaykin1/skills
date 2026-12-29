// ГЛАЗ КОНТРОЛЁРА. Вставляется в страницу до кода игры под случайным именем. Игра о проверке не знает и помогать не обязана.
// 1) Three.js любой сборки сам сообщает о своих сценах и рендерере.
// 2) Контролёр поворачивает камеру поверх игры: культинг, вода и вся обработка игры отрабатывают как у игрока.
// 3) Режим «глина»: вместо цвета — расстояние до точки. Краска, туман, свет и обработка в нём не видны.
(() => {
  const T = { renderers: [], pairs: new Map(), frames: 0, errors: [], mode: 0, quiet: 0, up: 0, fc: 0, ft: 0, per: [], over: null, asks: [], redir: false, fbo: null };
  Object.defineProperty(window, '__OTK', { value: T, configurable: false, writable: false, enumerable: false });
  addEventListener('error', e => T.errors.push(String(e.message)));

  // ── кадр игры: после её собственного рисования выполняем заказы контролёра ──
  const raf0 = window.requestAnimationFrame.bind(window); let armed = false;
  const after = () => { if (T.fc) { T.per.push([T.fc, Math.round(T.ft)]); if (T.per.length > 60) T.per.shift(); } T.fc = T.ft = 0; const a = T.asks; if (a.length && a[0].skip-- <= 0) { const q = a.shift(); let r = null; try { r = snap(q); } catch (e) { r = { fail: String(e && e.stack || e) }; } q.ok(r); } };
  window.requestAnimationFrame = f => raf0(t => { f(t); if (!armed) { armed = true; Promise.resolve().then(() => { armed = false; after(); }); } });

  // ── Three.js ──
  const dev = new EventTarget();
  dev.addEventListener('observe', e => { const o = e.detail; if (o && !o.isScene && typeof o.render === 'function' && !T.renderers.includes(o)) { T.renderers.push(o); hook(o); } });
  Object.defineProperty(window, '__THREE_DEVTOOLS__', { value: dev, configurable: true, writable: true });
  function hook(r) {
    const f = r.render; r.__raw = f;
    r.render = function (s, c) {
      if (!T.quiet && !T.deep && c && s && s.isScene !== undefined) { const p = T.pairs.get(s) || { n: 0 }; const q = r.getRenderTarget(), e = r.domElement; p.c = c; p.r = r; p.n++; p.at = performance.now(); p.area = q ? q.width * q.height : e.width * e.height; T.pairs.set(s, p); T.frames++; if (c.isPerspectiveCamera) turn(c); }
      T.deep = (T.deep || 0) + 1; try { return f.apply(this, arguments); } finally { T.deep--; } // вложенный вызов — зеркало воды, а не глаз игрока
    };
  }
  // Поворот головы поверх игры: чистая матрица камеры хранится отдельно, сдвиг не накапливается
  function turn(c) {
    if (c.__otk) return; c.__otk = true; const own = c.updateMatrixWorld; let clean = null;
    c.updateMatrixWorld = function (force) {
      if (clean && !this.matrixAutoUpdate) this.matrixWorld.copy(clean); own.call(this, force); const o = T.over || (T.hold ? {} : null); T.base = Array.from(this.matrixWorld.elements); if (!o) { clean = null; return; }
      clean = this.matrixWorld.clone(); if (T.hold) this.matrixWorld.fromArray(T.hold); /* голова закреплена: игра может вести героя дальше, снимки остаются из одной точки */ const m = this.matrixWorld.elements, V = this.position.constructor, R = (x, y, z, w) => { const M = clean.clone(); M.makeRotationFromQuaternion(new this.quaternion.constructor(x, y, z, w)); return M; };
      const p = new V(m[12], m[13], m[14]), rot = this.matrixWorld.clone(); rot.elements[12] = rot.elements[13] = rot.elements[14] = 0; if (o.yaw) rot.premultiply(R(0, Math.sin(o.yaw / 2), 0, Math.cos(o.yaw / 2))); if (o.pitch) rot.multiply(R(Math.sin(o.pitch / 2), 0, 0, Math.cos(o.pitch / 2)));
      const e = rot.elements; if (o.pivot) { // обход вокруг точки, на которую смотрит игрок (камера за спиной героя)
        const k = o.pivot, f0 = new V(-m[8], -m[9], -m[10]), q = p.clone().addScaledVector(f0, k); p.set(q.x + e[8] * k, q.y + e[9] * k, q.z + e[10] * k); }
      if (o.fwd) { const d = new V(-e[8], 0, -e[10]).normalize(); p.addScaledVector(d, o.fwd); } if (o.side) { p.x += e[0] * o.side; p.y += e[1] * o.side; p.z += e[2] * o.side; } if (o.up) p.y += o.up;
      e[12] = p.x; e[13] = p.y; e[14] = p.z; this.matrixWorld.copy(rot); this.matrixWorldInverse.copy(rot).invert();
    };
    c.updateMatrixWorld(true);
  }

  // ── шейдеры: режим «глина» ──
  const TAIL = o => `
uniform highp int otkMode;
void main(){ otk_main(); if(otkMode==1){ highp float z=clamp(log2(1.+1./max(gl_FragCoord.w,1e-6))/14.,0.,.99999); highp vec3 e=fract(z*vec3(1.,255.,65025.)); e-=e.yzz*vec3(1./255.,1./255.,0.); ${o}=vec4(gl_FragCoord.z>.99998?vec3(1.):e,1.); } }`;
  function patch(src) {
    if (!/\bvoid\s+main\s*\(\s*(void)?\s*\)/.test(src) || /otk_main/.test(src)) return src; let out = 'gl_FragColor';
    if (/^\s*#version\s+300/m.test(src)) { const o = [...src.matchAll(/(layout\s*\(\s*location\s*=\s*(\d+)\s*\)\s*)?\bout\s+(?:highp\s+|mediump\s+|lowp\s+)?(vec4|uvec4|ivec4|float|vec2|vec3)\s+(\w+)\s*;/g)].find(m => m[3] === 'vec4' && (!m[2] || m[2] === '0')); if (!o) return src; out = o[4]; }
    else if (!/gl_FragColor/.test(src)) { if (/gl_FragData\s*\[\s*0\s*\]/.test(src)) out = 'gl_FragData[0]'; else return src; }
    return src.replace(/\bvoid\s+main\s*\(\s*(void)?\s*\)/, 'void otk_main()') + TAIL(out);
  }
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) {
    if (!C) continue; const P = C.prototype, w = (n, f) => { const o = P[n]; if (o) P[n] = f(o); }, kinds = new WeakMap(), st = new WeakMap(), S = g => { let s = st.get(g); if (!s) st.set(g, s = { blend: false, prog: null }); return s; };
    w('createShader', o => function (t) { const s = o.call(this, t); if (s) kinds.set(s, t); return s; });
    w('shaderSource', o => function (s, src) { return o.call(this, s, kinds.get(s) === 0x8B30 ? patch(String(src)) : src); });
    w('enable', o => function (c) { if (c === 0x0BE2) S(this).blend = true; return o.call(this, c); });
    w('disable', o => function (c) { if (c === 0x0BE2) S(this).blend = false; return o.call(this, c); });
    w('useProgram', o => function (p) { S(this).prog = p; return o.call(this, p); });
    w('bindFramebuffer', o => function (t, f) { return o.call(this, t, T.redir && !f && T.fbo ? T.fbo : f); });
    w('drawBuffers', o => function (a) { return o.call(this, T.redir && a && a[0] === 0x0405 ? [0x8CE0] : a); });
    const before = g => { const s = S(g), p = s.prog; if (!p) return true; if (p.__otkLoc === undefined) { p.__otkLoc = g.getUniformLocation(p, 'otkMode'); p.__otkM = 0; } if (p.__otkM !== T.mode && p.__otkLoc) { g.uniform1i(p.__otkLoc, T.mode); p.__otkM = T.mode; } return !(T.mode === 1 && (s.blend || !p.__otkLoc)); }; // прозрачное (лучи, дымка, свечение) предметом не считается
    const cnt = (m, n, k = 1) => { if (T.quiet) return; T.fc++; T.ft += (m === 4 ? n / 3 : m === 5 || m === 6 ? Math.max(0, n - 2) : 0) * k; };
    w('drawElements', o => function (m, n) { if (!before(this)) return; cnt(m, n); return o.apply(this, arguments); });
    w('drawArrays', o => function (m, a, n) { if (!before(this)) return; cnt(m, n); return o.apply(this, arguments); });
    w('drawRangeElements', o => function (m, a, b, n) { if (!before(this)) return; cnt(m, n); return o.apply(this, arguments); });
    w('drawElementsInstanced', o => function (m, n, t, f, k) { if (!before(this)) return; cnt(m, n, k); return o.apply(this, arguments); });
    w('drawArraysInstanced', o => function (m, a, n, k) { if (!before(this)) return; cnt(m, n, k); return o.apply(this, arguments); });
    for (const n of ['texImage2D', 'texSubImage2D', 'texStorage2D']) w(n, o => function () { T.up++; return o.apply(this, arguments); });
  }

  // Главная сцена — объёмная камера и больше всего треугольников
  T.main = () => { let best = null; const now = performance.now(), big = Math.max(1, ...[...T.pairs.values()].map(p => p.area || 0)); for (const [s, p] of T.pairs) { if (!p.c || !p.c.isPerspectiveCamera) continue; let tri = 0; s.traverseVisible(o => { const g = o.geometry; if (!o.isMesh || !g) return; const ic = o.isInstancedMesh ? o.count : g.isInstancedBufferGeometry ? Math.min(g.instanceCount, 1e7) : 1; tri += (g.index ? g.index.count : g.attributes.position?.count || 0) / 3 * ic; }); const v = tri * (now - p.at < 20000 ? 1 : .001) * (p.area >= big * .6 ? 1 : .01) * (s.parent ? .1 : 1); /* маленькая картинка или вложенная сцена — это зеркало, а не глаз игрока */ if (!best || v > best.v) best = { v, s, c: p.c, r: p.r, tri }; } return best; };
  T.state = () => { const m = T.main(); if (!m) return null; const i = m.r.info || {}, el = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return { tri: Math.round(m.tri / 500), geo: i.memory?.geometries, prog: i.programs?.length, frames: T.frames, cover: !!el && el.tagName !== 'CANVAS' && el !== document.body && el !== document.documentElement && !el.contains(m.r.domElement) && el.getBoundingClientRect().width > innerWidth * .8 && el.getBoundingClientRect().height > innerHeight * .8 && +getComputedStyle(el).opacity > .5 }; };
  T.lamps = () => { const m = T.main(); let on = 0, off = 0; m?.s.traverseVisible(o => { if (o.isPointLight || o.isSpotLight || o.isRectAreaLight) o.intensity > 0 ? on++ : off++; }); return { on, off }; };
  T.ask = q => new Promise(ok => T.asks.push({ skip: 2, ...q, ok }));
  const b64 = a => { let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode.apply(null, a.subarray(i, i + 32768)); return btoa(s); };
  const c2 = document.createElement('canvas'), x2 = c2.getContext('2d', { willReadFrequently: true });
  // Снимок сразу после кадра игры: готовая картинка игрока и «глина» той же камерой
  function snap({ W, H, clay = true }) {
    const m = T.main(); if (!m) return null; const { s, c, r } = m, g = r.getContext(), cv = [...document.querySelectorAll('canvas')].filter(q => q.width > 32 && q.getClientRects().length && getComputedStyle(q).visibility !== 'hidden' && +getComputedStyle(q).opacity > .02).sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight), top = cv.includes(r.domElement) ? r.domElement : cv[0] || r.domElement;
    const out = { W, H }; c2.width = W; c2.height = H; x2.drawImage(top, 0, 0, W, H); out.pic = b64(new Uint8Array(x2.getImageData(0, 0, W, H).data.buffer)); out.proj = Array.from(c.projectionMatrix.elements); out.world = Array.from(c.matrixWorld.elements); out.aspect = r.domElement.width / r.domElement.height;
    if (clay) {
      if (!T.fbo) { T.redir = false; const t = g.createTexture(), d = g.createRenderbuffer(), a0 = g.getParameter(g.ACTIVE_TEXTURE), t0 = g.getParameter(g.TEXTURE_BINDING_2D), f0 = g.getParameter(g.FRAMEBUFFER_BINDING), rb = g.getParameter(g.RENDERBUFFER_BINDING); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, W, H, 0, g.RGBA, g.UNSIGNED_BYTE, null); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); g.bindRenderbuffer(g.RENDERBUFFER, d); g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT24 || g.DEPTH_COMPONENT16, W, H); const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, d); g.bindFramebuffer(g.FRAMEBUFFER, f0); g.bindRenderbuffer(g.RENDERBUFFER, rb); g.activeTexture(a0); g.bindTexture(g.TEXTURE_2D, t0); T.fbo = f; }
      const keep = { tgt: r.getRenderTarget(), auto: r.autoClear, sh: r.shadowMap.autoUpdate, need: r.shadowMap.needsUpdate, col: r.getClearColor(new (color(s))()), a: r.getClearAlpha(), bg: s.background, vis: [] }, size = new (Object.getPrototypeOf(c.position).constructor)(); T.quiet++;
      // небо-купол и небесный задник в глине не нужны: всё дальше 700 м — небо
      try {
        T.redir = true; r.setRenderTarget(null); g.bindFramebuffer(g.FRAMEBUFFER, null); const vp = r.getSize(size), pr = r.getPixelRatio(); r.setViewport(0, 0, W / pr, H / pr); r.setScissorTest(false); r.autoClear = false; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; s.background = null; r.setClearColor(0xffffff, 1);
        g.clearColor(1, 1, 1, 1); g.clearDepth(1); g.depthMask(true); g.colorMask(true, true, true, true); g.disable(g.SCISSOR_TEST); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); r.resetState?.(); T.redir = true; g.bindFramebuffer(g.FRAMEBUFFER, null); r.setViewport(0, 0, W / pr, H / pr);
        T.mode = 1; r.__raw.call(r, s, c); T.mode = 0; g.bindFramebuffer(g.FRAMEBUFFER, null); const a = new Uint8Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, a); out.clay = b64(a); r.setViewport(0, 0, vp.x, vp.y);
      } finally { T.mode = 0; T.redir = false; s.background = keep.bg; r.setClearColor(keep.col, keep.a); r.autoClear = keep.auto; r.shadowMap.autoUpdate = keep.sh; r.shadowMap.needsUpdate = keep.need; r.resetState?.(); r.setRenderTarget(keep.tgt); T.quiet--; }
    }
    return out;
  }
  function color(s) { let C = null; for (const r of T.renderers) { void r; } s.traverse(o => { if (!C) { const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m?.color?.isColor) C = m.color.constructor; else if (o.color?.isColor) C = o.color.constructor; } }); return C || class { constructor() { this.isColor = true; this.r = this.g = this.b = 0; } copy(o) { this.r = o.r; this.g = o.g; this.b = o.b; return this; } set() { return this; } getHex() { return 0; } clone() { const q = new this.constructor(); return q.copy(this); } getRGB(t) { t.r = this.r; t.g = this.g; t.b = this.b; return t; } }; }
})();
