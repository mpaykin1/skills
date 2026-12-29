#!/usr/bin/env node
// Собрать страницу в один файл: соседние <script src="…"> вшиваются внутрь.
//   node sobrat.mjs исходник.html готово.html            библиотеки с CDN остаются ссылками (страница в Claude)
//   node sobrat.mjs исходник.html готово.html --vnutr    и библиотеки внутрь (Playgama, игра без интернета)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { cdn } from './otk.mjs';
const LIB = /https:\/\/(?:cdn\.jsdelivr\.net\/npm|unpkg\.com|cdnjs\.cloudflare\.com\/ajax\/libs)\/[^\s"'`<>()]+\.m?js/g, safe = t => t.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
export function sobrat(src, { vnutr = false } = {}) {
  const dir = path.dirname(path.resolve(src)); let h = fs.readFileSync(src, 'utf8').replace(/<script([^>]*?)\ssrc="(?!https?:|\/\/|data:|blob:)([^"]+)"([^>]*)><\/script>/g, (_, a, f, b) => `<script${a}${b}>\n${safe(fs.readFileSync(path.join(dir, f), 'utf8'))}\n</script>`);
  if (vnutr) h = h.replace(LIB, u => { const c = cdn(u); if (!c) throw Error('не нашёл библиотеку ' + u); const t = c.body.toString('utf8'); if (/\b(?:import|export)\b[^;'"]*?\bfrom\s*['"]\.{0,2}\/?[\w@]/.test(t)) throw Error('библиотека сама зовёт другие файлы, вшить одним куском нельзя: ' + u); return 'data:text/javascript;base64,' + c.body.toString('base64'); });
  return h;
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) { const A = process.argv.slice(2), [a, b] = A.filter(x => !x.startsWith('--')); if (!a || !b) { console.log('node sobrat.mjs исходник.html готово.html [--vnutr]'); process.exit(2); } fs.writeFileSync(b, sobrat(a, { vnutr: A.includes('--vnutr') })); console.log(`✔ ${path.basename(b)}: ${(fs.statSync(b).size / 1024).toFixed(0)} КБ`); }
