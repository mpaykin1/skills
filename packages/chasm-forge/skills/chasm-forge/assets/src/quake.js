// Кузница пропастей · землетрясение: старая трещина смыкается, земля дрожит и светится, новая раскрывается в другом месте.
const ss = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
/* upload — генератор заливки в видеокарту (C.upload); hero() -> [x,z]; busy() — true, пока герой падает: тогда не смыкаем;
   on(событие,данные): 'warn' и 'open' (звук), 'dust' и 'crumble' ({x,z} — где пыль и камни), 'shake' (сила 0…1), 'done' */
export function createQuake(G, { upload = function* () {}, hero = () => G.o.start, busy = () => false, on = () => {}, rand = Math.random, close = 1.4, warn = 1.5, open = 2.3 } = {}) {
  const Q = { phase: 'idle', t: 0, count: 0 }; let it = null, next = 0; const spot = () => { const l = G.live.lines[0], p = l[rand() * l.length | 0]; return { x: p[0], z: p[1] }; };
  Q.start = () => { if (Q.phase !== 'idle') return false; Q.phase = 'close'; Q.t = 0; Q.count++; return true; };
  Q.update = dt => { if (Q.phase === 'idle') return; Q.t += dt; next -= dt;
    if (Q.phase === 'close') { if (busy() && G.open > 0) return; G.open = Math.max(0, G.open - dt / close); if (G.open === 0) { Q.phase = 'build'; it = (function* () { const ok = yield* G.rebuild(hero()); if (ok) yield* upload(); return ok; })(); } }
    else if (Q.phase === 'build') { const r = it.next(); if (r.done) { it = null; Q.t = 0; Q.phase = r.value ? 'warn' : 'idle'; if (r.value) on('warn'); } }
    else if (Q.phase === 'warn') { G.warn = ss(Q.t / 1.1); on('shake', .2); if (next < 0) { next = .22; on('dust', spot()); } if (Q.t > warn) { Q.phase = 'open'; Q.t = 0; on('open'); } }
    else { G.open = ss(Q.t / open); G.warn = 1 - .8 * ss(Q.t / (open + .3)); on('shake', .22 * Math.max(0, 1 - Q.t / (open + .3))); if (next < 0) { next = .12; on('crumble', spot()); } if (Q.t > open + .3) { G.warn = 0; G.open = 1; Q.phase = 'idle'; on('done'); } } };
  return Q; }
