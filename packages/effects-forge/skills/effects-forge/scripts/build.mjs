#!/usr/bin/env node
// Сборка одного автономного HTML. node build.mjs <вход.html> <выход.html> [доп-рецепты.js]
// Доп. рецепты: файл вида  export const RECIPES = { имя: {...} };  — можно import { P } из файла recipes.js рядом
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path'; import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), A = resolve(here, '../assets');
const [, , src = resolve(A, 'polygon.html'), out = 'effects.html', extra] = process.argv;
const strip = (s) => s.replace(/^import .*$/gm, '').replace(/^export (const|function|class)/gm, '$1');
const over = strip(readFileSync(resolve(A, 'overlay2d.js'), 'utf8'));
const three = readFileSync(resolve(A, 'vendor/three.iife.js'), 'utf8'), fx = strip(readFileSync(resolve(A, 'fx-forge.js'), 'utf8')), rec = strip(readFileSync(resolve(A, 'recipes.js'), 'utf8'));
const html0 = readFileSync(src, 'utf8'); let add = ''; if (extra) { if (!existsSync(extra)) throw new Error('нет файла ' + extra); add = `;Object.assign(RECIPES,(()=>{${strip(readFileSync(extra, 'utf8'))}\nreturn RECIPES;})());`; }
const code = `${three}\nconst T=__THREE;\n${fx}\n${rec}\n${add}\n${html0.includes('createOverlay') ? over : ''}`.replace(/<\/script/gi, '<\\/script');
let sound = '', sndKB = 0;
if (html0.includes('createSound')) { // записи внутри файла: одна страница работает без интернета
  const F = {}; for (const f of readdirSync(resolve(A, 'sounds'))) if (f.endsWith('.mp3')) F[f.slice(0, -4)] = readFileSync(resolve(A, 'sounds', f)).toString('base64');
  const js = JSON.stringify(F); sndKB = js.length; sound = `\nconst SOUND_FILES=${js};\n` + strip(readFileSync(resolve(A, 'fx-sound.js'), 'utf8')) + '\n' + `const SOUNDS=(()=>{${strip(readFileSync(resolve(A, 'sounds.js'), 'utf8'))}\nreturn SOUNDS;})();`;
}
let html = readFileSync(src, 'utf8'); if (!html.includes('/*__IMPORTS__*/')) throw new Error('в HTML нет метки /*__IMPORTS__*/ внутри <script type="module">');
html = html.replace('/*__IMPORTS__*/', () => code + sound); writeFileSync(out, html);
const kb = (s) => (Buffer.byteLength(s) / 1024).toFixed(1); console.log(`${out}: ${kb(html)} КБ | three ${kb(three)} | движок ${kb(fx)} | рецепты ${kb(rec)}${add ? ' | новые ' + kb(add) : ''}${sndKB ? ' | записи ' + (sndKB / 1024).toFixed(1) : ''}`);
