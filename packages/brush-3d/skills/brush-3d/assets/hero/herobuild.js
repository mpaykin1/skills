// herobuild.js — сборка 3D-героя по ориентирам эскиза: пластины брони, шипы, кисти с когтями, скелет.
// Вся геометрия в позе покоя (как на эскизе); каждая вершина жёстко привязана к одной кости (броня из пластин).
import * as THREE from 'three';
const V3 = THREE.Vector3;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ s >>> 15, 1 | s) + 0x6D2B79F5 | 0, ((s ^ s >>> 7) >>> 0) % 100000) / 100000); }
const spow = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);

// ── сборщик: вершины, кости, вид материала (0 броня, 1 ткань, 2 когти/кость) ──
class Builder {
  constructor() { this.p = []; this.n = []; this.i = []; this.b = []; this.k = []; }
  add(g, bone, kind = 0) {
    if (!g.attributes.normal) g.computeVertexNormals();
    const o = this.p.length / 3, P = g.attributes.position.array, N = g.attributes.normal.array;
    for (let j = 0; j < P.length; j++) { this.p.push(P[j]); this.n.push(N[j]); }
    for (let j = 0; j < P.length / 3; j++) { this.b.push(bone); this.k.push(kind); }
    if (g.index) for (const j of g.index.array) this.i.push(o + j); else for (let j = 0; j < P.length / 3; j++) this.i.push(o + j);
  }
  geometry() {
    const g = new THREE.BufferGeometry(), nv = this.p.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    const si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), kd = new Float32Array(nv);
    for (let j = 0; j < nv; j++) { si[j * 4] = this.b[j]; sw[j * 4] = 1; kd[j] = this.k[j]; }
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    g.setAttribute('aKind', new THREE.Float32BufferAttribute(kd, 1));
    g.setIndex(nv > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeBoundingSphere();
    return g;
  }
}

// ── труба по кольцам: центр c, оси u (полуширина a) и v (полуглубина b), суперэллипс ──
// θ = 0 смотрит по v (вперёд), θ = π/2 — по u. dy(θ) — сдвиг кольца по оси трубы (шеврон пластины)
function tube(rings, seg = 20, e = 2.4, capA = true, capB = true) {
  const P = [], I = [], nr = rings.length, q = 2 / e;
  for (const r of rings) for (let s = 0; s < seg; s++) {
    const th = s / seg * Math.PI * 2, cu = spow(Math.sin(th), q) * r.a, cv = spow(Math.cos(th), q) * r.b, d = r.dy ? r.dy(th) : 0;
    P.push(r.c.x + r.u.x * cu + r.v.x * cv + r.t.x * d, r.c.y + r.u.y * cu + r.v.y * cv + r.t.y * d, r.c.z + r.u.z * cu + r.v.z * cv + r.t.z * d);
  }
  for (let j = 0; j < nr - 1; j++) for (let s = 0; s < seg; s++) { const a = j * seg + s, b = j * seg + (s + 1) % seg, c = a + seg, d = b + seg; I.push(a, c, b, b, c, d); }
  const cap = (j, flip) => { const ci = P.length / 3, r = rings[j]; P.push(r.c.x, r.c.y, r.c.z); for (let s = 0; s < seg; s++) { const a = j * seg + s, b = j * seg + (s + 1) % seg; flip ? I.push(ci, a, b) : I.push(ci, b, a); } };
  if (capA) cap(0, true); if (capB) cap(nr - 1, false);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  return g;
}
const DOWN = new V3(0, -1, 0), XU = new V3(1, 0, 0), ZV = new V3(0, 0, 1);
const vring = (x, y, z, a, b, dy) => ({ c: new V3(x, y, z), u: XU, v: ZV, t: DOWN, a: Math.max(a, 1e-4), b: Math.max(b, 1e-4), dy });

// шип-лезвие: основание — ромб (ширина вдоль w, толщина вдоль tdir), острые грани (свои вершины на грань)
function blade(base, dir, len, w, th, wdir, bend) {
  const d = dir.clone().normalize(), W = wdir.clone().sub(d.clone().multiplyScalar(wdir.dot(d))).normalize(), T = new V3().crossVectors(d, W);
  const tip = base.clone().addScaledVector(d, len); if (bend) tip.add(bend);
  const mid = base.clone().addScaledVector(d, len * .35);
  const pts = [base.clone().addScaledVector(W, w), base.clone().addScaledVector(T, th), base.clone().addScaledVector(W, -w), base.clone().addScaledVector(T, -th)];
  const kink = [mid.clone().addScaledVector(W, w * .55), mid.clone().addScaledVector(T, th * .6), mid.clone().addScaledVector(W, -w * .55), mid.clone().addScaledVector(T, -th * .6)];
  const P = [];
  for (let s = 0; s < 4; s++) { const a = pts[s], b = pts[(s + 1) % 4], c = kink[s], e = kink[(s + 1) % 4];
    P.push(...a.toArray(), ...b.toArray(), ...e.toArray(), ...a.toArray(), ...e.toArray(), ...c.toArray(), ...c.toArray(), ...e.toArray(), ...tip.toArray()); }
  P.push(...pts[0].toArray(), ...pts[2].toArray(), ...pts[1].toArray(), ...pts[0].toArray(), ...pts[3].toArray(), ...pts[2].toArray());
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}
// коготь: изогнутый конус по дуге
function claw(base, dir, curlAxis, len, r, curl, seg = 8, rings = 7) {
  const R = []; let c = base.clone(), d = dir.clone().normalize();
  const q = new THREE.Quaternion().setFromAxisAngle(curlAxis, curl / (rings - 1));
  for (let j = 0; j < rings; j++) {
    const t = j / (rings - 1), u = new V3().crossVectors(d, curlAxis).normalize(), v = curlAxis.clone();
    R.push({ c: c.clone(), u, v, t: d.clone(), a: r * (1 - t * .96), b: r * (1 - t * .96) * .85 });
    c.addScaledVector(d, len / (rings - 1)); d.applyQuaternion(q);
  }
  return { g: tube(R, seg, 2, true, false), tip: c };
}
// купол наплечника: верхняя часть эллипсоида, открыт снизу
function dome(c, rx, ry, rz, cut = -.35, seg = 22, st = 9) {
  const P = [], I = [];
  for (let j = 0; j <= st; j++) { const ph = Math.PI / 2 - (Math.PI / 2 - Math.asin(cut)) * (1 - j / st) - 0; const phi = Math.asin(cut) + (Math.PI / 2 - Math.asin(cut)) * (j / st);
    for (let s = 0; s < seg; s++) { const th = s / seg * Math.PI * 2; P.push(c.x + Math.cos(phi) * Math.sin(th) * rx, c.y + Math.sin(phi) * ry, c.z + Math.cos(phi) * Math.cos(th) * rz); } }
  for (let j = 0; j < st; j++) for (let s = 0; s < seg; s++) { const a = j * seg + s, b = j * seg + (s + 1) % seg; I.push(a, b, a + seg, b, b + seg, a + seg); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

// ── скелет ──
export const BONES = ['root', 'hips', 'spine', 'chest', 'neck', 'head',
  ...['L', 'R'].flatMap(s => ['upArm', 'foreArm', 'hand', 'f0a', 'f0b', 'f1a', 'f1b', 'f2a', 'f2b', 'f3a', 'f3b', 'thumb', 'thigh', 'shin', 'foot'].map(n => n + s))];
const PARENT = { hips: 'root', spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck' };
for (const s of ['L', 'R']) Object.assign(PARENT, { ['upArm' + s]: 'chest', ['foreArm' + s]: 'upArm' + s, ['hand' + s]: 'foreArm' + s, ['thumb' + s]: 'hand' + s,
  ['thigh' + s]: 'hips', ['shin' + s]: 'thigh' + s, ['foot' + s]: 'shin' + s,
  ...Object.fromEntries([0, 1, 2, 3].flatMap(f => [['f' + f + 'a' + s, 'hand' + s], ['f' + f + 'b' + s, 'f' + f + 'a' + s]])) });

export function makeBones(J) {
  const bones = BONES.map(n => { const b = new THREE.Bone(); b.name = n; return b; });
  BONES.forEach((n, i) => { const p = PARENT[n], pos = J[n] || J[p] || new V3(); if (p) { bones[BONES.indexOf(p)].add(bones[i]); bones[i].position.copy(pos).sub(J[p] || new V3()); } else bones[i].position.copy(pos); });
  return bones;
}
// ── главная функция: описание эскиза D → геометрия, кости, точки для плаща и эффектов ──
export function buildHero(D, eyes, seed = 7) {
  const r = rng(seed), B = new Builder(), bi = n => BONES.indexOf(n), HM = D.HM;
  const T = [...D.trunk].sort((a, b) => b.yM - a.yM);                 // сверху вниз
  const at = y => {                                                  // туловище на высоте y (интерполяция)
    if (y >= T[0].yM) return T[0]; if (y <= T[T.length - 1].yM) return T[T.length - 1];
    let lo = 0, hi = T.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m].yM > y) lo = m; else hi = m; }
    const A = T[lo], Bq = T[hi], k = (A.yM - y) / (A.yM - Bq.yM || 1);
    return { cx: A.cx + (Bq.cx - A.cx) * k, a: A.a + (Bq.a - A.a) * k, cz: A.cz + (Bq.cz - A.cz) * k, b: A.b + (Bq.b - A.b) * k };
  };
  const Yy = D.y, J = {};                                             // суставы (точки покоя)
  const czC = at(Yy.arm).cz, czH = at(Yy.hip + .02).cz;
  J.root = new V3(0, 0, 0); J.hips = new V3(0, Yy.hip, czH); J.spine = new V3(0, (Yy.hip + Yy.arm) / 2, at((Yy.hip + Yy.arm) / 2).cz);
  J.chest = new V3(0, Yy.arm, czC); J.neck = new V3(0, Yy.shoulder - .01, at(Yy.shoulder).cz); J.head = new V3(0, Yy.neck, at(Yy.neck).cz);
  const ankY = clamp(HM * .07, .08, .2), legX0 = D.leg.off * .85, legX1 = D.leg.off;
  const foot = D.side ? D.side.footLen : HM * .1;
  // пластины туловища: шлем, горжет, грудь, живот, пояс
  const plate = (y0, y1, bone, o = {}) => {
    const n = Math.max(3, Math.round((y0 - y1) / (HM * .009))), R = [];
    for (let j = 0; j <= n; j++) {
      const t = j / n, y = y0 + (y1 - y0) * t, s = at(y), fl = 1 + (o.flare ?? .07) * t * t + (o.top ?? -.02) * (1 - t) * (1 - t);
      const dy = j === n && o.chev ? th => -o.chev * Math.pow(Math.max(0, Math.cos(th)), 3) + o.chev * .25 * Math.pow(Math.max(0, -Math.cos(th)), 2) : null;
      R.push(vring(s.cx, y, s.cz, s.a * fl * (o.sx ?? 1), s.b * fl * (o.sz ?? 1), dy));
    }
    B.add(tube(R, o.seg ?? 18, o.e ?? 2.3, true, true), bi(bone), o.kind ?? 0);
  };
  // шлем с длинным шипом — одна форма, верх по силуэту сходится в острие
  { const R = [], y0 = HM, y1 = Yy.neck - .03, n = 46;
    for (let j = 0; j <= n; j++) { const t = j / n, y = y0 + (y1 - y0) * Math.pow(t, .8), s = at(y); R.push(vring(s.cx, y, s.cz, Math.max(s.a, .003) * 1.02, Math.max(s.b, .003) * 1.0)); }
    B.add(tube(R, 22, 2.2, false, true), bi('head'));
    // забрало: острый козырёк-гребень спереди по оси
    const ey = eyes.yM, se = at(ey);
    B.add(blade(new V3(0, ey + .02, se.cz + se.b * .82), new V3(0, -.25, 1), se.b * .45, se.a * .35, se.a * .08, XU), bi('head'));
  }
  // горжет и грудь
  plate(Yy.neck - .01, Yy.shoulder - .06, 'neck', { flare: .1, chev: .02 });
  const chestTop = Yy.shoulder - .05, chestBot = Yy.arm - .02;
  const edges = [chestTop, ...D.plates.filter(y => y < chestTop - .04 && y > Yy.hip + .04), Yy.hip + .03].sort((a, b) => b - a);
  // если линий мало — делим ровными лентами
  const bands = []; for (let j = 0; j < edges.length - 1; j++) { const a = edges[j], b = edges[j + 1], k = Math.max(1, Math.round((a - b) / (HM * .045))); for (let q = 0; q < k; q++) bands.push([a - (a - b) * q / k, a - (a - b) * (q + 1) / k]); }
  bands.forEach(([a, b], j) => plate(a + .008, b - .012, (a + b) / 2 > chestBot ? 'chest' : 'spine', { flare: .09, chev: j === 0 ? .06 : .03, top: -.04 }));
  plate(Yy.hip + .04, Yy.hip - .07, 'hips', { flare: .05, sx: 1.06, sz: 1.08, kind: 1, top: .02 });
  // шипы на спине (по виду сбоку)
  if (D.side) for (const s of D.side.back) if (s.yM > Yy.hip + .04 && s.h > HM * .015) {
    const t = at(s.yM), base = new V3(t.cx, s.yM, t.cz - t.b * .8), bone = s.yM > Yy.neck ? 'head' : s.yM > Yy.arm ? 'chest' : 'spine';
    B.add(blade(base, new V3(0, .45, -1), Math.min(s.h * 1.4, HM * .09), HM * .018, HM * .006, XU, new V3(0, s.h * .3, 0)), bi(bone));
  }
  // руки, кисти, ноги — зеркально
  const handTips = {}, sideOut = {};
  for (const [S, sg] of [['L', -1], ['R', 1]]) {
    const prof = D.arm.length ? D.arm : [{ yM: Yy.arm, c: D.chestHW + D.armHW, hw: D.armHW }, { yM: Yy.wrist, c: D.chestHW + D.armHW * 1.6, hw: D.armHW * .8 }];
    const pa = y => { if (y >= prof[0].yM) return prof[0]; if (y <= prof[prof.length - 1].yM) return prof[prof.length - 1]; let j = 0; while (j < prof.length - 1 && prof[j + 1].yM > y) j++; const A = prof[j], Q = prof[j + 1], k = (A.yM - y) / (A.yM - Q.yM || 1); return { c: A.c + (Q.c - A.c) * k, hw: A.hw + (Q.hw - A.hw) * k }; };
    const hwA = D.armHW, sjy = Yy.shoulder - (Yy.shoulder - Yy.arm) * .3, sjx = Math.min(D.chestHW + hwA * .45, prof[0].c);
    J['upArm' + S] = new V3(sg * sjx, sjy, czC);
    const armAt = y => { if (y > Yy.arm) { const k = (sjy - y) / (sjy - Yy.arm); const p0 = pa(Yy.arm); return { c: sjx + (p0.c - sjx) * k, hw: hwA * (1.15 - .1 * k) }; } return pa(y); };
    const elY = (sjy + Yy.wrist) / 2 + .01;
    J['foreArm' + S] = new V3(sg * armAt(elY).c, elY, czC);
    const wr = armAt(Yy.wrist); J['hand' + S] = new V3(sg * wr.c, Yy.wrist, czC + .01);
    const armPlate = (y0, y1, bone, flare) => { const n = 8, R = []; for (let j = 0; j <= n; j++) { const t = j / n, y = y0 + (y1 - y0) * t, a = armAt(y); const f = 1 + flare * t * t - .03 * (1 - t); R.push(vring(sg * a.c, y, czC, a.hw * f, a.hw * .92 * f)); } B.add(tube(R, 16, 2.3), bi(bone)); };
    const upB = [sjy + .03, elY - .01], foB = [elY + .015, Yy.wrist - .005];
    for (let q = 0; q < 3; q++) armPlate(upB[0] - (upB[0] - upB[1]) * q / 3 + .004, upB[0] - (upB[0] - upB[1]) * (q + 1) / 3 - .012, 'upArm' + S, .1);
    armPlate(elY + .035, elY - .035, 'foreArm' + S, .16);                // налокотник
    for (let q = 0; q < 3; q++) armPlate(foB[0] - (foB[0] - foB[1]) * q / 3 - .01, foB[0] - (foB[0] - foB[1]) * (q + 1) / 3 - .014, 'foreArm' + S, .14 + q * .04);
    // шипы предплечий и плеч — по выступам края руки на эскизе
    for (const s of D.armSpikes) { const y = clamp(s.yM, Yy.wrist + .02, sjy - .02), a = armAt(y), bone = y > elY ? 'upArm' + S : 'foreArm' + S;
      B.add(blade(new V3(sg * (a.c + a.hw * .7), y, czC - a.hw * .2), new V3(sg, .55, -.15), Math.min(s.h * 1.25, HM * .06), (s.y1 - s.y0) * .35 + .012, .008, new V3(0, 1, 0), new V3(0, s.h * .35, 0)), bi(bone)); }
    // наплечник: купол + нижняя ламель + шипы по контуру эскиза
    const pc = new V3(sg * Math.max(D.pauld.x, sjx), Math.min(D.pauld.yM, sjy + .06), czC), pr = D.pauld.r;
    B.add(dome(pc, pr * 1.05, pr * .62, pr * .95, -.25), bi('upArm' + S));
    B.add(dome(pc.clone().add(new V3(sg * pr * .12, -pr * .32, 0)), pr * .95, pr * .45, pr * .86, -.1), bi('upArm' + S));
    for (const s of D.pauld.spikes) { const d = new V3(sg * Math.cos(s.a), Math.sin(s.a), (r() - .5) * .25), base = pc.clone().add(new V3(d.x * pr * .8, d.y * pr * .5, 0));
      B.add(blade(base, d, Math.min(s.len * .85, pr * 1.3), pr * .3, pr * .1, new V3(0, 0, 1), new V3(0, s.len * .35, 0)), bi('upArm' + S)); }
    // кисть: ладонь + когти (2 фаланги, кость на каждую) + большой палец
    const L = Yy.wrist - Yy.hand, hp = J['hand' + S];
    { const R = []; for (let j = 0; j <= 5; j++) { const t = j / 5, y = hp.y - L * .32 * t; R.push(vring(hp.x + sg * L * .03 * t, y, hp.z, wr.hw * (1.05 - .1 * t), wr.hw * (1.35 + .35 * t))); } B.add(tube(R, 14, 2.6), bi('hand' + S)); }
    const nf = 4, inward = new V3(-sg, 0, 0);
    for (let f = 0; f < nf; f++) {
      const zf = hp.z + (f - (nf - 1) / 2) * wr.hw * .95, b0 = new V3(hp.x + sg * L * .03, hp.y - L * .3, zf);
      J['f' + f + 'a' + S] = b0.clone();
      const lf = L * (f === 0 || f === nf - 1 ? .26 : .3), d0 = new V3(sg * .12, -1, (f - (nf - 1) / 2) * .12).normalize();
      const s1 = claw(b0, d0, new V3(0, 0, 1), lf, wr.hw * .38, 0, 8, 4);
      B.add(s1.g, bi('f' + f + 'a' + S), 2);
      J['f' + f + 'b' + S] = s1.tip.clone();
      const ax = new V3().crossVectors(d0, inward).normalize();
      const s2 = claw(s1.tip, d0, ax, L * .62, wr.hw * .34, 1.05, 8, 8);
      B.add(s2.g, bi('f' + f + 'b' + S), 2);
      if (f === 1) handTips[S] = { bone: 'f1b' + S, rest: s2.tip.clone() };
    }
    { const b0 = new V3(hp.x - sg * wr.hw * .4, hp.y - L * .12, hp.z + wr.hw * 1.1); J['thumb' + S] = b0.clone();
      const s = claw(b0, new V3(-sg * .3, -.7, .6), new V3(1, 0, 0), L * .42, wr.hw * .28, .8, 8, 7); B.add(s.g, bi('thumb' + S), 2); }
    // нога: бедро, наколенник, голень, ботинок с острым носком
    const hj = new V3(sg * legX0, Yy.hip - .05, czH), kneeY = (hj.y + ankY) / 2 + .03, an = new V3(sg * legX1, ankY, czH + .01);
    J['thigh' + S] = hj; J['shin' + S] = new V3(sg * (legX0 + legX1) / 2, kneeY, czH + .015); J['foot' + S] = an;
    const lx = y => sg * (legX0 + (legX1 - legX0) * (hj.y - y) / (hj.y - ankY)), kH = D.leg.kneeHW, aH = D.leg.ankHW;
    const legA = y => { const t = (hj.y - y) / (hj.y - ankY); return t < .5 ? kH * (1.2 - .3 * t * 2) : kH * .95 - (kH * .95 - aH) * (t - .5) * 2; };
    const legPlate = (y0, y1, bone, fl, sx = 1) => { const n = 8, R = []; for (let j = 0; j <= n; j++) { const t = j / n, y = y0 + (y1 - y0) * t, a = legA(y) * (1 + fl * t * t - .02 * (1 - t)) * sx; R.push(vring(lx(y), y, czH + .01, a, a * 1.02)); } B.add(tube(R, 16, 2.3), bi(bone), 0); };
    for (let q = 0; q < 3; q++) { const a = hj.y + .03, b = kneeY + .03; legPlate(a - (a - b) * q / 3, a - (a - b) * (q + 1) / 3 - .015, 'thigh' + S, .1); }
    legPlate(kneeY + .06, kneeY - .05, 'shin' + S, .12, 1.2);
    B.add(blade(new V3(lx(kneeY), kneeY + .01, czH + kH * 1.1), new V3(sg * .35, .5, 1), kH * 1.1, kH * .5, kH * .12, new V3(0, 1, 0)), bi('shin' + S));
    for (let q = 0; q < 2; q++) { const a = kneeY - .04, b = ankY + .02; legPlate(a - (a - b) * q / 2, a - (a - b) * (q + 1) / 2 - .015, 'shin' + S, .14); }
    { // ботинок: вытянутая труба вдоль +z, острый носок, плоская подошва
      const R = [], n = 10, z0 = an.z - aH * 1.3, z1 = an.z + foot * .95;
      for (let j = 0; j <= n; j++) { const t = j / n, z = z0 + (z1 - z0) * t, hgt = (ankY + .04) * (1 - .75 * Math.pow(t, 1.3)), w = aH * (1.25 + .3 * Math.sin(t * Math.PI)) * (1 - .9 * Math.pow(t, 3));
        R.push({ c: new V3(an.x + sg * .006 * t, hgt / 2, z), u: XU, v: new V3(0, 1, 0), t: ZV, a: Math.max(w, .004), b: Math.max(hgt / 2, .004) }); }
      B.add(tube(R, 14, 3.2, true, true), bi('foot' + S));
    }
    sideOut[S] = { hj, kneeY, an };
  }
  // глаза — точки свечения в прорези забрала
  const se = at(eyes.yM), eyePts = [-1, 1].map(s => new V3(s * se.a * .3, eyes.yM - .005, se.cz + se.b * .86));
  // кости
  const bones = makeBones(J);
  const geo = B.geometry();
  return { geo, bones, J, handTips, eyePts, at, legs: sideOut, skirtTop: Yy.hip + .02, hipR: at(Yy.hip), czH, ankY };
}
