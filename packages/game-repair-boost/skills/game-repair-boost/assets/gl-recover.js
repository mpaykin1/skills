// ВОЗВРАТ КАРТИНКИ — телефон отобрал видеокарту (webglcontextlost): игра сама ставит новый холст и renderer, без перезагрузки.
// Three.js:
//   const gl = glRecover(canvas, c => new THREE.WebGLRenderer({ canvas: c }), {
//     save: () => saveGame(),                 // сразу после потери
//     swap: () => { setupRenderer(); resize(); rebakeTextures(); },   // настройки renderer, размер, всё запечённое в текстуры
//     lower: n => { quality = Math.min(3, n); }                       // меньше точек экрана; свет, туман и эффекты не убирать
//   });
//   const renderer = gl.renderer;             // этот объект один на всю игру, внутри он подменяется сам
//   в цикле вместо draw():  gl.frame(draw);
// Старый холст остаётся сверху прозрачным и ловит касания; новый лежит под ним.
function glRecover(canvas, make, { save, swap, lower } = {}) {
  let real = make(canvas), view = canvas, busy = false, tries = 0, count = 0, n = 0, errs = 0;
  const bound = new Map(), ctx = () => real.getContext();
  const renderer = new Proxy({}, {
    get(_, k) { const v = real[k]; if (typeof v !== 'function') return v; if (!bound.has(k)) bound.set(k, v.bind(real)); return bound.get(k); },
    set(_, k, v) { real[k] = v; return true; }
  });
  function lost(e) { e?.preventDefault?.(); if (busy) return; busy = true; try { save?.(); } catch (x) { console.warn('save', x); } setTimeout(change, 150); }
  function change() {
    if (document.hidden) return setTimeout(change, 400);
    const c = document.createElement('canvas'); let r;
    c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    try { r = make(c); if (r.getContext().isContextLost()) throw 0; } catch { return setTimeout(change, Math.min(3000, 400 * ++tries)); }
    const old = real, was = view; canvas.before(c); c.addEventListener('webglcontextlost', lost);
    real = r; view = c; bound.clear(); tries = 0; errs = 0; n = 0; count++;
    try { old.dispose?.(); } catch {}
    canvas.style.opacity = 0; if (was !== canvas) was.remove();
    lower?.(count); swap?.(renderer, c); busy = false;
  }
  canvas.addEventListener('webglcontextlost', lost);
  return {
    renderer, get canvas() { return view; }, get count() { return count; }, get busy() { return busy; },
    frame(draw) {
      if (busy) return;
      try { draw(); errs = 0; } catch (e) { if (++errs === 1) console.error('draw', e); if (errs === 20 && count < 3) lost(); return; }
      if (++n % 30 === 0 && ctx().isContextLost()) lost();
    }
  };
}
