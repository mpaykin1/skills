// Кузница пропастей · мозги у края. Выбирает Yuka (MIT), обход ищет EasyStar (MIT). Графики нет: только x, z, y.
import { Think, GoalEvaluator, Goal } from 'yuka';
import EasyStar from 'easystarjs';

const cl = (v, a, b) => v < a ? a : v > b ? b : v, ss = t => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); };
/** Характеры: во сколько раз охотнее существо выбирает способ. leapMiss — как часто не допрыгивает и повисает на краю. */
export const NATURES = {
  hunter: { hover: .15, leap: 1.15, detour: .7, wait: .7, dive: 1.1, leapMiss: .30 },
  climber: { hover: .05, leap: .8, detour: .45, wait: .4, dive: 1.6, leapMiss: .75 },
  ghost: { hover: 1.7, leap: .2, detour: .3, wait: .5, dive: 1.0, leapMiss: .2 },
  flyer: { flyer: 1, hover: 2.2, leap: 0, detour: 0, wait: 0, dive: 1.3, leapMiss: 0 },
  jumper: { hover: .1, leap: 1.8, detour: .4, wait: .4, dive: .5, leapMiss: .10 },
  heavy: { hover: 0, leap: .35, detour: 1.5, wait: 1.2, dive: .5, leapMiss: .5 },
};

export function createCrossing(G, { rand = Math.random, on = () => {}, cell = .5, radius = 10.5, center = [0, 0], block = () => false } = {}) {
  // ---- обход ----
  const n = Math.ceil(radius * 2 / cell) + 2, gx = i => center[0] - radius - cell + i * cell, ix = x => cl(Math.round((x - center[0] + radius + cell) / cell), 0, n - 1), gz = i => center[1] - radius - cell + i * cell, iz = z => cl(Math.round((z - center[1] + radius + cell) / cell), 0, n - 1), es = new EasyStar.js(); let grid = null, stamp = '';
  es.setAcceptableTiles([0]); es.enableDiagonals(); es.disableCornerCutting(); es.enableSync();
  const refresh = () => { const s = G.version + ':' + (G.open > .5 ? 1 : 0); if (s === stamp) return; stamp = s; grid = []; for (let j = 0; j < n; j++) { const r = []; for (let i = 0; i < n; i++) { const x = gx(i), z = gz(j); r.push(Math.hypot(x - center[0], z - center[1]) > radius + .3 || G.edge(x, z) < .42 || block(x, z) ? 1 : 0); } grid.push(r); } es.setGrid(grid); };
  const free = (i, j) => { for (let r = 0; r < 4; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (grid[j + b] && grid[j + b][i + a] === 0) return [i + a, j + b]; return null; };
  const path = (ax, az, bx, bz) => { refresh(); const A = free(ix(ax), iz(az)), B = free(ix(bx), iz(bz)); let r = null; if (!A || !B) return null; es.findPath(A[0], A[1], B[0], B[1], p => { r = p; }); es.calculate(); return r && r.map(p => [gx(p.x), gz(p.y)]); };
  const plen = p => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };

  // ---- выбор (Yuka): у каждого способа своя оценка, характер её усиливает ----
  class Way extends Goal { constructor(m, way) { super(m); this.way = way; } activate() { this.status = Goal.STATUS.ACTIVE; begin(this.owner, this.way); } execute() { this.activateIfInactive(); if (!this.owner.cx) this.status = Goal.STATUS.COMPLETED; } }
  class Eval extends GoalEvaluator { constructor(bias, way, f) { super(bias); this.way = way; this.f = f; } calculateDesirability(m) { return Math.max(0, this.f(m.see, m)) * (.7 + .6 * rand()) * (m.last === this.way ? .55 : 1); } setGoal(m) { m.brain.clearSubgoals(); m.brain.addSubgoal(new Way(m, this.way)); } }
  const RATE = { hover: s => s.dive ? 0 : .7, leap: s => s.dive || s.width > 3.6 * s.size || s.width < .1 ? 0 : 1 - s.width / 5 / s.size, detour: s => s.dive || !s.path ? 0 : cl(1.25 - plen(s.path) / 22, .1, 1), wait: s => s.dive ? .4 : .42, dive: s => s.dive ? 1.2 : s.width > 3.2 ? .75 : 0 };
  const brain = (m, nature) => { const N = NATURES[nature] || nature; m.nature = N; m.brain = new Think(m); for (const w in RATE) if (N[w] > 0) m.brain.addEvaluator(new Eval(N[w] * (.75 + .5 * rand()), w, RATE[w])); };
  const landing = (m, t) => { const dx = t.x - m.x, dz = t.z - m.z, L = Math.hypot(dx, dz) || 1, g = G.gap(m.x, m.z, m.x + dx / L * (L + 3), m.z + dz / L * (L + 3)); if (!g || !g.exit) return null; const x = g.exit[0] + dx / L * .55, z = g.exit[1] + dz / L * .55; return { g, x, z, dx: dx / L, dz: dz / L }; };

  function begin(m, way) { m.last = way; const c = m.cx = { way, t: 0, x: m.x, z: m.z, y: m.y }; on('way', m, way);
    if (way === 'detour') { c.path = m.see.path; c.i = 1; }
    if (way === 'wait') c.T = 1.1 + rand() * 1.5;
    if (way === 'hover') { c.hang = .9 + rand() * 1.5; c.lift = m.lift || 0; }
    if (way === 'leap') { const l = landing(m, m.see.t); if (!l) { m.cx = null; return; } c.to = l; c.miss = rand() < m.nature.leapMiss; c.pre = .38; }
    if (way === 'cling') { const r = G.rim(m.x, m.z, .02); Object.assign(c, { x: r.x, z: r.z, nx: r.nx, nz: r.nz, T: (.9 + rand() * 1.8) * (m.slow || 1), fx: m.x, fz: m.z, fy: m.y }); on('cling', m); }
    if (way === 'fall') { c.vy = 0; on('fall', m); }
    if (way === 'dive') { c.vy = 1.5; on('dive', m); } }

  const X = { brain, path, refresh, begin,
    /** Столкнули или земля ушла из-под ног. */
    slip(m, grip = .45) { if (m.cx && (m.cx.way === 'cling' || m.cx.way === 'fall')) return; m.brain && m.brain.clearSubgoals(); begin(m, rand() < grip ? 'cling' : 'fall'); },
    /** Удар по висящему: сорвать с края. */
    unhook(m, chance = .6) { if (m.cx && m.cx.way === 'cling' && rand() < chance) { begin(m, 'fall'); return true; } return false; },
    /** Вылезает из бездны рядом с точкой. */
    crawlOut(m, x, z) { const r = G.rim(x, z, .02); m.x = r.x; m.z = r.z; begin(m, 'cling'); Object.assign(m.cx, { fx: r.x - r.nx * .5, fz: r.z - r.nz * .5, fy: G.height(r.x, r.z) - 4.5, rise: 1.3, T: .5 }); },
    /* Шаг. t: {x,z,down} — герой (down=true, если он падает в бездну). Возвращает null (обычное поведение игры)
       или {x,z,y,hang,air,face,busy}: x,z,y — куда поставить, hang 0…1 — висит на краю, face — куда смотреть (рад). */
    step(m, t, dt) { m.lift = (m.lift || 0); if (!m.brain) return null; const h0 = (x, z) => G.height(x, z);
      if (!m.cx) { m.lift *= Math.exp(-dt * 3); m.lk = (m.lk || 0) - dt; if (m.lk > 0) return null; m.lk = .18; const d = Math.hypot(t.x - m.x, t.z - m.z); if (G.edge(m.x, m.z) < -.05 && !m.nature.flyer) { if (m.nature.leap > 0 || m.nature.wait > 0) X.slip(m); else begin(m, 'hover'); return X.step(m, t, 0); }
        const dive = t.down && d < 6; if (!dive && (t.down || d > 13)) return null; const g = G.gap(m.x, m.z, t.x, t.z); if (!g && !dive) return null; const near = g ? g.enter[2] : 0; if (g && near > 1.5 * Math.max(1, m.size || 1) && !dive) return null; const w = landing(m, t); m.see = { t: { x: t.x, z: t.z }, dive, size: Math.max(1, m.size || 1), width: w ? w.g.width : 9, path: dive || !(m.nature.detour > 0) ? null : path(m.x, m.z, t.x, t.z) }; m.brain.clearSubgoals(); m.brain.arbitrate(); m.brain.execute(); if (!m.cx) return null; }
      else if (m.brain.subgoals.length) m.brain.execute();
      const c = m.cx, end = () => { m.cx = null; m.brain.clearSubgoals(); m.lk = .25; }; c.t += dt; const dx = t.x - m.x, dz = t.z - m.z, d = Math.hypot(dx, dz) || 1, face = Math.atan2(dz, dx), out = { x: m.x, z: m.z, y: m.y, hang: 0, air: 0, face, busy: 1, way: c.way };
      if (c.way === 'wait') { const e = G.edge(m.x, m.z), a = G.away(m.x, m.z), k = (.55 - e) * 2 * dt; out.x += a[0] * k + -a[1] * Math.sin(c.t * 1.7) * .5 * dt; out.z += a[1] * k + a[0] * Math.sin(c.t * 1.7) * .5 * dt; out.y += (h0(out.x, out.z) - m.y) * (1 - Math.exp(-dt * 9)); if (c.t > c.T || !G.gap(m.x, m.z, t.x, t.z)) end(); }
      else if (c.way === 'hover') { const over = G.edge(m.x, m.z) < 0; if (over) c.over = (c.over || 0) + dt; const hang = over && G.edge(m.x, m.z) < -.35 && c.over < c.hang + .5; c.v = (c.v || 0) + ((hang ? .12 : d < 2 ? 0 : 1.9) - (c.v || 0)) * (1 - Math.exp(-dt * 3)); out.x += dx / d * c.v * dt; out.z += dz / d * c.v * dt; c.lift += ((.62 + .16 * Math.sin(c.t * 1.9)) - c.lift) * (1 - Math.exp(-dt * 2.6)); m.lift = c.lift; out.y += (G.o.base(out.x, out.z) + c.lift - m.y) * (1 - Math.exp(-dt * 6)); out.air = 1; out.busy = d < 3.2 ? 0 : 1; if (c.t > .6 && !over && !G.gap(m.x, m.z, t.x, t.z) || c.t > 9 && !over) end(); }
      else if (c.way === 'detour') { const p = c.path && c.path[Math.min(c.i, c.path.length - 1)]; if (!p) { end(); return null; } const ex = p[0] - m.x, ez = p[1] - m.z, e = Math.hypot(ex, ez) || 1; c.v = (c.v || 0) + (2.5 - (c.v || 0)) * (1 - Math.exp(-dt * 3)); out.x += ex / e * c.v * dt; out.z += ez / e * c.v * dt; out.y += (h0(out.x, out.z) - m.y) * (1 - Math.exp(-dt * 9)); out.face = Math.atan2(ez, ex); out.walk = c.v; if (e < .45) c.i++; c.chk = (c.chk || 0) + dt; if (c.i >= c.path.length || c.chk > .5 && (c.chk = 0, !G.gap(m.x, m.z, t.x, t.z)) || c.t > 14) end(); }
      else if (c.way === 'leap') { const l = c.to, T = .42 + .13 * l.g.width; out.face = Math.atan2(l.dz, l.dx); if (c.t < c.pre) { out.x -= l.dx * .7 * dt; out.z -= l.dz * .7 * dt; out.crouch = ss(c.t / c.pre); c.x = out.x; c.z = out.z; c.y = m.y; } else { const u = Math.min(1, (c.t - c.pre) / T), k = c.miss ? .90 : 1, tx = l.x + (l.g.exit[0] - l.x) * (c.miss ? 1.35 : 0), tz = l.z + (l.g.exit[1] - l.z) * (c.miss ? 1.35 : 0), y1 = c.miss ? G.o.base(tx, tz) - .5 : h0(l.x, l.z); if (!c.j) { c.j = 1; on('leap', m); } out.x = c.x + (tx - c.x) * u; out.z = c.z + (tz - c.z) * u; out.y = c.y + (y1 - c.y) * u + 4 * (.45 + .22 * l.g.width) * u * (1 - u); out.air = 1; if (u >= k) { if (c.miss) { m.x = out.x; m.z = out.z; m.y = out.y; begin(m, 'cling'); } else { on('land', m); end(); } } } }
      else if (c.way === 'cling') { const y0 = G.height(c.x + c.nx * .5, c.z + c.nz * .5), a = ss(c.t / (c.rise || .28)), k = ss((c.t - c.T - (c.rise || .28)) / (1.15 * (m.slow || 1))), z = m.size || 1; if (k > 0 && !c.up) { c.up = 1; on('climb', m); } const hx = c.x - c.nx * .42 * z, hz = c.z - c.nz * .42 * z; out.hang = 1 - k * k; out.rim = [c.x, y0, c.z]; out.face = Math.atan2(c.nz, c.nx); const up = Math.pow(k, .7), over = ss((k - .45) / .55), sway = Math.sin(c.t * 2.3) * .05 * (1 - k); out.x = c.fx + (hx - c.fx) * a + c.nx * over * (c.far || 1.15 * z) - c.nz * sway; out.z = c.fz + (hz - c.fz) * a + c.nz * over * (c.far || 1.15 * z) + c.nx * sway; const low = y0 - (m.hangH || 1.6); out.y = (c.fy + (low - c.fy) * a) * (1 - up) + up * h0(out.x, out.z); if (k >= 1) end(); }
      else if (c.way === 'fall' || c.way === 'dive') { c.vy -= 9.5 * dt; out.y = m.y + c.vy * dt; const g = G.away(m.x, m.z), e = G.edge(m.x, m.z); if (e > -.4) { const q = c.way === 'dive' ? 5 : 2.2; out.x -= g[0] * q * dt; out.z -= g[1] * q * dt; } else if (c.way === 'dive' && t.down) { out.x += dx * 2 * dt; out.z += dz * 2 * dt; } out.air = 1; out.spin = c.way === 'fall' ? c.t : 0; const y0 = G.o.base(m.x, m.z); if (out.y < y0 - 6.5) { if (c.way === 'fall') { out.gone = 1; } else if (!t.down) { m.x = out.x; m.z = out.z; X.crawlOut(m, t.x, t.z); } else { out.y = y0 - 6.5; c.vy = 0; } } if (out.y < y0 - .2 && e > .05 && out.y > y0 - .6) { out.y = y0; end(); } }
      return out; } };
  return X;
}
