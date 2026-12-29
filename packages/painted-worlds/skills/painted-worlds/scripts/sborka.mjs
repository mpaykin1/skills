#!/usr/bin/env node
/* Сборка: склеивает движок и страницу в один файл.
   node sborka.mjs движок [куда.js]            — assets/src/*.js → один файл движка
   node sborka.mjs страница шаблон.html куда.html [ещё.js …] — движок + свои скрипты внутрь шаблона (место: <!--ДВИЖОК-->)
   С ключом --vnutr библиотеки с CDN вшиваются внутрь: страница работает без интернета (Playgama, телефон в дороге).
   Сжатие делает esbuild, если он есть; без него файл просто больше. */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), src = path.join(here, '../assets/src'), [cmd, ...a] = process.argv.slice(2);
export const dvizhok = () => fs.readdirSync(src).filter(f => /^\d.*\.js$/.test(f)).sort().map(f => fs.readFileSync(path.join(src, f), 'utf8')).join('\n');
const min = async s => { for (const r of [path.join(process.cwd(), 'x.js'), path.join(here, 'x.js'), '/tmp/otk-node/x.js']) try { const e = createRequire(r)('esbuild'); return (await e.transform(s, { minify: true, charset: 'utf8', target: 'es2020', legalComments: 'none' })).code; } catch (e) { if (!/Cannot find module/.test(String(e))) throw e; } return s; };
const glavnyy = process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (!glavnyy) { /* взяли как библиотеку */ }
else if (cmd === 'движок') { const out = a[0] || path.join(here, '../assets/painted-strokes.js'); fs.writeFileSync(out, dvizhok()); console.log('движок →', out, (fs.statSync(out).size / 1024).toFixed(0) + ' КБ'); }
else if (cmd === 'страница') {
  /* лента «ЧЕРНОВИК» вшивается всегда; снять её может только ОТК, вложив паспорт */
  const vn = a.includes('--vnutr'), [t, out, ...js] = a.filter(x => x !== '--vnutr'), code = await min(dvizhok() + '\n' + js.map(f => fs.readFileSync(f, 'utf8')).join('\n')), safe = c => c.replace(/<\/script/gi, '<\\/script').trim();
  let h = fs.readFileSync(t, 'utf8'); if (vn) { const { cdn } = await import('./otk.mjs'); h = h.replace(/<script src="(https:[^"]+)"><\/script>/g, (_, u) => { const c = cdn(u); if (!c) throw Error('не нашёл библиотеку ' + u); return `<script>${safe(c.body.toString('utf8'))}</script>`; }); }
  const lenta = await min(fs.readFileSync(path.join(here, '../assets/lenta.js'), 'utf8')); if (!h.includes('<!--ДВИЖОК-->')) throw Error('в шаблоне нет <!--ДВИЖОК-->');
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, h.replace('<!--ДВИЖОК-->', () => `<script>/* PaintedStrokes 2.0 · MIT */${safe(code)}</script>\n<script>${safe(lenta)}</script>`)); console.log('страница →', out, (fs.statSync(out).size / 1024).toFixed(0) + ' КБ');
}
else console.log('node sborka.mjs движок [куда.js]\nnode sborka.mjs страница шаблон.html куда.html [ещё.js …]');
