// Кузница пропастей · падение героя в бездну и возврат, подсказка прыжка, хватка лап.
import { reach } from './reach.js';
/* ED — createEdgeGuard. h: {x,y,z,vx,vy,vz,air}. on: 'drop' (сорвался), 'dark' true|false (затемнить экран), 'back' {x,z,yaw} (вернулся: снять здоровье, камеру за спину) */
export function createFall(G, ED, { on = () => {}, dark = 2.2, depth = 7.5, gravity = 11.5 } = {}) { const F = { active: false, count: 0 }; let shade = false;
  F.start = h => { if (F.active) return; F.active = true; F.count++; ED.down = 1; h.air = true; h.vy = Math.min(h.vy, -.6); on('drop', h); };
  /** true, пока падает. Вызывать каждый шаг вместо обычного движения. */
  F.update = (h, dt) => { if (!F.active) return false; const k = Math.exp(-1.4 * dt); h.vx *= k; h.vz *= k; h.x += h.vx * dt; h.z += h.vz * dt; h.vy -= gravity * dt; h.y += h.vy * dt; ED.inside(h); const y0 = G.o.base(h.x, h.z); if (h.y < y0 - dark && !shade) { shade = true; on('dark', true); }
    if (h.y < y0 - depth) { const p = ED.back(), a = G.away(p[0], p[1]); Object.assign(h, { x: p[0], z: p[1], y: G.height(p[0], p[1]), vx: 0, vy: 0, vz: 0, air: false }); F.active = false; ED.down = 0; shade = false; on('dark', false); on('back', { x: p[0], z: p[1], yaw: Math.atan2(-a[0], -a[1]) }); } return F.active; };
  return F; }
/** Мигать ли кнопкой прыжка: впереди близко пропасть, и её можно перепрыгнуть. */
export function jumpHint(G, x, z, yaw, { max = 3.3, near = 2.4 } = {}) { const g = G.gap(x, z, x + Math.sin(yaw) * 5.6, z + Math.cos(yaw) * 5.6, .2); return !!(g && g.exit && g.enter[2] < near && g.width < max); }
/** Лапы висящего монстра. arms: [[плечо,локоть,кисть],…] в мировых точках; c — ответ X.step (c.rim, c.hang, c.face). Возвращает новые точки. */
export function gripArms(arms, c, spread = .95) { const k = Math.min(1, c.hang * 1.4), f = [Math.cos(c.face), Math.sin(c.face)], n = arms.length; return arms.map((a, i) => { const s = (i - (n - 1) / 2) * (n > 2 ? .42 : spread), t = [c.rim[0] - f[1] * s + f[0] * .16, c.rim[1] + .05, c.rim[2] + f[0] * s + f[1] * .16], h = a[2]; return reach(a.map(p => p.slice()), h.map((v, j) => v + (t[j] - v) * k), 5); }); }
