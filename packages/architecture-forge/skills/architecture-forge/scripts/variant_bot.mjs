// Бот вариаций: каждая часть скила по seed даёт другую версию, ни одна пара не одинакова.
// node scripts/variant_bot.mjs [--seeds 16]   (нужен npm i three — для героев и рук)
// Порог: среднее различие пар ≥ 0.35, самая похожая пара ≥ 0.15; для уровней — Jaccard ≥ 0.13 (раздел 5).
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { createRequire } from 'node:module';
import { load } from './load.mjs';
const A = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets'), arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; }, N = +(arg('seeds') || 16);
const G = await load(), F = G.ArchForge, rows = [];
/* различие двух подписей: доля полей, которые разошлись (число — больше чем на 12% размаха поля, строка — не совпала) */
function diff(a, b, span) { let d = 0, n = 0; for (const k in a) { n++; const x = a[k], y = b[k]; if (typeof x === 'number') d += Math.min(1, Math.abs(x - y) / (span[k] || 1) / .12) >= 1 ? 1 : Math.abs(x - y) / (span[k] || 1) / .12; else d += JSON.stringify(x) === JSON.stringify(y) ? 0 : 1; } return d / n; }
function judge(name, sigs, MIN = .15, MEAN = .35) { const span = {}; for (const k in sigs[0]) if (typeof sigs[0][k] === 'number') { const v = sigs.map(s => s[k]); span[k] = Math.max(1e-6, Math.max(...v) - Math.min(...v)); }
  let mn = 1, sum = 0, c = 0, pair = null; for (let i = 0; i < sigs.length; i++) for (let j = i + 1; j < sigs.length; j++) { const d = diff(sigs[i], sigs[j], span); sum += d; c++; if (d < mn) { mn = d; pair = [i + 1, j + 1]; } }
  const ok = mn >= MIN && sum / c >= MEAN; rows.push({ name, n: sigs.length, min: +mn.toFixed(2), mean: +(sum / c).toFixed(2), pair, ok }); }
const R = (s, ...f) => Object.fromEntries(f.map(k => [k, s[k]]));
/* 1. уровни: каждый тип — разные планы (Jaccard по занятым клеткам) + сочетание особенностей */
for (const t of Object.keys(F.TYPES)) { const Ls = Array.from({ length: Math.min(N, 10) }, (_, k) => F.level(t, k + 1)); let jm = 1; for (let i = 0; i < Ls.length; i++) for (let j = i + 1; j < Ls.length; j++) jm = Math.min(jm, F.jaccard(F.occupancy(Ls[i]), F.occupancy(Ls[j])));
  rows.push({ name: 'уровень ' + t, n: Ls.length, min: +jm.toFixed(2), mean: null, ok: jm >= .13 });
  judge('особенности ' + t, Ls.map(L => ({ court: !!L.court, breathe: !!L.breathe, giants: L.giants.map(g => g.pose).join(), slabs: L.nodes().length, parts: L.parts.length, route: L.route.length, kinds: [...new Set(L.parts.map(p => p.part))].length })), .1, .3); }
/* 2. три возраста одного уровня: новое, 30 лет и руина 150 лет различаются у каждого seed (доля частей, которых нет в другом возрасте) */
for (const t of ['castle', 'cathedral', 'city']) { let mn = 1e9; for (let s = 1; s <= Math.min(N, 6); s++) { const V = [0, 30, 150].map(y => { const L = y ? F.evolve(F.level(t, s), y) : F.level(t, s); return new Set(L.parts.map(p => p.shape + ':' + p.part + ':' + [...(p.p || []), ...(p.s || [])].map(v => v.toFixed(1)).join())); });
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { let d = 0; for (const k of V[i]) if (!V[j].has(k)) d++; for (const k of V[j]) if (!V[i].has(k)) d++; mn = Math.min(mn, d); } } rows.push({ name: 'возрасты ' + t + ' (частей иначе)', n: 18, min: mn, mean: null, ok: mn >= 6 }); }
/* 3. герои и руки — с three */
const req = createRequire(path.join(process.cwd(), 'x.js')); let THREE = null; try { THREE = await import(pathToFileURL(req.resolve('three')).href); } catch { }
if (THREE) { const ctx = { console, Math, THREE, atob, Uint8Array, Float32Array, Int16Array, Int8Array, Uint16Array, Uint32Array, ArrayBuffer, DataView, Map, Set, JSON, Object, Array, Number, String }; ctx.globalThis = ctx; ctx.window = ctx; vm.createContext(ctx);
  for (const f of ['traveler-data.js', 'monk-data.js', 'arch-hero.js', 'arch-giant.js']) vm.runInContext(fs.readFileSync(path.join(A, f), 'utf8').replace(/if \(typeof module[^\n]*/g, '') + `\n;globalThis.__${f.replace(/\W/g, '_')}=1;`, ctx);
  const H = vm.runInContext('ArchHero({ THREE })', ctx), AG = vm.runInContext('ArchGiant({ THREE })', ctx), S = Array.from({ length: N }, (_, k) => k + 1);
  judge('путник с фонарём', S.map(s => R(H.make(s).variant, 'cloak', 'hem', 'hood', 'hoodK', 'wide', 'lamp', 'color', 'mood', 'power')));
  judge('фигура в балахоне', S.map(s => R(H.makeMonk(s).variant, 'dye', 'ghost', 'tall', 'wide', 'rag', 'eyes')));
  for (const pose of ['reach', 'gate', 'sleep', 'ruin']) judge('рука ' + pose, S.map(s => R(AG.make(s, { pose }).variant, 'fingers', 'joints', 'claw', 'look', 'thick', 'long', 'spread'))); }
else rows.push({ name: 'герои и руки', ok: null, note: 'нет three — npm i three' });
const bad = rows.filter(r => r.ok === false); for (const r of rows) console.log((r.ok ? 'ДА ' : r.ok === false ? 'НЕТ' : ' — ') + ' ' + r.name.padEnd(24) + ' n ' + r.n + ' мин ' + r.min + (r.mean != null ? ' сред ' + r.mean : '') + (r.ok === false && r.pair ? ' похожи seed ' + r.pair : ''));
console.log(bad.length ? 'ПОХОЖИХ ' + bad.length : 'все части разные'); const out = arg('out'); if (out) fs.writeFileSync(out, JSON.stringify(rows, null, 1)); process.exit(bad.length ? 1 : 0);
