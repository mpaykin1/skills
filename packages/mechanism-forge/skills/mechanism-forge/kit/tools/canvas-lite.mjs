// canvas-lite: tiny pure-JS subset of CanvasRenderingContext2D for previewing procedural paint
// in sessions with no browser. Nonzero fill with analytic horizontal coverage (4 sub-rows),
// strokes as quads + round joins, linear / two-circle radial gradients, clip, transforms,
// source-over and destination-out, drawImage (bilinear). PNG out via zlib. Dev tool only.
import { deflateSync } from 'node:zlib';
const TAU = Math.PI * 2;
function parseColor(s) {
  if (typeof s !== 'string') return [0, 0, 0, 1];
  s = s.trim();
  if (s[0] === '#') { let h = s.slice(1); if (h.length === 3) h = h.split('').map(x => x + x).join(''); const n = parseInt(h, 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255, 1]; }
  const m = s.match(/rgba?\(([^)]+)\)/); if (m) { const p = m[1].split(',').map(Number); return [p[0] / 255, p[1] / 255, p[2] / 255, p.length > 3 ? p[3] : 1]; }
  if (s === 'white') return [1, 1, 1, 1]; return [0, 0, 0, 1];
}
class Grad {
  constructor(kind, a, M) { this.kind = kind; this.a = a; this.M = M; this.stops = []; }
  addColorStop(o, c) { this.stops.push([o, parseColor(c)]); this.stops.sort((x, y) => x[0] - y[0]); }
  at(t, out) { const S = this.stops; if (!S.length) { out.fill(0); return; } if (!(t > S[0][0])) { out.set(S[0][1]); return; } if (t >= S[S.length - 1][0]) { out.set(S[S.length - 1][1]); return; }
    for (let i = 1; i < S.length; i++) if (t <= S[i][0]) { const [o0, c0] = S[i - 1], [o1, c1] = S[i], k = (t - o0) / (o1 - o0 || 1); for (let j = 0; j < 4; j++) out[j] = c0[j] + (c1[j] - c0[j]) * k; return; } }
}
const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
const inv = M => { const d = M[0] * M[3] - M[1] * M[2]; return [M[3] / d, -M[1] / d, -M[2] / d, M[0] / d, (M[2] * M[5] - M[3] * M[4]) / d, (M[1] * M[4] - M[0] * M[5]) / d]; };
export class Canvas {
  constructor(w = 1, h = 1) { this._w = w; this._h = h; this._alloc(); this._ctx = null; }
  _alloc() { this.data = new Float32Array(this._w * this._h * 4); }
  get width() { return this._w; } set width(v) { this._w = v; this._alloc(); }
  get height() { return this._h; } set height(v) { this._h = v; this._alloc(); }
  getContext() { return this._ctx || (this._ctx = new Ctx(this)); }
}
class Ctx {
  constructor(cv) { this.canvas = cv; this.M = [1, 0, 0, 1, 0, 0]; this.fillStyle = '#000'; this.strokeStyle = '#000'; this.lineWidth = 1; this.lineCap = 'butt'; this.lineJoin = 'miter'; this.globalAlpha = 1; this.globalCompositeOperation = 'source-over'; this.clipM = null; this.st = []; this.subs = []; this.cur = null; }
  save() { this.st.push({ M: this.M.slice(), fillStyle: this.fillStyle, strokeStyle: this.strokeStyle, lineWidth: this.lineWidth, lineCap: this.lineCap, lineJoin: this.lineJoin, globalAlpha: this.globalAlpha, globalCompositeOperation: this.globalCompositeOperation, clipM: this.clipM }); }
  restore() { const s = this.st.pop(); if (s) Object.assign(this, s); }
  setTransform(a, b, c, d, e, f) { this.M = [a, b, c, d, e, f]; } resetTransform() { this.M = [1, 0, 0, 1, 0, 0]; }
  transform(a, b, c, d, e, f) { this.M = mul(this.M, [a, b, c, d, e, f]); }
  translate(x, y) { this.transform(1, 0, 0, 1, x, y); } scale(x, y) { this.transform(x, 0, 0, y, 0, 0); } rotate(a) { const c = Math.cos(a), s = Math.sin(a); this.transform(c, s, -s, c, 0, 0); }
  _p(x, y) { const M = this.M; return [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]]; }
  beginPath() { this.subs = []; this.cur = null; }
  moveTo(x, y) { this.cur = [this._p(x, y)]; this.cur.closed = false; this.subs.push(this.cur); }
  lineTo(x, y) { if (!this.cur) return this.moveTo(x, y); this.cur.push(this._p(x, y)); }
  closePath() { if (this.cur) { this.cur.closed = true; const f = this.cur[0]; this.cur = [f.slice()]; this.cur.closed = false; this.subs.push(this.cur); } }
  _lastU() { const M = inv(this.M), p = this.cur[this.cur.length - 1]; return [M[0] * p[0] + M[2] * p[1] + M[4], M[1] * p[0] + M[3] * p[1] + M[5]]; }
  _seg() { const s = Math.sqrt(Math.abs(this.M[0] * this.M[3] - this.M[1] * this.M[2])); return s; }
  ellipse(x, y, rx, ry, rot, a0, a1, ccw) {
    let d = a1 - a0; if (!ccw && d < 0) d = d % TAU + TAU; if (ccw && d > 0) d = d % TAU - TAU; if (!ccw && a1 - a0 >= TAU) d = TAU; if (ccw && a0 - a1 >= TAU) d = -TAU;
    const n = Math.max(8, Math.ceil(Math.abs(d) * Math.max(rx, ry) * this._seg() / 3)), cr = Math.cos(rot), sr = Math.sin(rot);
    for (let i = 0; i <= n; i++) { const a = a0 + d * i / n, ex = rx * Math.cos(a), ey = ry * Math.sin(a), X = x + ex * cr - ey * sr, Y = y + ex * sr + ey * cr; i === 0 && !this.cur ? this.moveTo(X, Y) : this.lineTo(X, Y); }
  }
  arc(x, y, r, a0, a1, ccw) { this.ellipse(x, y, r, r, 0, a0, a1, ccw); }
  rect(x, y, w, h) { this.moveTo(x, y); this.lineTo(x + w, y); this.lineTo(x + w, y + h); this.lineTo(x, y + h); this.closePath(); }
  roundRect(x, y, w, h, r = 0) { if (Array.isArray(r)) r = r[0]; r = Math.min(Math.abs(r), Math.abs(w) / 2, Math.abs(h) / 2); const sx = Math.sign(w) || 1, sy = Math.sign(h) || 1;
    this.moveTo(x + r * sx, y); this.lineTo(x + w - r * sx, y); this._corner(x + w - r * sx, y + r * sy, r, -Math.PI / 2 * sy, 0, sx, sy); this.lineTo(x + w, y + h - r * sy); this._corner(x + w - r * sx, y + h - r * sy, r, 0, Math.PI / 2 * sy, sx, sy);
    this.lineTo(x + r * sx, y + h); this._corner(x + r * sx, y + h - r * sy, r, Math.PI / 2 * sy, Math.PI * sy, sx, sy); this.lineTo(x, y + r * sy); this._corner(x + r * sx, y + r * sy, r, Math.PI * sy, Math.PI * 1.5 * sy, sx, sy); this.closePath(); }
  _corner(cx, cy, r, a0, a1) { for (let i = 0; i <= 6; i++) { const a = a0 + (a1 - a0) * i / 6; this.lineTo(cx + r * Math.cos(a) * 1, cy + r * Math.sin(a)); } }
  quadraticCurveTo(cx, cy, x, y) { const [x0, y0] = this._lastU(); for (let i = 1; i <= 16; i++) { const t = i / 16, u = 1 - t; this.lineTo(u * u * x0 + 2 * u * t * cx + t * t * x, u * u * y0 + 2 * u * t * cy + t * t * y); } }
  bezierCurveTo(c1x, c1y, c2x, c2y, x, y) { const [x0, y0] = this._lastU(); for (let i = 1; i <= 20; i++) { const t = i / 20, u = 1 - t; this.lineTo(u * u * u * x0 + 3 * u * u * t * c1x + 3 * u * t * t * c2x + t * t * t * x, u * u * u * y0 + 3 * u * u * t * c1y + 3 * u * t * t * c2y + t * t * t * y); } }
  createLinearGradient(x0, y0, x1, y1) { return new Grad('l', [...this._p(x0, y0), ...this._p(x1, y1)], this.M.slice()); }
  createRadialGradient(x0, y0, r0, x1, y1, r1) { const s = this._seg(); return new Grad('r', [...this._p(x0, y0), r0 * s, ...this._p(x1, y1), r1 * s], this.M.slice()); }
  // coverage of a polygon set (device coords), nonzero
  _cov(polys) {
    const W = this.canvas.width, H = this.canvas.height; let y0 = 1e9, y1 = -1e9, x0 = 1e9, x1 = -1e9; const E = [];
    for (const P of polys) { if (P.length < 2) continue; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (a[1] === b[1]) continue; E.push(a[1] < b[1] ? [a[0], a[1], b[0], b[1], 1] : [b[0], b[1], a[0], a[1], -1]); y0 = Math.min(y0, a[1]); y1 = Math.max(y1, a[1]); x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); } }
    const by0 = Math.max(0, Math.floor(y0)), by1 = Math.min(H - 1, Math.ceil(y1)), bx0 = Math.max(0, Math.floor(x0)), bx1 = Math.min(W - 1, Math.ceil(x1));
    if (by1 < by0 || bx1 < bx0) return null; const bw = bx1 - bx0 + 1, cov = new Float32Array(bw * (by1 - by0 + 1)); const SS = 4, xs = [];
    for (let py = by0; py <= by1; py++) for (let s = 0; s < SS; s++) {
      const y = py + (s + .5) / SS; xs.length = 0;
      for (const e of E) if (y >= e[1] && y < e[3]) xs.push([e[0] + (y - e[1]) / (e[3] - e[1]) * (e[2] - e[0]), e[4]]);
      if (!xs.length) continue; xs.sort((a, b) => a[0] - b[0]); let wnd = 0;
      for (let i = 0; i < xs.length - 1; i++) { wnd += xs[i][1]; if (!wnd) continue; let a = Math.max(xs[i][0], bx0), b = Math.min(xs[i + 1][0], bx1 + 1); if (b <= a) continue;
        const row = (py - by0) * bw, ia = Math.floor(a), ib = Math.floor(b);
        if (ia === ib) { cov[row + ia - bx0] += (b - a) / SS; continue; }
        cov[row + ia - bx0] += (ia + 1 - a) / SS; for (let k = ia + 1; k < ib; k++) cov[row + k - bx0] += 1 / SS; if (ib <= bx1) cov[row + ib - bx0] += (b - ib) / SS; }
    }
    return { cov, bx0, by0, bw, bh: by1 - by0 + 1 };
  }
  _polys() { return this.subs.filter(s => s.length > 1); }
  _paint(C, style) {
    if (!C) return; const { cov, bx0, by0, bw, bh } = C, W = this.canvas.width, D = this.canvas.data, col = new Float32Array(4), ga = this.globalAlpha, out = this.globalCompositeOperation === 'destination-out', clip = this.clipM;
    const solid = typeof style === 'string' ? parseColor(style) : null;
    for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) {
      let a = Math.min(1, cov[j * bw + i]); if (a <= 0) continue; const x = bx0 + i, y = by0 + j, p = (y * W + x) * 4; if (clip) a *= clip[y * W + x]; if (a <= 0) continue;
      if (solid) col.set(solid); else this._grad(style, x + .5, y + .5, col);
      const sa = col[3] * a * ga;
      if (out) { D[p + 3] *= 1 - sa; continue; }
      const da = D[p + 3], oa = sa + da * (1 - sa); if (oa <= 0) continue;
      for (let k = 0; k < 3; k++) D[p + k] = (col[k] * sa + D[p + k] * da * (1 - sa)) / oa; D[p + 3] = oa;
    }
  }
  _grad(g, x, y, out) {
    const a = g.a; let t;
    if (g.kind === 'l') { const dx = a[2] - a[0], dy = a[3] - a[1]; t = ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1); }
    else { const qx = x - a[0], qy = y - a[1], dcx = a[3] - a[0], dcy = a[4] - a[1], r0 = a[2], dr = a[5] - a[2];
      const A = dcx * dcx + dcy * dcy - dr * dr, B = qx * dcx + qy * dcy + r0 * dr, Cc = qx * qx + qy * qy - r0 * r0;
      if (Math.abs(A) < 1e-6) t = Cc / (2 * B || 1e-6); else { const disc = B * B - A * Cc; if (disc < 0) { out.fill(0); return; } const s = Math.sqrt(disc); t = (B + s) / A; if (r0 + t * dr < 0) t = (B - s) / A; } }
    g.at(t, out);
  }
  fill() { this._paint(this._cov(this._polys()), this.fillStyle); }
  fillRect(x, y, w, h) { const s = this.subs, c = this.cur; this.beginPath(); this.rect(x, y, w, h); this.fill(); this.subs = s; this.cur = c; }
  clearRect(x, y, w, h) { const o = this.globalCompositeOperation, f = this.fillStyle; this.globalCompositeOperation = 'destination-out'; this.fillStyle = '#000'; this.fillRect(x, y, w, h); this.globalCompositeOperation = o; this.fillStyle = f; }
  _strokePolys() {
    const hw = this.lineWidth * this._seg() / 2, polys = [], round = this.lineCap === 'round' || this.lineJoin === 'round';
    const circ = (p) => { const n = Math.max(8, Math.ceil(hw * 1.5)), c = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; c.push([p[0] + hw * Math.cos(a), p[1] + hw * Math.sin(a)]); } return c; };
    for (const S of this._polys()) {
      const pts = S.closed ? [...S, S[0]] : S;
      for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 1e-9) continue; const nx = -dy / L * hw, ny = dx / L * hw;
        polys.push([[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny], [b[0] - nx, b[1] - ny], [a[0] - nx, a[1] - ny]]); }
      if (round) for (const p of pts) polys.push(circ(p));
      else for (let i = 1; i < pts.length - 1; i++) polys.push(circ(pts[i])); // approximate miter by round join
    }
    for (const P of polys) { let A = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; A += a[0] * b[1] - b[0] * a[1]; } if (A < 0) P.reverse(); }
    return polys;
  }
  stroke() { this._paint(this._cov(this._strokePolys()), this.strokeStyle); }
  strokeRect(x, y, w, h) { const s = this.subs, c = this.cur; this.beginPath(); this.rect(x, y, w, h); this.stroke(); this.subs = s; this.cur = c; }
  clip() { const C = this._cov(this._polys()), W = this.canvas.width, H = this.canvas.height, m = new Float32Array(W * H);
    if (C) for (let j = 0; j < C.bh; j++) for (let i = 0; i < C.bw; i++) m[(C.by0 + j) * W + C.bx0 + i] = Math.min(1, C.cov[j * C.bw + i]);
    if (this.clipM) for (let i = 0; i < m.length; i++) m[i] *= this.clipM[i]; this.clipM = m; }
  drawImage(img, dx, dy, dw, dh) {
    const sw = img.width, sh = img.height; if (dw === undefined) { dw = sw; dh = sh; } const S = img.data, s = this.subs, c = this.cur;
    this.beginPath(); this.rect(dx, dy, dw, dh); const C = this._cov(this._polys()); this.subs = s; this.cur = c; if (!C) return;
    const Mi = inv(this.M), W = this.canvas.width, D = this.canvas.data, ga = this.globalAlpha, clip = this.clipM;
    for (let j = 0; j < C.bh; j++) for (let i = 0; i < C.bw; i++) { let a = Math.min(1, C.cov[j * C.bw + i]); if (a <= 0) continue; const x = C.bx0 + i, y = C.by0 + j; if (clip) a *= clip[y * W + x];
      const ux = Mi[0] * (x + .5) + Mi[2] * (y + .5) + Mi[4], uy = Mi[1] * (x + .5) + Mi[3] * (y + .5) + Mi[5];
      const fx = Math.min(sw - 1, Math.max(0, (ux - dx) / dw * sw - .5)), fy = Math.min(sh - 1, Math.max(0, (uy - dy) / dh * sh - .5)), x0 = fx | 0, y0 = fy | 0, x1 = Math.min(sw - 1, x0 + 1), y1 = Math.min(sh - 1, y0 + 1), tx = fx - x0, ty = fy - y0;
      const col = [0, 0, 0, 0]; for (let k = 0; k < 4; k++) { const g = q => S[q + k]; const v00 = g((y0 * sw + x0) * 4), v10 = g((y0 * sw + x1) * 4), v01 = g((y1 * sw + x0) * 4), v11 = g((y1 * sw + x1) * 4); col[k] = (v00 * (1 - tx) + v10 * tx) * (1 - ty) + (v01 * (1 - tx) + v11 * tx) * ty; }
      const sa = col[3] * a * ga, p = (y * W + x) * 4, da = D[p + 3], oa = sa + da * (1 - sa); if (oa <= 0) continue; for (let k = 0; k < 3; k++) D[p + k] = (col[k] * sa + D[p + k] * da * (1 - sa)) / oa; D[p + 3] = oa; }
  }
  getImageData() { return { data: this.canvas.data }; } putImageData() {} measureText() { return { width: 0 }; } fillText() {} strokeText() {} setLineDash() {}
}
export function toPNG(cv, bg = null) {
  const W = cv.width, H = cv.height, D = cv.data, raw = Buffer.alloc((W * 4 + 1) * H);
  for (let y = 0; y < H; y++) { raw[y * (W * 4 + 1)] = 0; for (let x = 0; x < W; x++) { const p = (y * W + x) * 4, o = y * (W * 4 + 1) + 1 + x * 4; let a = D[p + 3];
    for (let k = 0; k < 3; k++) { let v = D[p + k]; if (bg) { v = v * a + bg[k] * (1 - a); } raw[o + k] = Math.max(0, Math.min(255, Math.round(v * 255))); } raw[o + 3] = bg ? 255 : Math.round(a * 255); } }
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 6; ih[10] = ih[11] = ih[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
