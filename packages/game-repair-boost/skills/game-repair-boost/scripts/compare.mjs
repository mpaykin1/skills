#!/usr/bin/env node
// БЫЛО / СТАЛО: ставит рядом одноимённые снимки двух отчётов доктора, чтобы глазами увидеть, не пропал ли стиль.
//   node compare.mjs отчёт-было/ отчёт-стало/ сравнение.png
import fs from 'node:fs'; import path from 'node:path'; import { playwright } from './lib.mjs';
const [a, b, out = 'compare.png'] = process.argv.slice(2); if (!a || !b) { console.error('node compare.mjs было/ стало/ [итог.png]'); process.exit(2); }
const names = fs.readdirSync(a).filter(f => f.endsWith('.png') && fs.existsSync(path.join(b, f))); if (!names.length) { console.error('Нет одинаковых снимков'); process.exit(2); }
const img = f => `<img src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}">`;
const br = await playwright().chromium.launch(), p = await br.newPage({ viewport: { width: 1500, height: 800 } });
await p.setContent(`<style>body{margin:12px;background:#181818;color:#eee;font:14px sans-serif;display:flex;flex-wrap:wrap;gap:14px}img{height:330px;max-width:340px;object-fit:contain;margin-right:4px}</style>${names.map(n => `<div>${n.replace('.png', '')}: было | стало<br>${img(path.join(a, n))}${img(path.join(b, n))}</div>`).join('')}`);
await p.waitForTimeout(300); await p.screenshot({ path: out, fullPage: true }); await br.close(); console.log(out);
