#!/usr/bin/env node
// Собрать страницу в один файл: соседние <script src="…"> вшиваются внутрь, библиотеки с CDN остаются ссылками.
//   node sobrat.mjs исходник.html готово.html
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
export function sobrat(src) { const dir = path.dirname(path.resolve(src)); return fs.readFileSync(src, 'utf8').replace(/<script([^>]*?)\ssrc="(?!https?:|\/\/|data:|blob:)([^"]+)"([^>]*)><\/script>/g, (_, a, f, b) => `<script${a}${b}>\n${fs.readFileSync(path.join(dir, f), 'utf8').replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')}\n</script>`); }
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) { const [a, b] = process.argv.slice(2); if (!a || !b) { console.log('node sobrat.mjs исходник.html готово.html'); process.exit(2); } fs.writeFileSync(b, sobrat(a)); console.log(`✔ ${path.basename(b)}: ${(fs.statSync(b).size / 1024).toFixed(0)} КБ`); }
