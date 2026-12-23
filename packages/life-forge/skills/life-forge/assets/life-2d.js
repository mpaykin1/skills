/* Кузница жизни · слой для игр на Canvas 2D. Нужен life-core.js. Без попиксельных циклов. */
var Life2D = (() => {
'use strict';
const { hash, rng, wave, wind, clamp, TAU } = Life;
const make = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
/* Свой вид каждой копии: отражение, размер, наклон, оттенок. id — постоянный номер или место предмета. */
function look(id, { flip = true, scale = .14, lean = .05, tints = 4 } = {}) { const r = rng('l' + id);
  return { flip: flip && r() < .5 ? -1 : 1, sx: r.bell(1, scale), sy: r.bell(1, scale), lean: r.bell(0, lean), tint: Math.floor(r() * tints), phase: r() * TAU, speed: r.range(.8, 1.25) }; }
/* Оттенки спрайта готовятся один раз; colors — цвета из палитры игры. */
function tinted(img, colors, amount = .2) { return colors.map(color => { if (!color) return img; const c = make(img.width, img.height), g = c.getContext('2d'); g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-atop'; g.globalAlpha = amount; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); return c; }); }
/* Рисует копию с опорой в нижней середине (x, y). sway — сила ветра, push — герой рядом (−1…1). Один drawImage. */
function draw(g, img, x, y, w, h, l, { time = wind.time, sway = 0, push = 0, breathe = 0 } = {}) { const src = Array.isArray(img) ? img[l.tint % img.length] : img;
  const bend = l.lean + sway * (wave(time * 1.3 * l.speed, l.phase) * .1 + wind.gust(x * .05, y * .05, time) * .16 * wind.x) + push * .3, b = 1 + breathe * wave(time * 1.7 * l.speed, l.phase);
  g.save(); g.transform(l.sx * l.flip, 0, -bend * l.sy, l.sy * b, x, y); g.drawImage(src, -w / 2, -h, w, h); g.restore(); }
/* Рваный контур вместо прямоугольника. Готовится один раз (Path2D), углы сколоты, стороны неровные, внутрь. */
function roughRect(w, h, { seed = 1, bite = .05, step = 14 } = {}) { const p = new Path2D(), r = rng('q' + seed), m = Math.min(w, h) * bite, pts = [];
  const side = (x0, y0, x1, y1, nx, ny) => { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(L / step)); for (let i = 0; i < n; i++) { const t = (i + (i ? r.range(-.3, .3) : 0)) / n, d = i ? m * (r() < .2 ? r.range(1, 2) : r.range(0, .7)) : m * r.range(.5, 1.8); pts.push([x0 + (x1 - x0) * t + nx * d + (i ? 0 : -ny * d), y0 + (y1 - y0) * t + ny * d + (i ? 0 : nx * d)]); } };
  side(0, 0, w, 0, 0, 1); side(w, 0, w, h, -1, 0); side(w, h, 0, h, 0, -1); side(0, h, 0, 0, 1, 0);
  pts.forEach(([x, y], i) => i ? p.lineTo(clamp(x, 0, w), clamp(y, 0, h)) : p.moveTo(clamp(x, 0, w), clamp(y, 0, h))); p.closePath(); return p; }
/* Плитка пола или стены: N разных копий одного рисунка (трещины, пятна, сколы) — выбирать по месту. */
function tiles(img, n = 6, { seed = 1, dark = '#1a1614', stain = '#5b4a35', cracks = .6 } = {}) { return Array.from({ length: n }, (_, k) => { const w = img.width, h = img.height, c = make(w, h), g = c.getContext('2d'), r = rng(seed + ':t' + k);
  g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 3; i++) { const x = r() * w, y = r() * h, R = w * r.range(.15, .45), q = g.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, r() < .5 ? dark : stain); q.addColorStop(1, 'transparent'); g.globalAlpha = r.range(.08, .26); g.fillStyle = q; g.fillRect(0, 0, w, h); }
  if (r() < cracks) { g.globalAlpha = .7; g.strokeStyle = dark; g.lineWidth = Math.max(1, w * .02); let x = r() * w, y = 0, a = Math.PI / 2 + r.range(-.5, .5); g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 7; i++) { a += r.range(-.8, .8); x += Math.cos(a) * w * .13; y += Math.sin(a) * h * .13; g.lineTo(x, y); if (r() < .3) { g.lineTo(x + r.range(-.12, .12) * w, y + r.range(-.12, .12) * h); g.moveTo(x, y); } } g.stroke(); }
  return c; }); }
const tileAt = (set, cx, cy, seed = 1) => { const n = set.length, i = Math.floor(hash(seed, cx, cy) * n), left = Math.floor(hash(seed, cx - 1, cy) * n); return set[i === left ? (i + 1) % n : i]; };
/* Мелкая жизнь: птицы, листья, бабочки, светлячки, пыль. Спрайты рисуются заранее, до 120 штук. */
const SHAPES = {
  leaf: (g, s, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, s * .5); g.quadraticCurveTo(s * .5, -s * .1, s, s * .5); g.quadraticCurveTo(s * .5, s * 1.1, 0, s * .5); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = s * .04; g.beginPath(); g.moveTo(0, s * .5); g.lineTo(s, s * .5); g.stroke(); },
  wing: (g, s, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, s * .5); g.bezierCurveTo(s * .1, -s * .25, s * 1.1, -s * .1, s * .85, s * .42); g.bezierCurveTo(s * .95, s * .62, s * .5, s * 1.05, 0, s * .56); g.fill(); },
  glow: (g, s, c) => { const q = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); q.addColorStop(0, '#fff'); q.addColorStop(.18, c); q.addColorStop(1, 'transparent'); g.fillStyle = q; g.fillRect(0, 0, s, s); } };
SHAPES.body = (g, s, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(s * .5, s * .02); g.bezierCurveTo(s * .72, s * .2, s * .66, s * .6, s * .56, s * .74); g.lineTo(s * .68, s); g.lineTo(s * .32, s); g.lineTo(s * .44, s * .74); g.bezierCurveTo(s * .34, s * .6, s * .28, s * .2, s * .5, s * .02); g.fill(); };
const sprite = (k, s, c) => { const q = make(s, s); SHAPES[k](q.getContext('2d'), s, c); return q; };
function ambient({ kind = 'leaf', count = 40, colors = ['#8a5a2e', '#5d4a2a', '#a8742f'], size = 14, seed = 1 } = {}) { count = Math.min(count, 120); const r = rng('a' + seed + kind), bird = kind === 'bird', two = kind === 'butterfly' || bird;
  const sp = colors.map(c => sprite(kind === 'leaf' ? 'leaf' : two ? 'wing' : 'glow', 48, c)), bodies = colors.map(c => sprite('body', 48, c)), P = Array.from({ length: count }, (_, i) => ({ x: r(), y: r(), z: r.range(.6, 1.35), ph: r() * TAU, v: r.range(.6, 1.4), s: sp[i % sp.length], b: i % sp.length, fx: 0, fy: 0 })); let last = null;
  const speed = { leaf: [26, 34], butterfly: [9, 3], firefly: [4, 2], dust: [7, 5], bird: [70, 0] }[kind] ?? [10, 6];
  /* cam — сдвиг камеры в пикселях, hero — {x,y} на экране: жизнь от него разлетается */
  return { on: true, draw(g, w, h, { time = wind.time, cam = { x: 0, y: 0 }, hero = null } = {}) { if (!this.on) return; const dt = last === null ? 0 : clamp(time - last, 0, .1); last = time; const M = 60, W = w + M * 2, H = h + M * 2; g.save(); const B = g.getTransform(), T = (a, b, c, d, e, f) => { g.setTransform(B); g.transform(a, b, c, d, e, f); };
    if (kind === 'firefly') g.globalCompositeOperation = 'lighter';
    for (const p of P) { const gust = wind.gust(p.x * 60, p.y * 60, time), t = time * p.v; let x = p.x * W + wind.driftX * speed[0] * p.v + wave(t * .7, p.ph) * 40, y = p.y * H + speed[1] * p.v * time + wave(t * .9, p.ph + 2) * 26 * (1 + gust);
      x = (((x - cam.x * p.z) % W) + W) % W - M; y = (((y - cam.y * p.z) % H) + H) % H - M;
      if (hero) { const dx = x + p.fx - hero.x, dy = y + p.fy - hero.y, d = Math.hypot(dx, dy) || 1, f = Math.max(0, 1 - d / 90); p.fx += dx / d * f * 260 * dt; p.fy += dy / d * f * 260 * dt; } p.fx *= Math.exp(-dt * .9); p.fy *= Math.exp(-dt * .9);
      const s = size * p.z, X = x + p.fx, Y = y + p.fy;
      if (two) { const f = .25 + .75 * Math.abs(Math.sin(t * (bird ? 6 : 9) + p.ph)); for (const q of [-1, 1]) { T(q * f * s / 48, bird ? -.3 * s / 48 * f : 0, 0, s / 48, X, Y); g.drawImage(p.s, 0, -24); } if (bird) { T(.42 * s / 48, 0, 0, 1.15 * s / 48, X, Y); g.drawImage(bodies[p.b], -24, -24); } }
      else if (kind === 'leaf') { const a = t * 1.1 + p.ph; T(Math.cos(a) * s / 48, Math.sin(a) * s / 48, -Math.sin(a) * s / 48 * Math.cos(t * 1.7), Math.cos(a) * s / 48 * Math.cos(t * 1.7), X, Y); g.drawImage(p.s, -24, -24); }
      else { T(1, 0, 0, 1, 0, 0); g.globalAlpha = kind === 'firefly' ? clamp(.45 + .55 * wave(t * 1.1, p.ph)) : .22; g.drawImage(p.s, X - s, Y - s, s * 2, s * 2); } }
    g.restore(); } }; }
/* Следы: кольцо на max отпечатков, старые гаснут. */
function tracks({ max = 120, life = 25, step = 16, color = 'rgba(20,14,10,.5)', size = 5 } = {}) { const L = []; let lx = 1e9, ly = 1e9, foot = 1;
  return { on: true, walk(x, y, time = wind.time) { const d = Math.hypot(x - lx, y - ly); if (d < step) return; const a = Math.atan2(y - ly, x - lx); if (lx < 1e8) { foot = -foot; L.push({ x: x - Math.sin(a) * size * foot, y: y + Math.cos(a) * size * foot, a, t: time }); if (L.length > max) L.shift(); } lx = x; ly = y; },
    draw(g, time = wind.time) { if (!this.on) return; g.save(); g.fillStyle = color; while (L.length && time - L[0].t > life) L.shift(); for (const p of L) { g.globalAlpha = 1 - (time - p.t) / life; g.beginPath(); g.ellipse(p.x, p.y, size, size * .5, p.a, 0, TAU); g.fill(); } g.restore(); }, get count() { return L.length; } }; }
return { look, tinted, draw, roughRect, tiles, tileAt, ambient, tracks, sprite, version: '1.0' };
})();
