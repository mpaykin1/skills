/* Кузница жизни · ядро. Без зависимостей: Three.js, Canvas 2D, WebGL, Node.
   Одно имя наружу — Life. Подключать внутри функции игры или обычным <script>. */
var Life = (() => {
'use strict';
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
/* ---------- случай ---------- */
function hash(...k) { let h = 2166136261; for (const c of k.join(':')) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function rng(seed) { let a = Math.floor(hash(seed) * 4294967296) | 0; const r = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  r.range = (a, b) => a + (b - a) * r(); r.int = (a, b) => Math.floor(r.range(a, b + 1)); r.pick = l => l[Math.floor(r() * l.length)]; r.chance = p => r() < p;
  r.bell = (m, d) => m + d * (r() + r() + r() - 1.5) / 1.5; return r; }
/* Неповторяющаяся плавная волна −1…1: частоты несоизмеримы, рисунок не зацикливается. */
const wave = (t, ph = 0) => Math.sin(t + ph) * .56 + Math.sin(t * 1.55 + ph * 2.3) * .29 + Math.sin(t * .298 + ph * 4.1) * .15;
/* Общий ветер мира. Та же формула в GLSL ниже — трава, флаги и частицы чувствуют один порыв. */
const wind = { x: .8, z: .6, power: 1, time: 0, driftX: 0, driftZ: 0,
  gust(x = 0, z = 0, t = wind.time) { const a = x * wind.x + z * wind.z, b = z * wind.x - x * wind.z;
    const g = .5 + .5 * Math.sin(a * .11 - t * .9 + 1.7 * Math.sin(b * .07 + t * .13)); return smooth(.15, 1, g * (.74 + .26 * Math.sin(t * .217 + a * .013))) * wind.power; },
  tick(dt) { wind.time += dt; const d = dt * (.5 + .5 * wind.power); wind.driftX += wind.x * d; wind.driftZ += wind.z * d; },
  turn(angle) { wind.x = Math.cos(angle); wind.z = Math.sin(angle); } };
const GLSL = {
  wind: `uniform float lfTime;uniform vec4 lfWind;
float lfGust(vec2 p){float a=dot(p,lfWind.xy),b=dot(p,vec2(-lfWind.y,lfWind.x));float g=.5+.5*sin(a*.11-lfTime*.9+1.7*sin(b*.07+lfTime*.13));return smoothstep(.15,1.,g*(.74+.26*sin(lfTime*.217+a*.013)))*lfWind.z;}
float lfWave(float t,float ph){return sin(t+ph)*.56+sin(t*1.55+ph*2.3)*.29+sin(t*.298+ph*4.1)*.15;}`,
  noise: `float lfH(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float lfN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(lfH(i),lfH(i+vec3(1,0,0)),f.x),mix(lfH(i+vec3(0,1,0)),lfH(i+vec3(1,1,0)),f.x),f.y),mix(mix(lfH(i+vec3(0,0,1)),lfH(i+vec3(1,0,1)),f.x),mix(lfH(i+vec3(0,1,1)),lfH(i+vec3(1,1,1)),f.x),f.y),f.z);}`,
  /* p — место в метрах, n — нормаль, h — высота над землёй, k — сила 0…1. Мелкий узор гаснет вдали (без ряби). */
  patina: `vec3 lfPatina(vec3 c,vec3 p,vec3 n,float h,float k,vec3 cDark,vec3 cWarm,vec3 cTop,vec4 amt){
float px=max(length(dFdx(p)),length(dFdy(p)));float l1=1.-smoothstep(.12,.45,px),l2=1.-smoothstep(.03,.14,px);
float big=lfN(p*.31),mid=lfN(p*1.7+7.),fine=l2>.01?lfN(p*8.):.5;float up=smoothstep(.45,.8,n.y),side=1.-smoothstep(.2,.6,abs(n.y));
c*=1.+k*((big-.5)*.55+(mid-.5)*.34*l1+(fine-.5)*.22*l2);
float drip=lfN(vec3((p.x+p.z)*2.3,p.y*.28,(p.x-p.z)*2.3));c=mix(c,cDark,smoothstep(.56,.86,drip)*side*l1*k*amt.x);
float warm=smoothstep(.6,.84,lfN(p*vec3(1.1,.55,1.1)+31.)+(mid-.5)*.3);c=mix(c,cWarm,warm*l1*k*amt.y);
float grow=smoothstep(.42,.72,mid*.6+big*.5)*max(up*.9,exp(-max(h,0.)*2.4)*.75);c=mix(c,cTop,grow*k*amt.z);
vec3 q=p*.8+(vec3(mid,big,mid)-.5)*1.4;float cn=lfN(q),r=1.-abs(2.*cn-1.);float slope=length(vec2(dFdx(cn),dFdy(cn)))/max(px,1e-4);float crack=smoothstep(.955,.992,r)*smoothstep(.35,.75,slope)*smoothstep(.5,.62,lfN(p*.5+53.));c=mix(c,cDark*.55,crack*l1*k*amt.w);
return c*(1.-.28*k*exp(-max(h,0.)*3.2));}` };
/* ---------- без повторов ---------- */
/* Мешок: вариант не вернётся, пока не выпадут остальные, и не повторится на стыке мешков. */
function bag(items, rand = Math.random) { let left = [], last; return { next(ok = () => true) {
    if (!items.length) return undefined; if (!left.length) left = [...items];
    let pool = left.filter(i => i !== last && ok(i)); if (!pool.length) { left = [...items]; pool = left.filter(i => i !== last && ok(i)); }
    if (!pool.length) pool = left.filter(ok); if (!pool.length) return undefined;
    const it = pool[Math.floor(rand() * pool.length)]; left.splice(left.indexOf(it), 1); last = it; return it; }, add(...x) { items.push(...x); left.push(...x); } }; }
/* Раскладка, которой ещё не было: зеркало той же раскладки — тоже повтор. valid — проверка проходимости.
   memory — массив строк из сохранения игры (bridge.storage и т. п.). */
function fresh(make, { sign = JSON.stringify, mirror = null, valid = () => true, memory = [], keep = 300, tries = 60 } = {}) {
  let spare; for (let i = 0; i < tries; i++) { const v = make(i); if (!valid(v)) continue; const s = sign(v), m = mirror ? sign(mirror(v)) : s;
    spare = v; if (memory.includes(s) || memory.includes(m)) continue; memory.push(s); while (memory.length > keep) memory.shift(); return v; }
  if (spare === undefined) throw Error('Life.fresh: ни одна раскладка не проходит проверку'); return spare; }
/* ---------- разные враги из одного ---------- */
/* Черта меняет поведение И вид: игрок узнаёт её глазами. cost держит сложность. look — подсказка художнику/движку. */
const TRAITS = {
  shustry:  { ru: 'Шустрый', cost: 1, hp: .7, speed: 1.45, size: .84, damage: .8, look: { lean: .22, tempo: 1.5 } },
  tolsty:   { ru: 'Толстый', cost: 1, hp: 1.8, speed: .68, size: 1.24, damage: 1.2, look: { wide: 1.18, tempo: .7 } },
  hromoy:   { ru: 'Хромой', cost: 0, hp: .9, speed: .8, look: { limp: .35 } },
  trus:     { ru: 'Трус', cost: 0, speed: 1.15, hp: .8, ai: { fleeBelow: .45, returns: true }, look: { tremble: .02 } },
  pryguchy: { ru: 'Прыгучий', cost: 1, speed: 1.05, ai: { leapEvery: 3.2 }, look: { bounce: .3 } },
  hitry:    { ru: 'Хитрый', cost: 1, ai: { flank: 1, waitsForOthers: true }, look: { lean: -.12 } },
  storozh:  { ru: 'Сторож', cost: 0, speed: .95, ai: { guards: 'prop', radius: 9 }, look: { turn: .5 } },
  krikun:   { ru: 'Крикун', cost: 1, hp: .75, ai: { callsAt: .6, calls: 2 }, look: { mouth: 1, headUp: .3 } },
  bronya:   { ru: 'В броне', cost: 2, hp: 1.25, speed: .85, ai: { armorFront: .6, weakBack: true }, look: { plates: 3 } },
  kamikadze:{ ru: 'Взрывной', cost: 2, hp: .5, speed: 1.25, ai: { burstNear: 1.6, warn: .9 }, look: { pulse: .5, glow: .6 } },
  nevidimka:{ ru: 'Прячется', cost: 2, hp: .8, ai: { hides: true, showsBefore: .8 }, look: { fadeTo: .35 } },
  matka:    { ru: 'Матка', cost: 3, hp: 1.6, speed: .6, size: 1.35, ai: { spawns: 'mini', every: 6, max: 4 }, look: { belly: 1.2, pulse: .25 } },
  zerkalo:  { ru: 'Повторюшка', cost: 1, ai: { copiesHeroMove: .7 }, look: { delay: .7 } },
  vozhak:   { ru: 'Вожак', cost: 3, hp: 1.7, size: 1.18, ai: { buffs: { speed: 1.2 }, radius: 8, scatterOnDeath: true }, look: { crest: 1, headUp: .2 } },
  odinochka:{ ru: 'Одиночка', cost: 1, speed: 1.1, damage: 1.25, ai: { avoidsGroup: true }, look: { scar: 1 } },
  lenivy:   { ru: 'Ленивый', cost: 0, speed: .75, hp: 1.1, ai: { sleeps: true, wakeRadius: 5 }, look: { sit: 1 } } };
function creature(base, { traits = [], seed = 1, spread = .1 } = {}) { const r = rng('c' + seed), o = { ...base, traits: [...traits], ai: { ...base.ai }, look: { ...base.look }, seed, phase: r() * TAU };
  for (const k of ['hp', 'speed', 'size', 'damage']) { let v = base[k] ?? 1; for (const t of traits) v *= TRAITS[t]?.[k] ?? 1; o[k] = v * (k === 'damage' ? 1 : r.bell(1, spread)); }
  for (const t of traits) { if (!TRAITS[t]) throw Error('Нет черты ' + t); Object.assign(o.ai, TRAITS[t].ai); Object.assign(o.look, TRAITS[t].look); }
  o.look.tint = r.bell(0, .09); o.look.tempo = (o.look.tempo ?? 1) * r.range(.9, 1.12); return o; }
/* Рисунки встречи: кто, где и когда выходит. Одинаковых волн подряд не бывает. */
const PATTERNS = {
  cepochka: { ru: 'Цепочка', place: (i, n) => ({ a: .15 * (i - n / 2), d: 1 + i * .06, t: i * .7 }) },
  kleshi:   { ru: 'Клещи', place: (i, n) => ({ a: (i % 2 ? 1 : -1) * (1 + .12 * (i >> 1)), d: 1, t: (i >> 1) * .5 }) },
  koltso:   { ru: 'Кольцо', place: (i, n) => ({ a: TAU * i / n, d: 1.1, t: .1 * i }) },
  svita:    { ru: 'Большой и свита', boss: true, place: (i, n) => i ? ({ a: (i - n / 2) * .22, d: .92, t: .6 + i * .2 }) : ({ a: 0, d: 1.15, t: 0 }) },
  zasada:   { ru: 'Засада', place: (i, n) => ({ a: 2.4 + .3 * i, d: .75, t: 2 + .15 * i, hidden: true }) },
  volnami:  { ru: 'Приливами', place: (i, n) => ({ a: (i % 3 - 1) * .4, d: 1, t: Math.floor(i / 3) * 4 }) },
  roy:      { ru: 'Рой', many: 1.6, place: (i, n) => ({ a: Math.sin(i * 2.4) * .5, d: 1 + .2 * Math.cos(i * 1.7), t: .12 * i }) },
  duel:     { ru: 'Поединок', one: true, place: () => ({ a: 0, d: 1, t: 0 }) },
  dogonyalki:{ ru: 'Погоня сзади', place: (i) => ({ a: Math.PI + (i % 2 ? .25 : -.25), d: 1.2, t: i * .9 }) },
  ssora:    { ru: 'Ссорятся между собой', place: (i, n) => ({ a: i % 2 ? .5 : -.5, d: 1.05, t: .2 * i, team: i % 2 }) } };
/* encounters({types:['зомби',…], level}).next(level) → {pattern, list:[{type,traits,creature,angle,dist,delay}]}
   Уровень 1 — один враг без черт; новое входит по одному (правило ПОСТЕПЕННО). */
function encounters({ base = {}, types = ['враг'], seed = Date.now(), memory = [], traits = Object.keys(TRAITS), patterns = Object.keys(PATTERNS) } = {}) {
  const r = rng('e' + seed), pb = bag(patterns.filter(p => PATTERNS[p]), r), tb = bag(traits.filter(t => TRAITS[t]), r); let id = 0, lastPat = null;
  return { memory, next(level = 1, { limit = 12, open = types } = {}) { const L = Math.max(1, level);
    const make = () => { const pat = L === 1 ? 'duel' : pb.next(p => p !== lastPat && (L > 3 || !PATTERNS[p].boss) && (L > 2 || !PATTERNS[p].many)), P = PATTERNS[pat];
      const n = P.one ? 1 : clamp(Math.round((1.6 + L * .55 + r()) * (P.many ?? 1)), 2, limit); let budget = Math.floor(L * .8); const list = [];
      const tr = []; const kinds = L < 2 ? 0 : L < 5 ? 1 : 2; for (let k = 0; k < kinds; k++) { const t = tb.next(t => TRAITS[t].cost <= L * .6 && !tr.includes(t)); if (t) tr.push(t); }
      for (let i = 0; i < n; i++) { const mine = []; if (L > 1 && P.boss && i === 0 && L > 4) { mine.push('vozhak'); budget -= 3; }
        for (const t of tr) if (!mine.includes(t) && TRAITS[t].cost <= budget && r.chance(.6)) { mine.push(t); budget -= TRAITS[t].cost; }
        const type = r.pick(open), p = P.place(i, n); list.push({ type, traits: mine, angle: p.a + r.bell(0, .1), dist: p.d, delay: p.t, hidden: !!p.hidden, team: p.team ?? 0 }); }
      return { pattern: pat, name: P.ru, list }; };
    const w = fresh(make, { memory, sign: w => w.pattern + '|' + w.list.map(e => e.type + '+' + [...e.traits].sort()).sort().join() });
    lastPat = w.pattern; for (const e of w.list) e.creature = creature(base[e.type] ?? {}, { traits: e.traits, seed: seed + ':' + id++ }); return w; } }; }
/* ---------- события мира ---------- */
/* Режиссёр: четыре темпа живут одновременно, у каждого своё расписание.
   events: [{id, tempo:'fast'|'mid'|'slow'|'epic', run(ctx), when?(ctx), weight?, cooldown?}] */
const TEMPO = { fast: [2.5, 7], mid: [8, 20], slow: [30, 70], epic: [120, 240] };
function director(events, { seed = Date.now(), tempo = {}, onEvent = () => {} } = {}) { const r = rng('d' + seed), T = { ...TEMPO, ...tempo }, lanes = {}, last = new Map(); let time = 0; const log = [];
  for (const k in T) { const own = events.filter(e => (e.tempo ?? 'mid') === k); if (own.length) lanes[k] = { bag: bag(own, r), at: r.range(...T[k]) * .5 }; }
  return { log, get time() { return time; }, tick(dt, ctx = {}) { time += dt; const calm = clamp(ctx.tension ?? 0);
      for (const k in lanes) { const l = lanes[k]; if (time < l.at) continue; l.at = time + r.range(...T[k]) * (1 + calm * .8);
        const e = l.bag.next(e => (!e.when || e.when(ctx)) && time - (last.get(e.id) ?? -1e9) >= (e.cooldown ?? 0) && (e.weight == null || r() < e.weight)); if (!e) continue;
        last.set(e.id, time); log.push([+time.toFixed(1), e.id]); if (log.length > 200) log.shift(); e.run?.(ctx); onEvent(e, ctx); } } }; }
/* Напряжение волнами: спокойно → нарастает → пик → отдых. Длины каждый раз другие. */
function rhythm({ seed = 1, calm = [18, 35], rise = [15, 30], peak = [8, 18], rest = [8, 14] } = {}) { const r = rng('r' + seed), S = [['calm', calm, .1, .15], ['rise', rise, .15, .8], ['peak', peak, 1, 1], ['rest', rest, .5, .05]]; let i = 0, t = 0, d = r.range(...calm), level = .1;
  return { get phase() { return S[i][0]; }, get tension() { return level; }, tick(dt) { t += dt; if (t > d) { t = 0; i = (i + 1) % 4; d = r.range(...S[i][1]); }
    const [, , a, b] = S[i]; level += (a + (b - a) * t / d - level) * (1 - Math.exp(-dt * 1.5)); return level; } }; }
/* Один звук не звучит дважды одинаково. voice([файлы]).next() → {file, rate, gain, pan} */
function voice(files, { rate = .08, gain = .16, seed = 1 } = {}) { const r = rng('v' + seed), b = bag([...files], r); return { next: (pan = 0) => ({ file: b.next(), rate: r.bell(1, rate), gain: 1 - gain * r(), pan: clamp(pan, -1, 1) }) }; }
/* Память мира: следы игрока остаются (сломано, потоптано, открыто). Обычный JSON для сохранения. */
function memory(data = [], max = 400) { return { data, add(kind, x, z, extra) { data.push({ kind, x: +x.toFixed(2), z: +z.toFixed(2), ...extra }); if (data.length > max) data.shift(); },
  near: (x, z, d) => data.filter(m => Math.hypot(m.x - x, m.z - z) < d) }; }
return { TAU, clamp, smooth, hash, rng, wave, wind, GLSL, bag, fresh, TRAITS, creature, PATTERNS, encounters, TEMPO, director, rhythm, voice, memory, version: '1.0' };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Life;
