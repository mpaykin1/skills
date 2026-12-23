export const PROBE = () => {
  const S = window.__tbt = { frames: [], cur: null, lights: { dir: 0, point: 0, spot: 0, hemi: 0, rect: 0 }, shadow: false, armed: false, lamp: {} };
  const fresh = () => ({ draws: 0, tris: 0, buf: 0, tex: 0, cpu: 0, seg: [0], fbBound: false });
  S.cur = fresh();
  const tick = () => { if (S.armed) { S.cur.off = Object.values(S.lamp).filter(Boolean).length; S.frames.push(S.cur); } S.cur = fresh(); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  const triCount = (mode, count, inst = 1) => (mode === 4 ? count / 3 : (mode === 5 || mode === 6) ? Math.max(0, count - 2) : 0) * inst;
  const sizeOf = d => (d == null ? 0 : typeof d === 'number' ? d : d.byteLength || 0);
  const texBytes = a => {
    for (const x of a) if (x && typeof x === 'object' && ('width' in x) && ('height' in x) && !ArrayBuffer.isView(x)) return (x.width || 0) * (x.height || 0) * 4;
    for (const x of a) if (ArrayBuffer.isView(x)) return x.byteLength;
    const n = a.filter(v => typeof v === 'number'); return n.length >= 5 ? (n[3] || 0) * (n[4] || 0) * 4 : 0;
  };
  const wrap = (P, name, fn) => { const o = P[name]; if (!o) return; P[name] = function (...a) { try { fn.call(this, a); } catch (e) {} return o.apply(this, a); }; };
  for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!C) continue; const P = C.prototype;
    const draw = n => a => { S.cur.draws++; S.cur.seg[S.cur.seg.length - 1]++; S.cur.tris += n(a); };
    wrap(P, 'drawArrays', draw(a => triCount(a[0], a[2])));
    wrap(P, 'drawElements', draw(a => triCount(a[0], a[1])));
    wrap(P, 'drawArraysInstanced', draw(a => triCount(a[0], a[2], a[3])));
    wrap(P, 'drawElementsInstanced', draw(a => triCount(a[0], a[1], a[4])));
    wrap(P, 'bindFramebuffer', function () { S.cur.seg.push(0); });
    // Имя каждой переменной шейдера, чтобы видеть, какой лампе дали цвет 0 (= выключена, но считается).
    const gul = P.getUniformLocation; P.getUniformLocation = function (prog, name) { const l = gul.call(this, prog, name); if (l) try { l.__n = name; } catch (e) {} return l; };
    const isLamp = l => l && l.__n && /^(point|spot|directional)Lights\[\d+\]\.color$/.test(l.__n);
    wrap(P, 'uniform3fv', a => { const v = a[1]; if (isLamp(a[0]) && v && v[0] === 0 && v[1] === 0 && v[2] === 0) S.lamp[a[0].__n] = 1; else if (isLamp(a[0])) S.lamp[a[0].__n] = 0; });
    wrap(P, 'uniform3f', a => { if (isLamp(a[0]) && a[1] === 0 && a[2] === 0 && a[3] === 0) S.lamp[a[0].__n] = 1; else if (isLamp(a[0])) S.lamp[a[0].__n] = 0; });
    wrap(P, 'bufferData', a => { S.cur.buf += sizeOf(a[1]); });
    wrap(P, 'bufferSubData', a => { S.cur.buf += sizeOf(a[2]); });
    wrap(P, 'texImage2D', a => { S.cur.tex += texBytes(a); });
    wrap(P, 'texSubImage2D', a => { S.cur.tex += texBytes(a); });
    wrap(P, 'shaderSource', a => {
      const src = String(a[1] || ''); const g = re => +((src.match(re) || [])[1] || 0);
      const L = S.lights;
      // three.js подставляет число ламп прямо в размер массивов: pointLights[ 17 ] и т.п.
      const arr = n => g(new RegExp(n + '\\[\\s*(\\d+)\\s*\\]'));
      L.dir = Math.max(L.dir, g(/#define NUM_DIR_LIGHTS (\d+)/), arr('directionalLights'));
      L.point = Math.max(L.point, g(/#define NUM_POINT_LIGHTS (\d+)/), arr('pointLights'));
      L.spot = Math.max(L.spot, g(/#define NUM_SPOT_LIGHTS (\d+)/), arr('spotLights'));
      L.hemi = Math.max(L.hemi, g(/#define NUM_HEMI_LIGHTS (\d+)/), arr('hemisphereLights'));
      L.rect = Math.max(L.rect, g(/#define NUM_RECT_AREA_LIGHTS (\d+)/), arr('rectAreaLights'));
      if (/#define USE_SHADOWMAP/.test(src)) S.shadow = true;
    });
  }
  const C2 = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
  if (C2) { wrap(C2, 'getImageData', () => { S.cur.cpu++; }); wrap(C2, 'putImageData', () => { S.cur.cpu++; }); }
};

