#!/usr/bin/env node
// Эталон проверок: пункт сделан, только если есть цифра в норме и свой скриншот из игры.
// node etalon.mjs --blank отчёт.json [--etalon файл.json]   заготовка отчёта
// node etalon.mjs отчёт.json [--etalon файл.json]           проверка: что готово, что осталось
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
const A = process.argv.slice(2), opt = n => { const i = A.indexOf(n); return i < 0 ? null : A.splice(i, 2)[1]; };
const here = path.dirname(fileURLToPath(import.meta.url)), E = JSON.parse(fs.readFileSync(opt('--etalon') || path.join(here, '../assets/etalon-zhivoy-gruz.json'), 'utf8'));
const blank = opt('--blank');
if (blank) {
  if (fs.existsSync(blank)) { console.log('Отчёт уже есть, продолжай его: ' + blank); process.exit(0); }
  fs.writeFileSync(blank, JSON.stringify({ игра: E.игра, пункты: Object.fromEntries(E.пункты.map(p => [p.id, { название: p.название, цифры: Object.fromEntries(Object.keys(p.цифры).map(k => [k, null])), снимки: [], КБ: null }])) }, null, 1)); console.log('Заготовка: ' + blank); process.exit(0);
}
if (!A[0]) { console.log('Нужен файл отчёта. Заготовка: node etalon.mjs --blank отчёт.json'); process.exit(2); }
const R = JSON.parse(fs.readFileSync(A[0], 'utf8')), dir = path.dirname(path.resolve(A[0])), hash = new Map(), left = []; let kb = 0;
const norm = { '=': (a, b) => a === b, '>=': (a, b) => a >= b, '<=': (a, b) => a <= b };
const image = b => b.length > 4000 && (b.readUInt32BE(0) === 0x89504e47 || b.readUInt16BE(0) === 0xffd8 || b.toString('latin1', 8, 12) === 'WEBP');
for (const p of E.пункты) {
  const r = R.пункты?.[p.id], bad = [];
  if (!r) bad.push('нет в отчёте');
  else {
    for (const [k, [op, lim]] of Object.entries(p.цифры)) { const v = r.цифры?.[k]; if (typeof v !== 'number' || !Number.isFinite(v)) bad.push(`нет цифры: ${k}`); else if (!norm[op](v, lim)) bad.push(`${k}: ${v}, нужно ${op} ${lim}`); }
    let good = 0;
    for (const f of r.снимки || []) {
      let b; try { b = fs.readFileSync(path.resolve(dir, f)); } catch { bad.push(`снимка нет: ${f}`); continue; }
      if (!image(b)) { bad.push(`не картинка или пустая: ${f}`); continue; }
      const h = crypto.createHash('sha256').update(b).digest('hex'); if (hash.has(h)) { bad.push(`снимок ${f} уже использован в пункте ${hash.get(h)}`); continue; } hash.set(h, p.id); good++;
    }
    if (good < p.снимков) bad.push(`снимков ${good}, нужно ${p.снимков}`);
    if (typeof r.КБ === 'number') kb += r.КБ; else bad.push('не указано, сколько КБ добавлено');
  }
  console.log(`${bad.length ? 'ОСТАЛОСЬ' : 'ГОТОВО  '} ${p.id}. ${p.название}${bad.map(x => '\n           ' + x).join('')}`); if (bad.length) left.push(p.id);
}
console.log(`\nДобавлено: ${Math.round(kb * 10) / 10} КБ. ` + (left.length ? `ИТОГ: осталось ${left.length} из ${E.пункты.length}: ${left.join(', ')}` : `ИТОГ: все ${E.пункты.length} пунктов доказаны. Скрипт не видит, что на снимке: открой каждый глазами.`));
process.exit(left.length ? 1 : 0);
