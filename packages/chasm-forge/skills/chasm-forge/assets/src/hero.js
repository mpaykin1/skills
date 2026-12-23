// Кузница пропастей · герой у края: когда падает, когда перешагивает, куда возвращается.
export function createEdgeGuard(G, { fallTime = 1.05, coyote = .14, tolerance = .16, need = .55, center = null, radius = 0, block = () => false } = {}) {
  const S = { safe: null, down: 0, near: 0, late: 0 };
  /* h: {x,z,air,brave} — brave=true, если герой бежит или кувыркается сам (его можно уронить);
     возвращает 'fall' | 'edge' (мягко остановлен у края, x/z исправлены) | null */
  S.check = (h, dt) => { const e = G.edge(h.x, h.z); S.near = e; if (S.down) return null; if (h.air) { S.late = 0; return null; } if (e > need && !block(h.x, h.z)) S.safe = [h.x, h.z]; if (e > 0) { S.late = 0; if (!h.brave && e < .14) { const a = G.away(h.x, h.z); h.x += a[0] * (.14 - e); h.z += a[1] * (.14 - e); return 'edge'; } return null; }
    if (!h.brave) { const a = G.away(h.x, h.z); h.x += a[0] * (.15 - e); h.z += a[1] * (.15 - e); return 'edge'; } S.late += dt; return S.late > coyote || e < -.45 ? 'fall' : null; };
  /** Приземление: можно ли встать; прощает недолёт до tolerance метров и подвигает на край. */
  S.land = h => { const e = G.edge(h.x, h.z); if (e >= 0) return true; if (e > -tolerance) { const a = G.away(h.x, h.z); h.x += a[0] * (.2 - e); h.z += a[1] * (.2 - e); return true; } return false; };
  /** Держит падающего внутри стен. */
  S.inside = h => { const e = G.edge(h.x, h.z), w = -.34; if (e > w) { const a = G.away(h.x, h.z); h.x -= a[0] * (e - w); h.z -= a[1] * (e - w); } };
  /** Точка возврата: последний твёрдый шаг, если он ещё твёрдый. */
  S.back = () => { let p = S.safe || G.o.start; if (G.edge(p[0], p[1]) < need) { const r = G.rim(p[0], p[1], need + .2); p = [r.x, r.z]; } for (let i = 0; i < 40 && (G.edge(p[0], p[1]) < need || block(p[0], p[1])); i++) { const a = i * 2.4, r = .4 + i * .12, q = [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r]; if (G.edge(q[0], q[1]) >= need && !block(q[0], q[1])) { p = q; break; } } return p; };
  return S; }
