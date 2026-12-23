// Кузница пропастей · сила прыжка: усиления складываются и тратятся на расстояние. Держишь прыжок — летишь дальше.
/* free — сколько метров прыжок бесплатный, per — метров на одно усиление (полный прыжок: free + per × усилений). */
export function createJumpPower({ max = 12, free = 3, per = 2, speed = 8, rise = 6.5, coast = 3 } = {}) {
  const E = { v: 0, max, free, per, on: false, dist: 0, up: 0, t: 0, y0: 0, used: 0 };
  E.add = n => { const a = Math.min(max - E.v, n); E.v += a; return a; };
  E.start = y => { E.dist = E.up = E.t = E.used = 0; E.y0 = y; E.on = false; };
  /** Сколько усилений нужно на пропасть шириной w. */ E.need = w => Math.max(0, Math.ceil((w - free) / per - .05));
  /* h: {x,z,y,vx,vy,vz}; dir — [x,z] единичный или null (вверх); hold — держат ли прыжок. true — летит на силе: тяжесть не прибавлять. */
  E.fly = (h, dir, hold, dt) => { E.t += dt; E.on = hold && E.v > 0 && E.t > .16; const v = Math.hypot(h.vx, h.vz), step = v * dt; E.dist += step; if (!E.on) return false; const k = (a, b) => 1 - Math.exp(-dt * b) * a; let cost = 0;
    if (dir) { const q = k(1, 5); h.vx += (dir[0] * speed - h.vx) * q; h.vz += (dir[1] * speed - h.vz) * q; const want = E.y0 + E.up + 1.5 + Math.min(1.5, E.dist * .11); h.vy += (Math.max(-2.5, Math.min(4.2, (want - h.y) * 3.2)) - h.vy) * k(1, 8); if (E.dist > free - coast) cost = step / per; }
    else { h.vy += (rise - h.vy) * k(1, 6); h.vx *= 1 - k(1, 2); h.vz *= 1 - k(1, 2); const s = Math.max(0, h.vy * dt); E.up = Math.max(E.up, h.y - E.y0 - 1); if (h.y - E.y0 > 1.4) cost = s / per; }
    cost = Math.min(E.v, cost); E.v -= cost; E.used += cost; return true; };
  return E; }
