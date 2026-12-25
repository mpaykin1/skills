// ПРОВЕРКА ПРАВИЛ ВЛАДЕЛЬЦА (25.12.2026) — запускать каждый раз перед сдачей скила и игры с щупальцами:
//   node scripts/build.mjs && node scripts/rules.mjs            → ИТОГ: PASS / FAIL (код выхода 0 / 1)
// Правила: 1 до удара не видно; 2 место ломается каждый раз по-своему; 3 кольца вокруг машины, подъём, бросок, вырваться
// выстрелами или нитро, враг выкидывает или сминает; 4 друг сминает тварь в комок и швыряет в других; 5 только иногда,
// каждый раз новое место, не у станции и не в разговоре; 6 13 мест (пункт 12 не делаем), на могилах нет крестов;
// 7 все звуки низкие: треск, удары, скрип металла (ни звона, ни писка, верх срезан).
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs'; import vm from 'node:vm'; import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
const here = new URL('.', import.meta.url).pathname, A = here + '../assets/';
const FF = process.env.FF || new URL('../../../../effects-forge/skills/effects-forge/assets', import.meta.url).pathname;
const ctx = { console, Math, Date, setTimeout, clearTimeout, performance, innerWidth: 390, innerHeight: 844, devicePixelRatio: 3, __TENT_NOFX: true, atob: (s) => Buffer.from(s, 'base64').toString('binary') };
ctx.globalThis = ctx; ctx.self = ctx; vm.createContext(ctx);
vm.runInContext(readFileSync(FF + '/vendor/three.iife.js', 'utf8') + '\nglobalThis.__THREE=__THREE;', ctx);
vm.runInContext(readFileSync(new URL('../out/shchupalca.skill.js', import.meta.url), 'utf8'), ctx);
const { createWorld, PLACES, S } = ctx.__TENT;
const rend = { extensions: { has: () => true }, setPixelRatio() {}, setSize() {}, render() {}, setRenderTarget() {}, getContext: () => ({ isContextLost: () => false }) };
const out = []; let fails = 0; const ok = (c, name, more = '') => { out.push(`${c ? 'OK  ' : 'FAIL'} ${name}${more ? ' — ' + more : ''}`); if (!c) fails++; };
const src = { places: readFileSync(A + 'places.js', 'utf8'), tent: readFileSync(A + 'tentacle.js', 'utf8'), world: readFileSync(A + 'world.js', 'utf8'), sound: readFileSync(A + 'sound.js', 'utf8') };
function run(pi, side, kind, how = 'none', seed = 1, frames = 60 * 30, hook) {
  Object.assign(S, { place: pi, side, random: false, seed, forceKind: kind }); const W = createWorld(rend, S, {});
  const r = { visBefore: false, started: false, wrapW: 0, lift: 0, held: 0, flew: false, freed: false, lump: false, target: false, ejected: 0, chunks: 0, sig: 0, kind: '' };
  for (let i = 0; i < frames; i++) {
    W.frame(1 / 60); if (hook) hook(W, i);
    if (!W.attack && W.tent.mesh.visible) r.visBefore = true;
    const A2 = W.attack;
    if (A2 && !r.started) { r.started = true; r.kind = A2.kind; let n = 0, s = 0; W.pg.traverse((o) => { if (o.isMesh) { n++; s += o.position.x * 1.7 + o.position.y * 3.1 + o.position.z * .9 + o.rotation.x + o.rotation.z; } }); r.chunks = n; r.sig = s; }
    if (A2) { r.wrapW = Math.max(r.wrapW, A2.w || 0); r.lift = Math.max(r.lift, A2.lift || 0); if (A2.ph === 'free') r.freed = true; if (A2.kind === 'eject' && A2.k) r.ejected = Math.max(r.ejected, A2.k); }
    if (W.hero.mode === 'held') { r.held++; if (how === 'fire' && i % 6 === 0) W.fire(); if (how === 'nitro' && r.held > 90) W.nitro(); }
    if (W.hero.mode === 'fly') r.flew = true;
    for (const e of W.enemies) { if (e.lump) r.lump = true; if (e.target) r.target = true; }
    if (r.started && A2.done && W.runs > 1) break;
  }
  W.dispose(); return r;
}
// 6. 13 мест без пункта 12 и без крестов
const NEED = ['ice', 'asphalt', 'window', 'wall', 'roof', 'bridge', 'manhole', 'snow', 'wreck', 'grave', 'wagon', 'barrel', 'tunnel'];
ok(PLACES.length === 13 && NEED.every((id, i) => PLACES[i].id === id), 'п.6 13 мест владельца', PLACES.map((p) => p.id).join(','));
const grave = src.places.slice(src.places.indexOf("id: 'grave'"), src.places.indexOf("id: 'wagon'"));
ok(!/cross|крест/i.test(grave.replace(/\/\/[^\n]*/g, '')) && /absarc/.test(grave), 'п.6 на могилах нет крестов (только закруглённые и срезанные плиты)');
// 1. до удара не видно; 2. место ломается по-своему; 3–4. сценарии
const sig = {};
for (let pi = 0; pi < 13; pi++) {
  const item = PLACES[pi].id === 'barrel', side = 'enemy', kind = item ? 'throwHero' : 'grab';
  const a = run(pi, side, kind, 'none', 11 + pi), b = run(pi, side, kind, 'none', 9001 + pi * 7);
  ok(!a.visBefore && !b.visBefore, `п.1 ${PLACES[pi].id}: до удара щупальца не видно`);
  ok(a.started && b.started && (a.chunks !== b.chunks || Math.abs(a.sig - b.sig) > 1e-3), `п.2 ${PLACES[pi].id}: место ломается по-разному`, `кусков ${a.chunks} и ${b.chunks}`);
  sig[pi] = a;
}
const g = run(2, 'enemy', 'grab', 'none', 5);
ok(g.wrapW > .6 && g.lift > .3 && g.flew, 'п.3 обвивает кольцами, поднимает и бросает', `кольца ${g.wrapW.toFixed(2)}, подъём ${g.lift.toFixed(2)}, бросок ${g.flew}`);
const f = run(2, 'enemy', 'grab', 'fire', 6), n = run(2, 'enemy', 'grab', 'nitro', 7);
ok(f.freed && n.freed, 'п.3 вырваться выстрелами и нитро', `выстрелы ${f.freed}, нитро ${n.freed}`);
const e = run(1, 'enemy', 'eject', 'none', 8);
ok(e.ejected >= 1, 'п.3 щупальце врага выкидывает тварей на дорогу', `выкинуто ${e.ejected}`);
const c = run(3, 'ally', 'crush', 'none', 9);
ok(c.lump && c.target, 'п.4 друг сминает тварь в комок и швыряет в других', `комок ${c.lump}, цель ${c.target}`);
// 5. только иногда, каждый раз новое место, не у станции и не в разговоре
{ Object.assign(S, { random: true, side: 'enemy', forceKind: null, seed: 5 }); const W = createWorld(rend, S, {}); const seen = []; let last = 0, att = 0, quiet = 0, stAtt = 0;
  for (let i = 0; i < 60 * 300; i++) { W.frame(1 / 60); if (W.runs !== last) { last = W.runs; seen.push(S.place); } if (W.attack && W.attack.t < 1 / 59) { att++; if (W.inStation()) stAtt++; } }
  quiet = W.runs - att; let rep = 0; for (let i = 1; i < seen.length; i++) if (seen.slice(Math.max(0, i - 3), i).includes(seen[i])) rep++;
  ok(quiet > 0 && att > 0, 'п.5 нападает только иногда', `забегов ${W.runs}, атак ${att}`);
  ok(rep === 0, 'п.5 каждый раз из другого места (3 последних не повторяются)', seen.map((x) => x + 1).join(','));
  ok(stAtt === 0, 'п.5 у станции не нападает'); W.dispose(); }
{ const d = run(4, 'enemy', 'grab', 'none', 3, 60 * 12, (W) => { W.dialog = true; }); ok(!d.started, 'п.5 во время разговора не нападает'); }
ok(/canAttack\s*=\s*\(\)\s*=>\s*!W\.inStation\(\)\s*&&\s*!W\.dialog/.test(src.world), 'п.5 правило в коде: W.canAttack() = не станция и не разговор');
// 7. звуки низкие
const HIGH = /ting|clink|glass|beep|whistle|zap|hiss|писк|звон|свист/i; let bad = [];
const ev = src.sound.slice(src.sound.indexOf('const EV'), src.sound.indexOf('\n  };', src.sound.indexOf('const EV')));
for (const m of ev.matchAll(/lp:\s*([\d.]+)/g)) if (+m[1] > 1600) bad.push('lp ' + m[1]);
for (const m of ev.matchAll(/l\('([\w]+)'/g)) if (HIGH.test(m[1])) bad.push(m[1]);
ok(!bad.length, 'п.7 события из низких записей, срез ≤ 1,6 кГц', bad.slice(0, 6).join(', '));
const alts = [...ev.matchAll(/alts:\s*phr\(/g)].length; ok(alts >= 13, 'п.7 у каждого места ≥ 4 фраз (phr)', 'мест с фразами ' + alts);
const SP = process.env.SPECTRUM || new URL('../../../../sound-forge/skills/sound-forge/scripts/spectrum.py', import.meta.url).pathname;
try { const t = mkdtempSync(join(tmpdir(), 'st-')); const res = execFileSync('python3', [SP, A + 'bank/bank.json', '--json', join(t, 's.json')], { encoding: 'utf8' }); ok(/ИТОГ: OK/.test(res), 'п.7 записи банка без верха (sound-forge spectrum.py)', res.trim().split('\n').pop()); }
catch (er) { const s = String(er.stdout || er.message); ok(false, 'п.7 записи банка без верха (sound-forge spectrum.py)', s.trim().split('\n').pop()); }
console.log(out.join('\n')); console.log(fails ? `ИТОГ: FAIL (${fails})` : 'ИТОГ: PASS'); process.exit(fails ? 1 : 0);
