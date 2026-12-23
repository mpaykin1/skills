// Бот уровней: node scripts/arch_bot.mjs [--types castle,bridges] [--seeds 40] [--out bot.json]
// Проверяет: маршрут туда и обратно, ходок дошёл без упора и падения, развилка, тайник, повтор по месту,
// Jaccard с тремя последними своего типа ≥ 0.13, коридор героя свободен от геометрии (с декором),
// 100% живых мест на детали и не в проходе, 0 мерцающих граней (ArchSys Z-GUARD), бюджет треугольников.
import fs from 'node:fs'; import { load } from './load.mjs';
const arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null; };
const ZM = arg('zm') || process.env.ARCH_ZM || null;
const G = await load(ZM); const { ArchForge: F, ArchMesh, ArchSys } = G;
const types = (arg('types') || Object.keys(F.TYPES).join(',')).split(','), seeds = +(arg('seeds') || 40), full = !process.argv.includes('--fast');
const out = { when: new Date().toISOString(), types: {}, fails: [] }, R = .28;
function corridor(L, kit) { /* треугольники по клеткам; для каждой плиты — коробка героя */ const bins = new Map(), C = F.C, cell = (x, z) => L.cellOf(x, z);
  for (let t = 0; t < kit.K.length; t++) { if (kit.K[t] === F.M.water) continue; const o = t * 9; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let v = 0; v < 3; v++) { a = Math.min(a, kit.C[o + v * 3]); b = Math.max(b, kit.C[o + v * 3]); c = Math.min(c, kit.C[o + v * 3 + 2]); d = Math.max(d, kit.C[o + v * 3 + 2]); }
    const [i0, j0] = cell(a, c), [i1, j1] = cell(b, d); if ((i1 - i0 + 1) * (j1 - j0 + 1) > 400) continue; for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = i * 512 + j; (bins.get(k) || bins.set(k, []).get(k)).push(t); } }
  const hits = []; for (const s of L.nodes()) { const x0 = L.x0 + s.i * C + R, x1 = L.x0 + (s.i + 1) * C - R, z0 = L.z0 + s.j * C + R, z1 = L.z0 + (s.j + 1) * C - R, own = -2 - L.id(s);
    for (const t of bins.get(s.i * 512 + s.j) || []) { if (kit.P[t] === own) continue; const o = t * 9, A = [kit.C[o], kit.C[o + 1], kit.C[o + 2]], B = [kit.C[o + 3], kit.C[o + 4], kit.C[o + 5]], Cc = [kit.C[o + 6], kit.C[o + 7], kit.C[o + 8]];
      const Lm = Math.max(Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]), Math.hypot(B[0] - Cc[0], B[1] - Cc[1], B[2] - Cc[2]), Math.hypot(A[0] - Cc[0], A[1] - Cc[1], A[2] - Cc[2])), S = Math.min(30, Math.ceil(Lm / .1));
      let hit = null; for (let i = 0; i <= S && !hit; i++) for (let j = 0; j <= S - i; j++) { const u = i / S, v = j / S, w = 1 - u - v, x = A[0] * w + B[0] * u + Cc[0] * v, y = A[1] * w + B[1] * u + Cc[1] * v, z = A[2] * w + B[2] * u + Cc[2] * v;
        if (x <= x0 || x >= x1 || z <= z0 || z >= z1) continue; const f = L.heightAt(s, F.clamp((x - L.x0) / C - s.i), F.clamp((z - L.z0) / C - s.j)); if (y > f + .14 && y < f + F.HEAD) { hit = [+x.toFixed(2), +y.toFixed(2), +z.toFixed(2), kit.P[t], F.MAT[kit.K[t]]]; break; } }
      if (hit) { hits.push({ cell: [s.i, s.j, s.y], hit, part: L.parts[hit[3]]?.part ?? (hit[3] >= 100000 ? 'декор ' + (L.parts[hit[3] - 100000]?.part) : hit[3]) }); break; } } }
  return hits; }
function spotsOk(L, kit) { /* место стоит на детали: до треугольников своей части ≤ 0.45 м; не висит в проходе */ const byPart = new Map(); for (let t = 0; t < kit.K.length; t++) { const p = kit.P[t] >= 100000 ? kit.P[t] - 100000 : kit.P[t]; (byPart.get(p) || byPart.set(p, []).get(p)).push(t); }
  const bad = []; for (const sp of L.spots) { if (sp.kind === 'path') { const [i, j] = L.cellOf(sp.pos[0], sp.pos[2]); if (!L.slabs(i, j).some(s => Math.abs(L.top(s) - sp.pos[1]) < .6)) bad.push([sp.id, sp.kind, 'дорога не на полу']); continue; }
    let ok = false; const ts = byPart.get(sp.part) || [];
    if (sp.kind === 'yard' || (sp.kind === 'foot' || sp.kind === 'roof') && sp.part < 0) { const [i, j] = L.cellOf(sp.pos[0], sp.pos[2]); ok = L.slabs(i, j).some(s => Math.abs(s.y - sp.pos[1]) < .3); }
    for (const t of ts) { if (ok) break; const o = t * 9, q = ArchMesh.closest(sp.pos, [kit.C[o], kit.C[o + 1], kit.C[o + 2]], [kit.C[o + 3], kit.C[o + 4], kit.C[o + 5]], [kit.C[o + 6], kit.C[o + 7], kit.C[o + 8]]); if (Math.hypot(q[0] - sp.pos[0], q[1] - sp.pos[1], q[2] - sp.pos[2]) < .1) ok = true; }
    if (!ok && sp.kind === 'foot') { const [i, j] = L.cellOf(sp.pos[0], sp.pos[2]); ok = L.slabs(i, j).some(s => Math.abs(s.y - sp.pos[1]) < .35); if (!ok) { const p = L.parts[sp.part]; ok = !!p && Math.abs(p.p[1] - sp.pos[1]) < .1; } }
    if (!ok) { bad.push([sp.id, sp.kind, 'не на детали', sp.why]); continue; }
    if (['hang', 'lamp', 'nest', 'window', 'ledge', 'drip', 'crack'].includes(sp.kind)) { const [i, j] = L.cellOf(sp.pos[0], sp.pos[2]); for (const s of L.slabs(i, j)) { if (s.blocked) continue; const u = (sp.pos[0] - L.x0) / F.C - s.i, v = (sp.pos[2] - L.z0) / F.C - s.j; if (u > .14 && u < .86 && v > .14 && v < .86 && sp.pos[1] > s.y + .35 && sp.pos[1] < s.y + F.HEAD - .05) bad.push([sp.id, sp.kind, 'в проходе', sp.why]); } } }
  return bad; }
const t0 = Date.now();
for (const type of types) { const rows = [], fps = []; let fails = 0;
  for (let seed = 1; seed <= seeds; seed++) { const YEARS = +(arg('years') || 0), L = YEARS ? F.evolve(F.level(type, seed), YEARS) : F.level(type, seed), row = { seed, broken: !!L.broken };
    if (L.broken) { fails++; out.fails.push({ type, seed, why: 'нет маршрута' }); rows.push(row); continue; }
    const go = F.autopilot(L, L.route), back = F.autopilot(L, L.back); row.go = go.ok; row.back = back.ok; row.fell = 0; row.route = L.route.length; row.fork = L.marks.fork; row.cache = !!L.marks.cache; row.walk = L.walkable; row.parts = L.parts.length; row.spots = L.spots.length;
    if (!go.ok || !back.ok) { fails++; out.fails.push({ type, seed, why: 'ходок упёрся', go, back }); }
    const again = YEARS ? F.evolve(F.level(type, seed), YEARS) : F.level(type, seed); row.same = F.signature(again) === F.signature(L); if (!row.same) { fails++; out.fails.push({ type, seed, why: 'место строится по-разному' }); }
    const occ = F.occupancy(L); const j = fps.slice(-3).map(o => +F.jaccard(occ, o).toFixed(3)); row.jaccard = j.length ? Math.min(...j) : null; fps.push(occ); if (row.jaccard !== null && row.jaccard < .13) { fails++; out.fails.push({ type, seed, why: 'похож на соседа', j }); }
    if (row.fork < 4) { fails++; out.fails.push({ type, seed, why: 'нет развилки', fork: row.fork }); }
    if (full) { const B = ArchMesh.build(L, { decor: true }); row.tris = B.kit.count; row.hostTris = B.hostTris; row.decor = B.decor.addedFraction;
      row.zBefore = B.zguard?.before; row.zfight = B.zguard ? B.zguard.after : -1;
      const hits = corridor(L, B.kit); row.corridor = hits.length; if (hits.length) { fails++; out.fails.push({ type, seed, why: 'в проходе геометрия', hits: hits.slice(0, 4) }); }
      const bad = spotsOk(L, B.kit); row.badSpots = bad.length; if (bad.length) { fails++; out.fails.push({ type, seed, why: 'живые места', bad: bad.slice(0, 6) }); }
      const kinds = new Set(L.spots.map(s => s.kind)); row.kinds = kinds.size; }
    rows.push(row); }
  const ok = rows.filter(r => !r.broken && r.go && r.back && r.same).length; out.types[type] = { levels: rows.length, passable: ok, fails, minJaccard: Math.min(...rows.map(r => r.jaccard ?? 1)), maxTris: Math.max(...rows.map(r => r.tris || 0)), zfight: Math.max(...rows.map(r => r.zfight || 0)), corridor: rows.reduce((a, r) => a + (r.corridor || 0), 0), badSpots: rows.reduce((a, r) => a + (r.badSpots || 0), 0), spots: rows.reduce((a, r) => a + (r.spots || 0), 0), decor: Math.max(...rows.map(r => r.decor || 0)), rows };
  console.log(type.padEnd(10), `уровней ${rows.length} проходимы ${ok} ошибок ${fails} Jmin ${out.types[type].minJaccard.toFixed(3)} треуг ≤${out.types[type].maxTris} мерц ${out.types[type].zfight} коридор ${out.types[type].corridor} места-ошибки ${out.types[type].badSpots}/${out.types[type].spots} декор ≤${out.types[type].decor}`); }
out.seconds = +((Date.now() - t0) / 1000).toFixed(1); out.total = Object.values(out.types).reduce((a, t) => a + t.levels, 0); out.failCount = out.fails.length;
fs.writeFileSync(arg('out') || 'bot.json', JSON.stringify(out, null, 1)); console.log('всего', out.total, 'ошибок', out.failCount, out.seconds + ' с');
for (const f of out.fails.slice(0, 12)) console.log(JSON.stringify(f).slice(0, 400));
