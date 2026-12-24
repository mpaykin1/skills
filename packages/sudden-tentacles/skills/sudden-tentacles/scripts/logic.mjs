// Запуск: node scripts/build.mjs && node scripts/logic.mjs
// Бот логики без видеокарты: все 13 мест × враг/друг × способы спасения, 0 ошибок, 0 NaN
import { readFileSync } from 'node:fs'; import vm from 'node:vm';
const FF=process.env.FF||new URL('../../../../effects-forge/skills/effects-forge/assets',import.meta.url).pathname;
const ctx = { console, Math, Date, setTimeout, clearTimeout, performance, innerWidth: 390, innerHeight: 844, devicePixelRatio: 3, __TENT_NOFX: true, atob: (s)=>Buffer.from(s,'base64').toString('binary') };
ctx.globalThis = ctx; ctx.self = ctx; vm.createContext(ctx);
vm.runInContext(readFileSync(FF + '/vendor/three.iife.js', 'utf8') + '\nglobalThis.__THREE=__THREE;', ctx);
vm.runInContext(readFileSync(new URL('../out/shchupalca.skill.js', import.meta.url), 'utf8'), ctx);
const { createWorld, PLACES, S } = ctx.__TENT;
const rend = { extensions: { has: () => true }, setPixelRatio() {}, setSize() {}, render() {}, setRenderTarget() {}, getContext: () => ({ isContextLost: () => false }) };
let fails = 0; const log = [];
function runCase(pi, side, how, kind) {
  Object.assign(S, { place: pi, side, random: false, seed: 1 + pi * 31 + (side === 'ally' ? 7 : 0) + how.length, forceKind: kind });
  const W = createWorld(rend, S, {}); let t = 0, started = false, ended = false, held = 0, freed = false, maxY = 0, kinds = '';
  try {
    for (let i = 0; i < 60 * 30; i++) {
      W.frame(1 / 60); t += 1 / 60;
      if (W.attack && !started) { started = true; kinds = W.attack.kind; }
      if (W.hero.mode === 'held') { held += 1/60; if (how === 'fire' && i % 6 === 0) W.fire(); if (how === 'nitro' && held > 1.6) W.nitro(); }
      if (W.attack && W.attack.ph === 'free') freed = true;
      maxY = Math.max(maxY, W.hero.g.position.y);
      for (const p of W.tent.pts) if (!Number.isFinite(p.x + p.y + p.z)) throw new Error('NaN в щупальце');
      const hp = W.hero.g.position; if (!Number.isFinite(hp.x + hp.y + hp.z)) throw new Error('NaN у героя');
      if (started && W.attack.done && W.hero.mode === 'drive' && W.runs > 1) { ended = true; break; }
    }
    if (!started) throw new Error('атака не началась');
    if (!ended) throw new Error('забег не закончился за 30 с (ph=' + W.attack.ph + ', hero=' + W.hero.mode + ')');
    log.push(`OK   ${String(pi + 1).padStart(2)} ${PLACES[pi].id.padEnd(8)} ${side.padEnd(5)} ${kinds.padEnd(10)} ${how.padEnd(5)} держал ${held.toFixed(1)} с, вырвался ${freed ? 'да' : 'нет'}, выше ${maxY.toFixed(1)} м, ${t.toFixed(1)} с`);
  } catch (e) { fails++; log.push(`FAIL ${pi + 1} ${PLACES[pi].id} ${side} ${kind || ''} ${how}: ${e.message}\n${(e.stack || '').split('\n').slice(1, 4).join('\n')}`); }
  W.dispose();
}
for (let pi = 0; pi < PLACES.length; pi++) {
  const isItem = PLACES[pi].id === 'barrel';
  for (const [side, kinds] of isItem ? [['enemy', ['air', 'throwHero', 'grab']], ['ally', ['air', 'throwEnemy']]] : [['enemy', ['grab', 'eject']], ['ally', ['crush']]])
    for (const k of kinds) for (const how of (k === 'grab' ? ['none', 'fire', 'nitro'] : ['none'])) runCase(pi, side, how, k);
}
// режим «как в игре»: случайные места, станция, без повторов подряд
Object.assign(S, { random: true, side: 'enemy', forceKind: null, seed: 5 }); const W = createWorld(rend, S, {}); const seen = []; let st = 0, lastRun = 0;
try { for (let i = 0; i < 60 * 240; i++) { W.frame(1 / 60); if (W.runs !== lastRun) { lastRun = W.runs; seen.push(S.place); } if (W.inStation()) { st++; if (W.attack && !W.attack.done && W.attack.t < .1) throw new Error('атака у станции'); } } } catch (e) { fails++; log.push('FAIL random: ' + e.message); }
let rep = 0; for (let i = 1; i < seen.length; i++) if (seen[i] === seen[i - 1]) rep++;
log.push(`${rep ? 'FAIL' : 'OK  '} случайный режим: ${seen.length} забегов, места ${seen.map((x) => x + 1).join(',')}, повторов подряд ${rep}, кадров у станции ${st}`); if (rep) fails++;
console.log(log.join('\n')); console.log(fails ? `ИТОГ: FAIL (${fails})` : 'ИТОГ: PASS'); process.exit(fails ? 1 : 0);
