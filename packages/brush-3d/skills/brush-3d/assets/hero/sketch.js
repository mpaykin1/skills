// sketch.js — чтение листа эскизов персонажа (виды спереди / сбоку / три четверти) прямо в браузере.
// Вход — серый снимок листа (Uint8Array, 0..255) в рабочем размере (высота 360..520 пикселей).
// Выход — виды, силуэты, строки силуэта и ориентиры тела. Чистые функции: работают и в браузере, и в node (бот).

// ── маски ───────────────────────────────────────────────────────────────
function dilate(m, w, h, r, out) {           // квадратное расширение (раздельно по x и y)
  const t = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) { const o = y * w; let run = -1e9;
    for (let x = 0; x < w; x++) { if (m[o + x]) run = x; t[o + x] = x - run <= r ? 1 : 0; }
    run = 1e9; for (let x = w - 1; x >= 0; x--) { if (m[o + x]) run = x; if (run - x <= r) t[o + x] = 1; } }
  out = out || new Uint8Array(w * h);
  for (let x = 0; x < w; x++) { let run = -1e9;
    for (let y = 0; y < h; y++) { if (t[y * w + x]) run = y; out[y * w + x] = y - run <= r ? 1 : 0; }
    run = 1e9; for (let y = h - 1; y >= 0; y--) { if (t[y * w + x]) run = y; if (run - y <= r) out[y * w + x] = 1; } }
  return out;
}
function erode(m, w, h, r) { const inv = new Uint8Array(w * h); for (let i = 0; i < m.length; i++) inv[i] = m[i] ? 0 : 1; const d = dilate(inv, w, h, r); for (let i = 0; i < d.length; i++) d[i] = d[i] ? 0 : 1; return d; }
function components(m, w, h) {               // метки связных областей (4-соседство)
  const lab = new Int32Array(w * h), q = new Int32Array(w * h), areas = [0];
  let n = 0;
  for (let s = 0; s < m.length; s++) {
    if (!m[s] || lab[s]) continue;
    n++; let qh = 0, qt = 0; q[qt++] = s; lab[s] = n; let a = 0;
    while (qh < qt) { const i = q[qh++]; a++; const x = i % w, y = (i - x) / w;
      if (x > 0 && m[i - 1] && !lab[i - 1]) { lab[i - 1] = n; q[qt++] = i - 1; }
      if (x < w - 1 && m[i + 1] && !lab[i + 1]) { lab[i + 1] = n; q[qt++] = i + 1; }
      if (y > 0 && m[i - w] && !lab[i - w]) { lab[i - w] = n; q[qt++] = i - w; }
      if (y < h - 1 && m[i + w] && !lab[i + w]) { lab[i + w] = n; q[qt++] = i + w; } }
    areas.push(a);
  }
  return { lab, areas, n };
}

// силуэт одного вида: линии расширяем (закрыть разрывы), снаружи заливаем от краёв, остаток сжимаем обратно
function silhouette(ink, w, h, r) {
  const d = dilate(ink, w, h, r), out = new Uint8Array(w * h), q = new Int32Array(w * h); let qt = 0, qh = 0;
  const push = i => { if (!d[i] && !out[i]) { out[i] = 1; q[qt++] = i; } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  while (qh < qt) { const i = q[qh++], x = i % w; if (x > 0) push(i - 1); if (x < w - 1) push(i + 1); if (i >= w) push(i - w); if (i < w * (h - 1)) push(i + w); }
  const inside = new Uint8Array(w * h); for (let i = 0; i < inside.length; i++) inside[i] = out[i] ? 0 : 1;
  const s = erode(inside, w, h, r);
  const { lab, areas } = components(s, w, h); const big = Math.max(...areas.slice(1), 1);
  for (let i = 0; i < s.length; i++) if (s[i] && areas[lab[i]] < big * 0.02) s[i] = 0;   // крошки и подписи прочь
  return s;
}
function rowsOf(m, w, h) {                   // для каждой строки — отрезки силуэта [x0, x1]
  const rows = [];
  for (let y = 0; y < h; y++) { const o = y * w, iv = []; let s = -1;
    for (let x = 0; x <= w; x++) { const v = x < w && m[o + x]; if (v && s < 0) s = x; else if (!v && s >= 0) { iv.push([s, x - 1]); s = -1; } }
    rows.push(iv); }
  return rows;
}

// ── лист → виды ─────────────────────────────────────────────────────────
export function readSheet(gray, W, H) {
  const hist = new Uint32Array(256); for (let i = 0; i < gray.length; i++) hist[gray[i]]++;
  let acc = 0, paper = 255; for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc > gray.length * 0.35) { paper = v; break; } }
  const T = Math.max(40, paper * 0.62);
  const ink = new Uint8Array(W * H); for (let i = 0; i < ink.length; i++) ink[i] = gray[i] < T ? 1 : 0;
  // колонки с чернилами → отдельные виды, разделённые пустыми полосами
  const col = new Uint32Array(W); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) col[x] += ink[y * W + x];
  const gapMin = Math.max(3, Math.round(W * 0.012)), segs = []; let s = -1, gap = 0;
  for (let x = 0; x <= W; x++) { const c = x < W ? col[x] : 0;
    if (c > 0) { if (s < 0) s = x; gap = 0; } else if (s >= 0) { gap++; if (gap >= gapMin || x === W) { segs.push([s, x - gap]); s = -1; gap = 0; } } }
  let views = segs.filter(([a, b]) => b - a > W * 0.03).map(([a, b]) => {
    let y0 = H, y1 = 0; for (let y = 0; y < H; y++) for (let x = a; x <= b; x++) if (ink[y * W + x]) { if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return { x0: a, x1: b, y0, y1 };
  }).filter(v => v.y1 - v.y0 > H * 0.25);
  if (views.length > 3) views = views.sort((p, q) => (q.x1 - q.x0) * (q.y1 - q.y0) - (p.x1 - p.x0) * (p.y1 - p.y0)).slice(0, 3).sort((p, q) => p.x0 - q.x0);
  for (const v of views) {
    const pad = 3; v.cx0 = Math.max(0, v.x0 - pad); v.cy0 = Math.max(0, v.y0 - pad);
    v.w = Math.min(W, v.x1 + pad + 1) - v.cx0; v.h = Math.min(H, v.y1 + pad + 1) - v.cy0;
    v.ink = new Uint8Array(v.w * v.h);
    for (let y = 0; y < v.h; y++) for (let x = 0; x < v.w; x++) v.ink[y * v.w + x] = ink[(y + v.cy0) * W + x + v.cx0];
    v.r = Math.max(1, Math.round(v.h * 0.006));
    v.mask = silhouette(v.ink, v.w, v.h, v.r);
    v.rows = rowsOf(v.mask, v.w, v.h);
    let t = -1, b = -1; for (let y = 0; y < v.h; y++) if (v.rows[y].length) { if (t < 0) t = y; b = y; }
    v.top = t; v.bot = b;
  }
  // вид спереди — самый симметричный (силуэт совпадает с зеркальным), сбоку — самый узкий из остальных
  for (const v of views) {
    let inter = 0, uni = 0, sx = 0, n = 0; for (let i = 0; i < v.mask.length; i++) if (v.mask[i]) { sx += i % v.w; n++; }
    const c = n ? sx / n : v.w / 2;
    for (let y = 0; y < v.h; y++) for (let x = 0; x < v.w; x++) { const a = v.mask[y * v.w + x], xm = Math.round(2 * c - x), b = xm >= 0 && xm < v.w ? v.mask[y * v.w + xm] : 0; if (a && b) inter++; if (a || b) uni++; }
    v.sym = uni ? inter / uni : 0; let ink = 0; for (const q of v.ink) ink += q; v.dens = ink / v.ink.length;
  }
  views = views.filter(v => v.dens < .22 && v.bot - v.top > H * .3);            // шум и пустые места — не вид
  if (views.length > 1) {
    const f = views.reduce((a, b) => b.sym > a.sym ? b : a), rest = views.filter(v => v !== f);
    const s = rest.reduce((a, b) => (b.x1 - b.x0) / (b.bot - b.top) < (a.x1 - a.x0) / (a.bot - a.top) ? b : a);
    views = [f, s, ...rest.filter(v => v !== s)];
  }
  return { W, H, T, views };
}
export { dilate, erode, silhouette, rowsOf, components };

// ── ориентиры тела ──────────────────────────────────────────────────────
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const med = a => { if (!a.length) return NaN; const s = [...a].sort((p, q) => p - q); return s[s.length >> 1]; };
function smooth1(a, r) { const o = a.slice(); for (let i = 0; i < a.length; i++) { let s = 0, n = 0; for (let k = -r; k <= r; k++) { const v = a[i + k]; if (v !== undefined && !isNaN(v)) { s += v; n++; } } o[i] = n ? s / n : a[i]; } return o; }
function rollMin(a, r) { return a.map((_, i) => { let m = Infinity; for (let k = -r; k <= r; k++) { const v = a[i + k]; if (v !== undefined && !isNaN(v) && v < m) m = v; } return m === Infinity ? a[i] : m; }); }
// выступы края (шипы, гребни): край минус его «нижняя огибающая»
function bumps(edge, win, minH) {
  const base = smooth1(rollMin(edge, win), win), res = edge.map((v, i) => isNaN(v) ? 0 : v - base[i]), out = [];
  let i = 0;
  while (i < res.length) {
    if (res[i] > minH * 0.35) { let j = i, top = i; while (j < res.length && res[j] > minH * 0.35) { if (res[j] > res[top]) top = j; j++; }
      if (res[top] >= minH) out.push({ i0: i, i1: j - 1, tip: top, h: res[top], base: base[top] }); i = j; } else i++;
  }
  return out;
}
// отслеживание тела по строкам: объединение отрезков, задевающих окно вокруг прошлого центра
function track(rows, y0, y1, step, c0, hw0, grow = 1.25) {
  const out = []; let c = c0, hw = hw0;
  for (let y = y0; step > 0 ? y <= y1 : y >= y1; y += step) {
    let lo = Infinity, hi = -Infinity;
    for (const [a, b] of rows[y] || []) if (b >= c - hw * grow - 2 && a <= c + hw * grow + 2) { lo = Math.min(lo, a); hi = Math.max(hi, b); }
    if (lo === Infinity) { out[y] = null; continue; }
    out[y] = [lo, hi]; c = c * 0.6 + (lo + hi) / 2 * 0.4; hw = Math.max(2, (hi - lo) / 2);
  }
  return out;
}

export function analyzeFigure(sheet, HM = 2.2) {
  const [F, S] = sheet.views, D = { HM, ok: !!F, warnings: [] };
  if (!F) { D.warnings.push('нет вида'); return D; }
  const n = F.bot - F.top, sF = HM / n, Y = u => Math.round(F.top + u * n), U = y => (y - F.top) / n;
  const yM = y => HM - (y - F.top) * sF;                                   // строка → высота модели (ноги на 0)
  // центр: середина крайних точек на ногах и туловище
  const mids = []; for (let y = Y(.3); y <= Y(.98); y++) { const r = F.rows[y]; if (r.length) mids.push((r[0][0] + r[r.length - 1][1]) / 2); }
  const cx = med(mids);
  // туловище сверху вниз
  const tr = track(F.rows, F.top, F.bot, 1, cx, 3, 1.25);
  const tw = y => tr[y] ? tr[y][1] - tr[y][0] + 1 : NaN;
  const helmW = med(Array.from({ length: Y(.12) - Y(.05) + 1 }, (_, i) => tw(Y(.05) + i)).filter(v => !isNaN(v))) || n * .05;
  let ySh = -1; for (let y = Y(.1); y <= Y(.32); y++) if (tw(y) > helmW * 2.4) { ySh = y; break; }
  if (ySh < 0) { ySh = Y(.18); D.warnings.push('плечи по шаблону'); }
  // руки отделяются от туловища: три отрезка, средний — туловище
  const trunkIv = y => { const r = F.rows[y]; let best = null, bd = 1e9; for (const iv of r) { const d = iv[0] <= cx && iv[1] >= cx ? 0 : Math.min(Math.abs(iv[0] - cx), Math.abs(iv[1] - cx)); if (d < bd) { bd = d; best = iv; } } return best; };
  let yArm = -1; for (let y = ySh + 2; y <= Y(.5); y++) { const r = F.rows[y], t = trunkIv(y); if (t && r.some(iv => iv[1] < t[0] - 1) && r.some(iv => iv[0] > t[1] + 1)) { if (yArm < 0) yArm = y; if (y - yArm > n * .02) break; } else yArm = -1; }
  if (yArm < 0) { yArm = Y(U(ySh) + .1); D.warnings.push('руки не отделены'); }
  // грудь: ширина туловища чуть ниже места, где руки отделились
  const chestHW = med(Array.from({ length: Math.max(1, Math.round(n * .04)) }, (_, i) => { const t = trunkIv(yArm + 2 + i); return t ? (t[1] - t[0]) / 2 : NaN; }).filter(v => !isNaN(v))) || helmW;
  // туловище: держим окно не шире груди ×1.15 до пояса, ниже — юбка
  const tr2 = track(F.rows, yArm, F.bot, 1, cx, chestHW, 1.12);
  let yWaist = yArm, wMin = 1e9; for (let y = yArm; y <= Y(.5); y++) if (tr2[y]) { const w = tr2[y][1] - tr2[y][0]; if (w < wMin) { wMin = w; yWaist = y; } }
  let yHip = yWaist; for (let y = yWaist; y <= Y(.56); y++) if (tr2[y] && tr2[y][1] - tr2[y][0] > wMin * 1.25) { yHip = y; break; }
  if (yHip === yWaist) yHip = Y(U(yWaist) + .05);
  // руки: левый край (самые левые отрезки, левее туловища), снизу — кисть
  const armRows = [], armSide = sgn => {
    const L = []; let last = -1;
    for (let y = yArm; y <= Y(.8); y++) {
      const t = tr2[y] || trunkIv(y); if (!t) continue;
      const ivs = F.rows[y].filter(iv => sgn < 0 ? iv[1] < t[0] - 1 : iv[0] > t[1] + 1);
      if (!ivs.length) { if (last > 0 && y - last > n * .02) break; continue; }
      const lo = Math.min(...ivs.map(i => i[0])), hi = Math.max(...ivs.map(i => i[1]));
      L.push({ y, lo, hi, k: ivs.length }); last = y;
    }
    return L;
  };
  const AL = armSide(-1), AR = armSide(1);
  // шаблон, если руки не нашлись
  const armOK = AL.length > n * .1 && AR.length > n * .1;
  if (!armOK) D.warnings.push('руки по шаблону');
  const yHand = armOK ? Math.round((AL[AL.length - 1].y + AR[AR.length - 1].y) / 2) : Y(.6);
  // ширина руки по строке: левая и правая, зеркально усреднённые относительно центра
  const armAt = y => {
    const l = AL.find(r => r.y === y), r = AR.find(q => q.y === y);
    const o = []; if (l) o.push([cx - l.hi, cx - l.lo, l.k]); if (r) o.push([r.lo - cx, r.hi - cx, r.k]);
    return o.length ? [o.reduce((s, q) => s + q[0], 0) / o.length, o.reduce((s, q) => s + q[1], 0) / o.length, Math.max(...o.map(q => q[2]))] : null;
  };
  // кисть: где появляются пальцы (несколько отрезков подряд)
  let yWrist = Y(U(yHand) - .085);
  if (armOK) for (let y = Y(U(yHand) - .16); y < yHand; y++) { const a = armAt(y); if (a && a[2] >= 2) { let ok = true; for (let k = 1; k < n * .015; k++) { const b = armAt(y + k); if (!b || b[2] < 2) { ok = false; break; } } if (ok) { yWrist = Math.round(y - n * .035); break; } } }
  yWrist = clamp(yWrist, Y(U(yHand) - .13), Y(U(yHand) - .05));
  // профиль руки: середина и полуширина; плечо — от точки отделения вверх по прямой
  const armProf = [];
  for (let y = yArm; y <= yWrist; y++) { const a = armAt(y); if (a) armProf.push({ y, c: (a[0] + a[1]) / 2, hw: (a[1] - a[0]) / 2, out: a[1] }); }
  const armHW = med(armProf.map(p => p.hw)) || n * .03;
  const armC0 = armProf.length ? med(armProf.slice(0, 8).map(p => p.c)) : chestHW + armHW;
  // ноги: ступни снизу, отслеживаем вверх
  const legC = []; { const r = F.rows[Y(.95)] || [], ivs = r.filter(iv => iv[1] - iv[0] > 2); const L = ivs.filter(iv => (iv[0] + iv[1]) / 2 < cx), R = ivs.filter(iv => (iv[0] + iv[1]) / 2 > cx);
    const lc = L.length ? (L[L.length - 1][0] + L[L.length - 1][1]) / 2 : cx - chestHW * .55, rc = R.length ? (R[0][0] + R[0][1]) / 2 : cx + chestHW * .55;
    legC.push((cx - lc + rc - cx) / 2); }
  const legOff = clamp(legC[0], chestHW * .3, chestHW * 1.1);
  const legW = uu => { const y = Y(uu), r = F.rows[y] || []; const want = cx - legOff; let best = null, bd = 1e9; for (const iv of r) { const d = Math.abs((iv[0] + iv[1]) / 2 - want); if (d < bd) { bd = d; best = iv; } } return best && bd < legOff * .7 ? (best[1] - best[0]) / 2 : NaN; };
  const ankHW = med([.89, .9, .91, .92].map(legW).filter(v => !isNaN(v))) || n * .02;
  const kneeHW = clamp(med([.66, .68, .7].map(legW).filter(v => !isNaN(v))) || ankHW * 1.6, ankHW * 1.2, ankHW * 2.2);
  // плечевые пластины (наплечники): всё, что торчит за грудь у плеч
  const pauld = [], pc = { x: chestHW + armHW * .6, y: ySh + (yArm - ySh) * .45 };
  for (let y = Math.max(F.top, ySh - Math.round(n * .08)); y <= yArm + 2; y++) for (const [a, b] of F.rows[y]) for (let x = a; x <= b; x++) {
    const dx = cx - x; if (dx > chestHW * .9) { const m = F.mask, w = F.w; const edge = !m[y * w + x - 1] || !m[y * w + x + 1] || !m[(y - 1) * w + x] || !m[(y + 1) * w + x]; if (edge) pauld.push([dx, y]); } }
  const NB = 48, rad = new Array(NB).fill(NaN);
  for (const [dx, y] of pauld) { const ax = dx - pc.x, ay = y - pc.y, b = Math.floor(((Math.atan2(-ay, ax) / (Math.PI * 2)) + 1) % 1 * NB); const r = Math.hypot(ax, ay); if (isNaN(rad[b]) || r > rad[b]) rad[b] = r; }
  const radC = rad.map((v, i) => isNaN(v) ? med(rad.filter(q => !isNaN(q))) : v);
  const pR = clamp(med(radC), armHW, chestHW);
  const pSp = []; for (let i = 0; i < NB; i++) { const v = radC[i], l = radC[(i + NB - 1) % NB], r = radC[(i + 1) % NB], l2 = radC[(i + NB - 2) % NB], r2 = radC[(i + 2) % NB];
    if (v > pR * 1.28 && v >= l && v >= r && v > l2 && v > r2) pSp.push({ a: (i + .5) / NB * Math.PI * 2, len: v - pR * .8 }); }
  // бока: выступы края руки (шипы предплечий) и ног (наколенники)
  const armEdge = armProf.map(p => p.out), armB = bumps(armEdge, Math.round(n * .02), n * .012).map(b => ({ y: armProf[b.tip].y, y0: armProf[b.i0].y, y1: armProf[b.i1].y, h: b.h }));
  // вид сбоку
  let side = null;
  if (S && S.bot - S.top > n * .5) {
    const m = S.bot - S.top, sS = HM / m, YS = u => Math.round(S.top + u * m);
    const smid = []; for (let y = YS(.25); y <= YS(.5); y++) { const r = S.rows[y]; if (r.length) smid.push((r[0][0] + r[r.length - 1][1]) / 2); }
    const zc = med(smid);
    const ankle = S.rows[YS(.86)] || [], foot = S.rows[YS(.985)] || [];
    const aC = ankle.length ? (ankle[0][0] + ankle[ankle.length - 1][1]) / 2 : zc;
    const fL = foot.length ? foot[0][0] : aC, fR = foot.length ? foot[foot.length - 1][1] : aC;
    const dir = (aC - fL) > (fR - aC) ? -1 : 1;                 // куда смотрит: носок ботинка — вперёд
    const st = track(S.rows, S.top, S.bot, 1, zc, 3, 1.35);
    side = { sS, zc, dir, YS, m, st, fL, fR, aC, top: S.top, bot: S.bot, view: S };
    // профиль: по высоте модели → [перед, зад] в единицах модели (+z — вперёд)
    side.at = hM => { const y = Math.round(S.top + (HM - hM) / sS); const t = st[y]; if (!t) return null; const z0 = (t[0] - zc) * sS * dir, z1 = (t[1] - zc) * sS * dir; return [Math.min(z0, z1), Math.max(z0, z1)]; };
    side.back = bumps(Array.from({ length: m + 1 }, (_, i) => { const t = st[S.top + i]; return t ? (dir < 0 ? t[1] - zc : zc - t[0]) : NaN; }), Math.round(m * .02), m * .012)
      .map(b => ({ yM: HM - b.tip * sS, h: b.h * sS, y0: HM - b.i1 * sS, y1: HM - b.i0 * sS }));
    side.footLen = Math.abs((dir < 0 ? fL : fR) - aC) * sS;
  } else D.warnings.push('нет вида сбоку — глубина по ширине');
  Object.assign(D, {
    sF, cx, top: F.top, bot: F.bot, view: F, side,
    y: { shoulder: yM(ySh), arm: yM(yArm), waist: yM(yWaist), hip: yM(yHip), hand: yM(yHand), wrist: yM(yWrist), neck: yM(ySh) + .02 * HM },
    trunk: [], chestHW: chestHW * sF, helmW: helmW * sF, armHW: armHW * sF, armC0: armC0 * sF,
    arm: armProf.map(p => ({ yM: yM(p.y), c: p.c * sF, hw: p.hw * sF })), armSpikes: armB.map(b => ({ yM: yM(b.y), y0: yM(b.y1), y1: yM(b.y0), h: b.h * sF })),
    leg: { off: legOff * sF, ankHW: ankHW * sF, kneeHW: kneeHW * sF },
    pauld: { x: pc.x * sF, yM: yM(pc.y), r: pR * sF, spikes: pSp.map(s => ({ a: s.a, len: s.len * sF })) },
    fingers: armOK ? clamp(Math.max(...AL.filter(r => r.y > yWrist).map(r => r.k), 3), 3, 5) : 4
  });
  // туловище: строки от макушки до бёдер; у плеч ширину держим по груди (наплечники отдельно)
  for (let y = F.top; y <= yHip; y++) {
    let iv = y < yArm ? tr[y] : tr2[y]; if (!iv) continue;
    let a = (iv[1] - iv[0] + 1) / 2, c = (iv[0] + iv[1]) / 2 - cx;
    if (y >= ySh - n * .01 && y < yArm + n * .03) { const cap = chestHW * (1 + .15 * (yArm - y) / (yArm - ySh + 1)); if (a > cap) { a = cap; c = 0; } }
    D.trunk.push({ yM: yM(y), cx: c * sF, a: a * sF });
  }
  // плиты брони: строки, где чернил поперёк туловища больше всего
  const ink = []; for (let y = F.top; y <= yHip; y++) { const iv = (y < yArm ? tr[y] : tr2[y]); let c = 0, w = 1; if (iv) { w = iv[1] - iv[0] + 1; for (let x = iv[0]; x <= iv[1]; x++) c += F.ink[y * F.w + x]; } ink.push(c / w); }
  const inkS = smooth1(ink, 2), gapMin = Math.round(n * .028), edges = [];
  for (let i = 2; i < inkS.length - 2; i++) if (inkS[i] > .18 && inkS[i] >= inkS[i - 1] && inkS[i] >= inkS[i + 1] && inkS[i] > inkS[i - 2] && inkS[i] > inkS[i + 2]) { if (edges.length && i - edges[edges.length - 1] < gapMin) { if (inkS[i] > inkS[edges[edges.length - 1]]) edges[edges.length - 1] = i; } else edges.push(i); }
  D.plates = edges.map(i => yM(F.top + i)).filter(h => h < D.y.shoulder - .02 * HM && h > D.y.hip + .01 * HM);
  // глубина туловища по виду сбоку (или по ширине)
  for (const r of D.trunk) {
    const sd = side && side.at(r.yM);
    if (sd) { r.cz = (sd[0] + sd[1]) / 2; r.b = (sd[1] - sd[0]) / 2; } else { r.cz = 0; r.b = r.a * .7; }
    r.b = clamp(r.b, r.a * .45, r.a * 1.6 + .02);
  }
  // проекция эскиза на модель: где каждый вид лежит на листе (доли листа)
  D.map = { front: { x0: F.cx0, y0: F.cy0, cx, bot: F.bot, s: sF } };
  if (side) D.map.side = { x0: S.cx0, y0: S.cy0, zc: side.zc, dir: side.dir, bot: S.bot, s: side.sS };
  return D;
}

// глаза: самое густое пятно чернил в шлеме (прорезь забрала)
export function findEyes(sheet, D) {
  const F = D.view, n = F.bot - F.top, Y = u => Math.round(F.top + u * n);
  let best = -1, by = -1;
  const y1 = Math.round(F.top + (D.HM - D.y.shoulder) / D.sF);
  for (let y = Y(.05); y <= y1; y++) { const r = F.rows[y]; let iv = null; for (const q of r) if (q[0] <= D.cx && q[1] >= D.cx) iv = q; if (!iv) continue;
    const w = iv[1] - iv[0], a = Math.round(iv[0] + w * .2), b = Math.round(iv[1] - w * .2); let c = 0;
    for (let yy = y - 1; yy <= y + 1; yy++) for (let x = a; x <= b; x++) c += F.ink[yy * F.w + x] || 0;
    if (c > best) { best = c; by = y; } }
  return { yM: D.HM - (by - F.top) * D.sF, ok: best >= 6 };
}
