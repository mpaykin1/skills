#!/usr/bin/env node
// Целостность моделей и проваливание: каждая модель замкнута (без дыр, вывернутых граней и висящих кусков),
// и ни одно существо, кусок или часть не уходит сквозь стену, потолок или пол.
//   node models.mjs игра.html --out папка [--seconds 25] [--start "#кнопка"] [--adapter тела.adapter.mjs] [--tol 0.1] [--world-tris 20000] [--world-size 8]
// Модели берутся прямо из видеокарты (любая игра на WebGL или Three.js). Проваливание: адаптер (любой движок) или Three.js сам.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { playwright, serve, startGame, play, need } from './lib.mjs';
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i < 0 ? d : A[i + 1]; };
if (!A[0]) { console.error('node models.mjs <игра.html> [--out папка] [--seconds 25] [--start "#кнопка"] [--adapter файл.mjs] [--tol 0.1]'); process.exit(2); }
const out = opt('--out', 'models-report'), secs = +opt('--seconds', 25), tol = +opt('--tol', .1), worldTris = +opt('--world-tris', 20000), worldSize = +opt('--world-size', 8);
const ad = opt('--adapter') ? (await import(pathToFileURL(path.resolve(opt('--adapter'))).href)).default : {};
fs.mkdirSync(out, { recursive: true });

// ---------- датчик в странице: запоминает геометрию каждого вызова отрисовки ----------
const HOOK = () => {
  const B = new WeakMap(), V = new WeakMap(), D = new Map(); let nid = 1; const id = o => o ? (o.__mid || (o.__mid = nid++)) : 0;
  window.__MODELS = { D, B, get: () => [...D.values()] };
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!C) continue; const P = C.prototype;
    const st = gl => gl.__ms || (gl.__ms = { arr: null, prog: null, vao: null, def: { el: null, at: {} } });
    const vs = gl => { const s = st(gl); return s.vao ? (V.get(s.vao) || (V.set(s.vao, { el: null, at: {} }), V.get(s.vao))) : s.def; };
    const w = (n, f) => { const o = P[n]; if (o) P[n] = function (...a) { f.call(this, a); return o.apply(this, a); }; };
    w('bindBuffer', function ([t, b]) { if (t === 0x8892) st(this).arr = b; else if (t === 0x8893) vs(this).el = b; });
    w('bindVertexArray', function ([v]) { st(this).vao = v; });
    w('bindVertexArrayOES', function ([v]) { st(this).vao = v; });
    w('useProgram', function ([p]) { st(this).prog = p; });
    w('bufferData', function ([t, d]) { const b = t === 0x8892 ? st(this).arr : t === 0x8893 ? vs(this).el : null; if (!b || !d || typeof d === 'number') return; const bytes = d.byteLength || 0; if (bytes > 8e6) return;
      B.set(b, { u8: new Uint8Array(d.buffer ? d.buffer.slice(d.byteOffset, d.byteOffset + bytes) : d.slice(0)) }); });
    w('bufferSubData', function ([t, off, d]) { const b = t === 0x8892 ? st(this).arr : t === 0x8893 ? vs(this).el : null, e = b && B.get(b); if (!e || !d || !d.buffer) return; const s = new Uint8Array(d.buffer, d.byteOffset, d.byteLength); if (off + s.length <= e.u8.length) e.u8.set(s, off); });
    w('vertexAttribPointer', function ([loc, size, type, norm, stride, off]) { vs(this).at[loc] = { b: st(this).arr, size, type, stride, off }; });
    const posLoc = (gl, p) => { if (!p) return 0; if (p.__pos != null) return p.__pos; let best = -1; const n = gl.getProgramParameter(p, 0x8B89) || 0;
      for (let i = 0; i < n; i++) { const a = gl.getActiveAttrib(p, i); if (!a) continue; const l = gl.getAttribLocation(p, a.name); if (/(^|_)(a?p(os(ition)?)?|vertex(position)?)$/i.test(a.name.replace(/^a_?|^in_?/i, '')) || /position/i.test(a.name)) { best = l; break; } }
      return (p.__pos = best < 0 ? 0 : best); };
    const rec = (gl, mode, count, type, off, inst) => { if (mode !== 4 || count < 36) return; const s = st(gl), v = vs(gl), at = v.at[posLoc(gl, s.prog)]; if (!at || !at.b || at.type !== 0x1406 || at.size < 3) return;
      const k = id(at.b) + ':' + (type ? id(v.el) : 0) + ':' + off + ':' + count + ':' + at.off + ':' + at.stride; const e = D.get(k); if (e) { e.n++; e.inst = e.inst || inst; return; }
      D.set(k, { k, pb: at.b, eb: type ? v.el : null, type, count, off, stride: at.stride || at.size * 4, aoff: at.off, inst, n: 1, prog: id(s.prog) }); };
    w('drawElements', function ([m, c, t, o]) { rec(this, m, c, t, o, false); });
    w('drawElementsInstanced', function ([m, c, t, o]) { rec(this, m, c, t, o, true); });
    w('drawArrays', function ([m, f, c]) { rec(this, m, c, 0, f, false); });
    w('drawArraysInstanced', function ([m, f, c]) { rec(this, m, c, 0, f, true); });
  }
};
// выгрузка: позиции и треугольники каждой модели (до 300 моделей)
const DUMP = () => { const M = window.__MODELS, R = []; for (const e of M.get().slice(0, 300)) { const pb = M.B.get(e.pb); if (!pb) continue; const f = new DataView(pb.u8.buffer);
  let idx; if (e.eb) { const eb = M.B.get(e.eb); if (!eb) continue; const sz = e.type === 0x1405 ? 4 : e.type === 0x1403 ? 2 : 1; idx = []; for (let i = 0; i < e.count; i++) { const o = e.off + i * sz; if (o + sz > eb.u8.length) break; idx.push(sz === 4 ? new DataView(eb.u8.buffer).getUint32(o, true) : sz === 2 ? new DataView(eb.u8.buffer).getUint16(o, true) : eb.u8[o]); } }
  else { idx = []; for (let i = 0; i < e.count; i++) idx.push(e.off + i); }
  let mx = 0; for (const i of idx) mx = Math.max(mx, i); const nv = mx + 1, pos = new Array(nv * 3); let ok = true;
  for (let i = 0; i < nv; i++) { const o = e.aoff + i * e.stride; if (o + 12 > pb.u8.length) { ok = false; break; } pos[i * 3] = f.getFloat32(o, true); pos[i * 3 + 1] = f.getFloat32(o + 4, true); pos[i * 3 + 2] = f.getFloat32(o + 8, true); }
  if (ok) R.push({ k: e.k, inst: e.inst, n: e.n, pos, idx }); } return R; };

// ---------- счёт: сварить вершины, посчитать рёбра ----------
function analyse(pos, idx) {
  let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < pos.length; i += 3) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], pos[i + a]); hi[a] = Math.max(hi[a], pos[i + a]); }
  const diag = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) || 1, eps = Math.max(diag * 2e-4, 1e-6), W = new Map(), wid = new Int32Array(pos.length / 3);
  for (let i = 0; i < wid.length; i++) { const k = Math.round(pos[i * 3] / eps) + ',' + Math.round(pos[i * 3 + 1] / eps) + ',' + Math.round(pos[i * 3 + 2] / eps); let w = W.get(k); if (w == null) { w = W.size; W.set(k, w); } wid[i] = w; }
  const E = new Map(), T = []; let degen = 0;
  for (let t = 0; t + 2 < idx.length; t += 3) { const a = wid[idx[t]], b = wid[idx[t + 1]], c = wid[idx[t + 2]]; if (a === b || b === c || a === c) { degen++; continue; }
    const pa = idx[t] * 3, pb = idx[t + 1] * 3, pc = idx[t + 2] * 3, ux = pos[pb] - pos[pa], uy = pos[pb + 1] - pos[pa + 1], uz = pos[pb + 2] - pos[pa + 2], vx = pos[pc] - pos[pa], vy = pos[pc + 1] - pos[pa + 1], vz = pos[pc + 2] - pos[pa + 2];
    if (Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) < eps * eps * .01) { degen++; continue; }
    T.push([a, b, c]); for (const [p, q] of [[a, b], [b, c], [c, a]]) { const k = p < q ? p + '_' + q : q + '_' + p; const e = E.get(k) || { n: 0, d: 0 }; e.n++; e.d += p < q ? 1 : -1; E.set(k, e); } }
  let open = 0, nonman = 0, flip = 0; for (const e of E.values()) { if (e.n === 1) open++; else if (e.n > 2) nonman++; else if (e.d !== 0) flip++; }
  // куски: вершины, связанные треугольниками
  const par = new Int32Array(W.size).map((_, i) => i), f = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; };
  for (const [a, b, c] of T) { par[f(a)] = f(b); par[f(b)] = f(c); }
  const comp = new Map(); for (const [a] of T) { const r = f(a); comp.set(r, (comp.get(r) || 0) + 1); }
  // зазор между кусками: самая далёкая от остальных часть
  let gap = 0; if (comp.size > 1 && comp.size < 60) { const wp = new Array(W.size); for (let i = 0; i < wid.length; i++) wp[wid[i]] = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
    const groups = new Map(); for (let v = 0; v < W.size; v++) { if (!wp[v]) continue; const r = f(v); if (!comp.has(r)) continue; (groups.get(r) || groups.set(r, []).get(r)).push(wp[v]); }
    const G = [...groups.values()].map(g => g.length > 400 ? g.filter((_, i) => i % Math.ceil(g.length / 400) === 0) : g);
    for (let i = 0; i < G.length; i++) { let best = 1e9; for (let j = 0; j < G.length && best > 0; j++) { if (i === j) continue; for (const p of G[i]) for (const q of G[j]) { const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (d < best) best = d; } } gap = Math.max(gap, best); } }
  return { tris: T.length, verts: W.size, open, nonman, flip, degen, parts: comp.size, gap: +(gap / diag).toFixed(3), diag: +diag.toFixed(3), watertight: open === 0 && nonman === 0 };
}

// ---------- Three.js без адаптера: тела, которые двигаются, против неподвижного мира ----------
const THREE_HOOK = () => { const S = new Set(); const t = new EventTarget(); t.addEventListener('observe', e => { const o = e.detail; if (o && o.isScene) S.add(o); }); window.__THREE_DEVTOOLS__ = t; window.__SCENES = S; };
const THREE_PROBE = (tol) => { const S = [...(window.__SCENES || [])]; if (!S.length) return null; const R = { actors: 0, under: 0, inside: 0, max: 0, who: [] };
  const all = []; for (const s of S) s.traverse(o => { if (o.isMesh && o.geometry && o.geometry.attributes && o.geometry.attributes.position && o.visible) all.push(o); });
  const prev = window.__PM || new Map(), cur = new Map(); for (const o of all) { o.updateWorldMatrix(true, false); cur.set(o.uuid, o.matrixWorld.elements.join(',')); } window.__PM = cur; if (!prev.size) return { warm: 1 };
  const onCam = o => { let p = o.parent; while (p) { if (p.isCamera) return true; p = p.parent; } return false; };
  const moving = all.filter(o => prev.get(o.uuid) && prev.get(o.uuid) !== cur.get(o.uuid) && !onCam(o)), stat = all.filter(o => prev.get(o.uuid) === cur.get(o.uuid));
  if (!window.__TRI || window.__TRI.n !== stat.length) { const tri = []; for (const o of stat) { const g = o.geometry, p = g.attributes.position, ix = g.index, e = o.matrixWorld.elements, n = ix ? ix.count : p.count;
      if (n > 600000) continue; const W = i => { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; };
      for (let t = 0; t + 2 < n; t += 3) tri.push([W(ix ? ix.getX(t) : t), W(ix ? ix.getX(t + 1) : t + 1), W(ix ? ix.getX(t + 2) : t + 2)]); }
    const cell = 2, H = new Map(); for (const t of tri) { const x0 = Math.floor(Math.min(t[0][0], t[1][0], t[2][0]) / cell), x1 = Math.floor(Math.max(t[0][0], t[1][0], t[2][0]) / cell), z0 = Math.floor(Math.min(t[0][2], t[1][2], t[2][2]) / cell), z1 = Math.floor(Math.max(t[0][2], t[1][2], t[2][2]) / cell);
      if ((x1 - x0 + 1) * (z1 - z0 + 1) > 400) continue; for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const k = x + ',' + z; (H.get(k) || H.set(k, []).get(k)).push(t); } }
    window.__TRI = { n: stat.length, H, cell }; }
  const { H, cell } = window.__TRI;
  const ray = (o, d, maxT) => { let best = null; const seen = new Set(), steps = Math.ceil(maxT / cell) + 1; for (let s = 0; s <= steps; s++) { const px = o[0] + d[0] * s * cell, pz = o[2] + d[2] * s * cell, L = H.get(Math.floor(px / cell) + ',' + Math.floor(pz / cell)); if (!L) continue;
      for (const t of L) { if (seen.has(t)) continue; seen.add(t); const e1 = [t[1][0] - t[0][0], t[1][1] - t[0][1], t[1][2] - t[0][2]], e2 = [t[2][0] - t[0][0], t[2][1] - t[0][1], t[2][2] - t[0][2]], p = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2];
        if (Math.abs(det) < 1e-9) continue; const iv = 1 / det, s0 = [o[0] - t[0][0], o[1] - t[0][1], o[2] - t[0][2]], u = (s0[0] * p[0] + s0[1] * p[1] + s0[2] * p[2]) * iv; if (u < 0 || u > 1) continue; const q = [s0[1] * e1[2] - s0[2] * e1[1], s0[2] * e1[0] - s0[0] * e1[2], s0[0] * e1[1] - s0[1] * e1[0]], v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) * iv; if (v < 0 || u + v > 1) continue;
        const tt = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) * iv; if (tt > 1e-4 && tt < maxT && (!best || tt < best.t)) { const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; best = { t: tt, back: n[0] * d[0] + n[1] * d[1] + n[2] * d[2] > 0 }; } } }
    return best; };
  for (const o of moving) { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const bs = g.boundingSphere, e = o.matrixWorld.elements, sc = Math.hypot(e[0], e[1], e[2]), r = bs.radius * sc; if (r < .05 || r > 20) continue;
    const c = [e[0] * bs.center.x + e[4] * bs.center.y + e[8] * bs.center.z + e[12], e[1] * bs.center.x + e[5] * bs.center.y + e[9] * bs.center.z + e[13], e[2] * bs.center.x + e[6] * bs.center.y + e[10] * bs.center.z + e[14]]; R.actors++;
    const dn = ray(c, [0, -1, 0], 60), up = ray(c, [0, 1, 0], 60); if (up && (!dn || dn.back)) { R.under++; R.who.push((o.name || o.type) + ' под полом'); }
    for (const d of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) { const h = ray(c, d, r); if (h && h.back) { const depth = r - h.t; if (depth > tol) { R.inside++; R.max = Math.max(R.max, depth); R.who.push((o.name || o.type) + ' в стене ' + depth.toFixed(2)); break; } } } }
  return R; };

// ---------- прогон ----------
const srv = await serve(A[0]), br = await playwright().chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await br.newContext({ viewport: { width: 640, height: 400 } }), page = await ctx.newPage(), errs = [];
page.on('pageerror', e => errs.push(String(e).slice(0, 200)));
await page.addInitScript(HOOK); await page.addInitScript(THREE_HOOK);
await page.goto(srv.url); await page.waitForTimeout(1500);
if (ad.start) await ad.start(page); else await startGame(page, opt('--start'));
const R = [], put = (level, id, text) => { R.push({ level, id, text }); console.log(level.padEnd(4), text); };
const pen = { samples: 0, max: 0, who: {}, three: null };
const sample = async () => { if (ad.probe) { const r = await ad.probe(page).catch(e => ({ err: String(e) })); if (r && r.max != null) { pen.samples++; if (r.max > pen.max) pen.max = r.max; if (r.max > tol) pen.who[r.who || '?'] = (pen.who[r.who || '?'] || 0) + 1; } }
  else { const r = await page.evaluate(THREE_PROBE, tol).catch(() => null); if (r && !r.warm) { pen.three = pen.three || { actors: 0, under: 0, inside: 0, max: 0, who: {} }; pen.samples++; pen.three.actors = Math.max(pen.three.actors, r.actors); pen.three.under += r.under; pen.three.inside += r.inside; pen.three.max = Math.max(pen.three.max, r.max); for (const w of r.who) pen.three.who[w] = (pen.three.who[w] || 0) + 1; } } };
if (ad.play) await ad.play(page, secs, sample); else { let last = 0; await play(page, secs, { onStep: async () => { if (Date.now() - last > 500) { last = Date.now(); await sample(); } } }); }
await page.screenshot({ path: path.join(out, 'kadr.png') }).catch(() => {});
const meshes = await page.evaluate(DUMP);
// manifold-3d (Apache-2.0), если стоит: вторая, независимая проверка замкнутости
let MF = null; const mf = need('manifold-3d'); if (mf) { try { const m = await (mf.default || mf)(); m.setup && m.setup(); MF = m; } catch { MF = null; } }
const rows = []; for (const m of meshes) { const a = analyse(m.pos, m.idx); a.k = m.k; a.inst = m.inst; a.draws = m.n; a.world = ad.isModel ? !ad.isModel(a) : !m.inst && (a.tris > worldTris || a.diag > worldSize);
  if (MF && !a.world && a.tris < 60000) { try { const vp = new Float32Array(m.pos), tv = new Uint32Array(m.idx); const mesh = new MF.Mesh({ numProp: 3, vertProperties: vp, triVerts: tv }); mesh.merge && mesh.merge(); const man = new MF.Manifold(mesh); a.manifold = man.status ? String(man.status()) : 'ok'; man.delete && man.delete(); } catch (e) { a.manifold = 'не замкнута'; } }
  rows.push(a); }
const models = rows.filter(r => !r.world), bad = models.filter(r => !r.watertight), flipped = models.filter(r => r.watertight && r.flip > 0), apart = models.filter(r => r.parts > 1 && r.gap > .04);
fs.writeFileSync(path.join(out, 'models.json'), JSON.stringify({ rows, pen, errs }, null, 1));
put(models.length ? (bad.length ? 'FAIL' : 'OK') : 'SKIP', 'watertight', `Модели: ${models.length}, с дырами ${bad.length}` + (bad.length ? ' — ' + bad.slice(0, 5).map(r => `${r.k} (${r.tris} тр., дыр ${r.open}, лишних рёбер ${r.nonman}, вывернуто ${r.flip})`).join('; ') : '') + (MF ? ' · manifold-3d тоже проверил' : ' · manifold-3d не установлен, проверено своим счётом рёбер'));
put(flipped.length ? 'WARN' : 'OK', 'flip', `Замкнутые модели с гранями, повёрнутыми внутрь (видно дыры, если включено отсечение задних граней): ${flipped.length}` + (flipped.length ? ' — ' + flipped.slice(0, 4).map(r => `${r.k} (${r.flip} рёбер)`).join('; ') : ''));
put(apart.length ? 'WARN' : 'OK', 'parts', `Модели из кусков с зазором: ${apart.length}` + (apart.length ? ' — ' + apart.slice(0, 4).map(r => `${r.k}: ${r.parts} куска, зазор ${(r.gap * 100).toFixed(0)}% размера`).join('; ') : ''));
put('INFO', 'world', `Мир (большая неподвижная геометрия, может быть открытой): ${rows.length - models.length}`);
if (ad.probe) put(!pen.samples ? 'SKIP' : pen.max > tol ? 'FAIL' : 'OK', 'fall', `Проваливание: замеров ${pen.samples}, глубина за стеной/полом наибольшая ${pen.max.toFixed(2)}` + (Object.keys(pen.who).length ? ' — ' + Object.entries(pen.who).slice(0, 6).map(([k, v]) => k + ' ×' + v).join(', ') : ''));
else if (pen.three) put(pen.three.under || pen.three.inside ? 'FAIL' : 'OK', 'fall', `Проваливание (Three.js): тел ${pen.three.actors}, под полом ${pen.three.under}, в стене ${pen.three.inside}` + (Object.keys(pen.three.who).length ? ' — ' + Object.keys(pen.three.who).slice(0, 5).join(', ') : ''));
else put('SKIP', 'fall', 'Проваливание: нет адаптера с probe(), и сцена Three.js не найдена');
if (errs.length) put('FAIL', 'errors', 'Ошибки страницы: ' + errs.slice(0, 3).join(' | '));
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify({ findings: R }, null, 1));
await br.close(); srv.close(); const fail = R.some(r => r.level === 'FAIL'); console.log(fail ? 'ИТОГ: FAIL' : 'ИТОГ: PASS'); process.exit(fail ? 1 : 0);
