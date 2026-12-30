// cloak.js — рваный плащ-юбка: полосы-цепочки на verlet. Верх держат бёдра, полосы догоняют тело,
// по ним бежит волна, ноги их расталкивают. Фиксированный шаг 1/60 — одинаково на любом FPS.
import * as THREE from 'three';
const V3 = THREE.Vector3;
export class Cloak {
  constructor(H, opts, rnd) {
    const K = this.K = opts.strips || 15, M = this.M = 9;
    this.H = H; this.n = K * M; this.acc = 0;
    const cz = H.czH, top = H.skirtTop, ra = H.hipR.a * 1.12, rb = H.hipR.b * 1.12;
    this.rest = new Float32Array(this.n * 3); this.pos = new Float32Array(this.n * 3); this.prev = new Float32Array(this.n * 3);
    this.th = []; this.hw = [];
    const len = th => { const c = Math.cos(th); const f = opts.lenFront, s = opts.lenSide, b = opts.lenBack; return c > 0 ? s + (f - s) * c * c : s + (b - s) * c * c; };
    for (let k = 0; k < K; k++) {
      const th = (k + .5) / K * Math.PI * 2 + (rnd() - .5) * .16, L = len(th) * (.7 + rnd() * .45);
      this.th.push(th);
      const w = []; const tear = 2 + Math.floor(rnd() * (M - 3));
      for (let j = 0; j < M; j++) {
        const t = j / (M - 1), fl = 1 + opts.flare * Math.pow(t, .7);
        const x = Math.sin(th) * ra * fl, z = cz + Math.cos(th) * rb * fl, y = top - L * Math.pow(t, .95);
        this.rest.set([x, y, z], (k * M + j) * 3);
        let hw = Math.PI * ra / K * 1.12 * fl * (1 - .6 * Math.pow(t, 2.2)) * (.8 + rnd() * .4);
        if (j === tear) hw *= .55;                                   // рваное место
        w.push(hw);
      }
      w[M - 1] = 0; this.hw.push(w);
      this.tipSkew = this.tipSkew || []; this.tipSkew.push((rnd() - .5) * 1.6);
    }
    this.pos.set(this.rest); this.prev.set(this.rest);
    this.seg = new Float32Array(this.n);                           // длины звеньев — один раз, не в каждом шаге
    for (let i = 1; i < this.n; i++) { const a = i * 3, b = a - 3; this.seg[i] = Math.hypot(this.rest[a] - this.rest[b], this.rest[a + 1] - this.rest[b + 1], this.rest[a + 2] - this.rest[b + 2]); }
    // сетка: 3 вершины на узел (левый край, складка, правый край)
    const nv = this.n * 3, P = new Float32Array(nv * 3), R = new Float32Array(nv * 3), UV = new Float32Array(nv * 2), I = [];
    for (let k = 0; k < K; k++) for (let j = 0; j < M; j++) for (let s = 0; s < 3; s++) { const v = (k * M + j) * 3 + s; UV[v * 2] = s / 2; UV[v * 2 + 1] = j / (M - 1); }
    for (let k = 0; k < K; k++) for (let j = 0; j < M - 1; j++) for (let s = 0; s < 2; s++) { const a = (k * M + j) * 3 + s, b = a + 1, c = a + 3, d = b + 3; I.push(a, c, b, b, c, d); }
    const g = this.geo = new THREE.BufferGeometry();
    this.aP = new THREE.BufferAttribute(P, 3).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.aP);
    g.setAttribute('aRest', new THREE.BufferAttribute(R, 3)); g.setAttribute('uv', new THREE.BufferAttribute(UV, 2)); g.setIndex(I);
    this.writeMesh(R, this.rest);
    this.writeMesh(P, this.pos);
    g.boundingSphere = new THREE.Sphere(new V3(0, 1, 0), 3);
    this._m = new THREE.Matrix4(); this._v = new V3(); this._w = new V3();
  }
  writeMesh(out, src) {
    const { K, M } = this, a = new V3(), b = new V3(), side = new V3(), out3 = new V3(), up = new V3(0, 1, 0);
    for (let k = 0; k < K; k++) for (let j = 0; j < M; j++) {
      const i = (k * M + j) * 3; a.fromArray(src, i);
      const jn = Math.min(M - 1, j + 1), jp = Math.max(0, j - 1); b.fromArray(src, (k * M + jn) * 3).sub(this._t1 = (this._t1 || new V3()).fromArray(src, (k * M + jp) * 3)).normalize();
      out3.set(a.x, 0, a.z - this.H.czH); if (out3.lengthSq() < 1e-8) out3.set(Math.sin(this.th[k]), 0, Math.cos(this.th[k])); out3.normalize();
      side.crossVectors(b.lengthSq() > 0 ? b : up, out3).normalize();
      const hw = this.hw[k][j], fold = hw * .35;
      const skew = j === M - 1 ? this.tipSkew[k] * this.hw[k][M - 2] : 0;
      for (let s = 0; s < 3; s++) {
        const o = s - 1, v = (i + s) * 3;
        out[v] = a.x + side.x * (o * hw + skew) + out3.x * (s === 1 ? fold : 0);
        out[v + 1] = a.y + side.y * (o * hw + skew);
        out[v + 2] = a.z + side.z * (o * hw + skew) + out3.z * (s === 1 ? fold : 0);
      }
    }
  }
  // hips: матрица кости бёдер относительно корня героя (из позы покоя), legs: [[p0,p1,r],...] капсулы ног
  step(dt, time, hipsM, legs, wind) {
    this.acc = Math.min(this.acc + dt, 1 / 20);
    const h = 1 / 60, { K, M, rest, pos, prev } = this, hp = this.H.J.hips, T = this._v, Q = this._w, g = -6.5 * h * h;
    while (this.acc >= h) {
      this.acc -= h;
      for (let k = 0; k < K; k++) for (let j = 0; j < M; j++) {
        const i = (k * M + j) * 3; T.set(rest[i] - hp.x, rest[i + 1] - hp.y, rest[i + 2] - hp.z).applyMatrix4(hipsM);
        if (j === 0) { prev[i] = pos[i]; prev[i + 1] = pos[i + 1]; prev[i + 2] = pos[i + 2]; pos[i] = T.x; pos[i + 1] = T.y; pos[i + 2] = T.z; continue; }
        const t = j / (M - 1), wave = Math.sin(time * 2.3 + this.th[k] * 3 + j * .8) * .9 + Math.sin(time * 5.1 + k * 1.7 - j * 1.3) * .35;
        const vx = (pos[i] - prev[i]) * .975, vy = (pos[i + 1] - prev[i + 1]) * .975, vz = (pos[i + 2] - prev[i + 2]) * .975;
        prev[i] = pos[i]; prev[i + 1] = pos[i + 1]; prev[i + 2] = pos[i + 2];
        const ox = Math.sin(this.th[k]), oz = Math.cos(this.th[k]), f = (wind + .35) * wave * h * h * t;
        pos[i] += vx + ox * f; pos[i + 1] += vy + g; pos[i + 2] += vz + oz * f;
        const ks = .012 + .35 * Math.pow(1 - t, 3);               // память формы: у пояса жёстко, к низу свободно
        pos[i] += (T.x - pos[i]) * ks; pos[i + 1] += (T.y - pos[i + 1]) * ks; pos[i + 2] += (T.z - pos[i + 2]) * ks;
        for (const [a, b, r] of legs) {                            // ноги расталкивают полосы
          const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z, L2 = abx * abx + aby * aby + abz * abz;
          let u = ((pos[i] - a.x) * abx + (pos[i + 1] - a.y) * aby + (pos[i + 2] - a.z) * abz) / L2; u = u < 0 ? 0 : u > 1 ? 1 : u;
          const dx = pos[i] - (a.x + abx * u), dy = pos[i + 1] - (a.y + aby * u), dz = pos[i + 2] - (a.z + abz * u), d = Math.hypot(dx, dy, dz);
          if (d < r && d > 1e-5) { const p = (r - d) / d; pos[i] += dx * p; pos[i + 1] += dy * p; pos[i + 2] += dz * p; }
        }
      }
      for (let it = 0; it < 2; it++) for (let k = 0; k < K; k++) for (let j = 1; j < M; j++) {   // длина звеньев
        const i = (k * M + j) * 3, p = i - 3, L = this.seg[k * M + j];
        const dx = pos[i] - pos[p], dy = pos[i + 1] - pos[p + 1], dz = pos[i + 2] - pos[p + 2], d = Math.hypot(dx, dy, dz) || 1e-6, c = (d - L) / d;
        if (j === 1) { pos[i] -= dx * c; pos[i + 1] -= dy * c; pos[i + 2] -= dz * c; }
        else { pos[i] -= dx * c * .5; pos[i + 1] -= dy * c * .5; pos[i + 2] -= dz * c * .5; pos[p] += dx * c * .5; pos[p + 1] += dy * c * .5; pos[p + 2] += dz * c * .5; }
      }
    }
    this.writeMesh(this.aP.array, pos); this.aP.needsUpdate = true;
  }
  snap(hipsM) { const hp = this.H.J.hips, T = this._v; for (let i = 0; i < this.n * 3; i += 3) { T.set(this.rest[i] - hp.x, this.rest[i + 1] - hp.y, this.rest[i + 2] - hp.z).applyMatrix4(hipsM); this.pos[i] = this.prev[i] = T.x; this.pos[i + 1] = this.prev[i + 1] = T.y; this.pos[i + 2] = this.prev[i + 2] = T.z; } }
}
