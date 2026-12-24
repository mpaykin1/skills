// СТУПЕНИ КАРТИНКИ — тяжёлые слои включаются по одному. Не потянула видеокарта — выключается только эта ступень.
// const steps = gpuSteps({ order: [1, 2, 4, 8], save: o => store('gx', o), load: () => read('gx'),
//   apply: mask => { MASK = mask; for (const m of materials) m.needsUpdate = true; },   // onBeforeCompile смотрит на MASK
//   calm: () => !inFight });                                                             // новую ступень пробовать не в бою
// materials: customProgramCacheKey = () => 'g' + (MASK & его_ступени), needsUpdate только тем, чьи ступени изменились;   onBeforeCompile: if (MASK & 4) вставить слой износа;
// старт: steps.boot() до первого кадра;  после каждого кадра: steps.frame(gl);
// webglcontextlost: steps.lost(), затем новый холст и renderer (game-repair-boost/assets/gl-recover.js).
function gpuSteps({ order, save, load, apply, calm = () => true, tryFrames = 45, warm = 100 }) {
  const G = Object.assign({ ok: 0, ban: 0, boot: 0, tr: 0, trn: 0 }, load() || {}); let mask = 0, n = 0, t0 = 0, wait = 0;
  const set = m => { mask = m; apply(m); };
  return {
    get mask() { return mask; }, get state() { return G; },
    boot() { // страница погибла прошлый раз: пробную ступень запретить со второго раза, удачные проверить заново
      if (G.tr) { if (++G.trn > 1) { G.ban |= G.tr; G.trn = 0; } G.tr = 0; }
      if (G.boot) G.ok = 0; G.boot = 1; save(G); set(G.ok & ~G.ban);
    },
    lost(hidden = document.hidden) {
      if (hidden) return; // в свёрнутой вкладке видеокарту отбирают у всех, ступень не виновата
      const b = G.tr || [...order].reverse().find(x => mask & x) || 0;
      G.ban |= b; G.ok &= ~b; G.tr = 0; G.trn = 0; n = 0; save(G); set(mask & ~b);
    },
    frame(gl) {
      if (++n === 90 && G.boot) { G.boot = 0; save(G); }
      if (G.tr) {
        if (n - t0 === 8 || n - t0 === tryFrames - 5) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); // дождаться видеокарты
        if (!gl.isContextLost() && n - t0 > tryFrames) { G.ok |= G.tr; G.tr = 0; G.trn = 0; save(G); }
        return;
      }
      if (n < warm) return; const b = order.find(x => !((G.ok | G.ban) & x)); if (!b || !calm() && ++wait < 900) return;
      wait = 0; G.tr = b; t0 = n; save(G); set(mask | b);
    }
  };
}
