#!/usr/bin/env node
// Снять мерку с новой работы, которую владелец назвал эталоном, и записать её в etalon.json.
//   node etalon.mjs "Название" страница.html [--ready "выражение JS"] [--wait секунд] [--podnyat]
// Планка от этого не опускается никогда. С ключом --podnyat поднимается до худшей из работ (с запасом 10%), если та выше нынешней.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { snyat, izmerit, sud } from './otk.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)), F = path.join(HERE, 'etalon.json'), A = process.argv.slice(2), val = (n, d) => { const i = A.indexOf('--' + n); return i >= 0 ? A[i + 1] : d; }, [name, file] = A;
if (!name || !file) { console.log('node etalon.mjs "Название" страница.html [--ready "…"] [--wait 300] [--podnyat]'); process.exit(2); }
const sn = await snyat(file, { ready: val('ready', ''), wait: +val('wait', 300), desktop: true, log: console.log }); if (sn.spy || sn.none || !sn.views.length) { console.error('✘ мерку снять не удалось', sn.spy || '', sn.errors); process.exit(2); }
const { X } = izmerit(sn), r = v => +(+v).toFixed(5), x = Object.fromEntries(Object.entries(X).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([a, b]) => [a, r(b)]))])), E = JSON.parse(fs.readFileSync(F, 'utf8')), i = E.works.findIndex(w => w.name === name), w = { name, page: sn.id, x }; if (i >= 0) E.works[i] = w; else E.works.push(w);
for (const b of E.bars) { const v = E.works.map(q => q.x[b.m]?.[b.agg]).filter(Number.isFinite); b.etalon = [Math.min(...v), Math.max(...v)]; if (A.includes('--podnyat') && !b.phone) { const lim = b.op === '>=' ? r(Math.min(...v) * .9) : r(Math.max(...v) * 1.1); if (b.op === '>=' ? lim > b.lim : lim < b.lim && lim > 0) b.lim = lim; } }
fs.writeFileSync(F, JSON.stringify(E, null, 1) + '\n'); const bad = E.bars.filter(b => !b.phone).filter(b => { const v = x[b.m]?.[b.agg]; return !(b.op === '>=' ? v >= b.lim : v <= b.lim); }); const dir = val('kadr', ''); if (dir) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, name + '.png'), Buffer.from(sn.png, 'base64')); }
console.log(bad.length ? `✘ «${name}» сама не проходит планку: ` + bad.map(b => `${b.name} = ${x[b.m][b.agg]}`).join('; ') : `✔ «${name}» записана и проходит все планки`); process.exit(bad.length ? 1 : 0);
