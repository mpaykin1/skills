// ИИ-смотритель разнообразия: следит, чтобы соседние места и их ветхость не повторялись. Для любой игры, без библиотек.
// Состояние простое, его можно сохранить через JSON. Случай приходит снаружи: rnd() → 0…1.
export const CAUSES = {
  вода: ['потёки', 'плесень', 'вздутая штукатурка', 'лужи', 'мох у земли'], мороз: ['трещины', 'сосульки', 'лопнувшие трубы', 'иней', 'отколотые углы'],
  огонь: ['копоть над окнами', 'оплавленный металл', 'обугленные балки', 'пепел'], когти: ['борозды', 'вырванные куски', 'кровь', 'сорванные двери'],
  щупальца: ['круглые проломы', 'слизь', 'гнутые столбы', 'вспученная дорога'], взрыв: ['воронка', 'осколки в стенах', 'окна выбиты с одной стороны'],
  время: ['ржавчина', 'облезлая краска', 'просевшая крыша', 'паутина'], люди: ['заколоченные окна', 'баррикады', 'надписи', 'брошенные вещи'],
  растения: ['корни в стенах', 'ветки из окон', 'треснувший асфальт'], просадка: ['наклон', 'косые трещины', 'съехавшие плиты', 'перекошенные двери'] };
export const FIELDS = ['вид', 'дорога', 'дома', 'предмет', 'причина', 'сила', 'где', 'свет', 'воздух', 'история'];
export const diff = (a, b) => FIELDS.filter(f => a[f] !== b[f]).length;
export const newGuard = () => ({ last: [], seen: {}, log: [] });
const pick = (rnd, a) => a[Math.floor(rnd() * a.length)];

// Что не так с новым местом p после мест last (последнее — в конце). Пустой список — место годится
export function why(last, p, { near = 3, nearMin = 5, far = 8, farMin = 3, unique = 3 } = {}) {
  const w = [], L = last.slice(-far).reverse();
  L.forEach((q, i) => { const d = diff(p, q), min = i < near ? nearMin : farMin; if (d < min) w.push(`похоже на ${i + 1}-е место назад: отличий ${d}, нужно ${min}`); });
  for (const f of ['предмет', 'причина']) if (L.slice(0, unique).some(q => q[f] === p[f])) w.push(`${f} «${p[f]}» уже был рядом`);
  if (L.length > 1 && L[0].сила === p.сила && L[1].сила === p.сила) w.push('сила ветхости одинакова третий раз подряд');
  return w;
}
// pools: { вид: [...], дорога: [...], … } — из чего собирать; zone: { main: [2 причины], ban: причина } — почерк района
export function nextPlace(g, pools, rnd, zone = null) {
  const causes = (pools.причина || Object.keys(CAUSES)).filter(c => c !== zone?.ban);
  const cache = {}, rare = (f, a) => { if (!cache[f]) { const n = a.map(v => g.seen[f + ':' + v] || 0), m = Math.min(...n); cache[f] = a.filter((v, i) => n[i] <= m + 1); } return pick(rnd, cache[f]); }; // редкое чаще; список считается один раз на место
  const make = () => { const p = {}; for (const f of FIELDS) p[f] = f === 'сила' ? 1 + Math.floor(rnd() * 5) : f === 'причина' ? (zone && rnd() < .7 ? pick(rnd, zone.main) : rare(f, causes)) : rare(f, pools[f]); return p; };
  let best = null, bad = null;
  for (let i = 0; i < 60; i++) { const p = i < 30 ? make() : { ...make(), причина: rare('причина', causes) }, w = why(g.last, p); if (!bad || w.length < bad.length) { best = p; bad = w; } if (!w.length) break; }
  best.следы = CAUSES[best.причина]; accept(g, best); g.log.push({ ok: !bad.length, why: bad }); if (g.log.length > 300) g.log.shift();
  return best;
}
export function accept(g, p) { for (const f of FIELDS) { const k = f + ':' + p[f]; g.seen[k] = (g.seen[k] || 0) + 1; } g.last.push(p); if (g.last.length > 8) g.last.shift(); }
// Чего не хватает: значения, которые попадались реже всех
export const missing = (g, pools) => Object.entries(pools).flatMap(([f, a]) => a.filter(v => !g.seen[f + ':' + v]).map(v => `${f}: ${v}`));
