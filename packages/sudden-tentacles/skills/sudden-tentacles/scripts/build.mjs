#!/usr/bin/env node
// Сборка демо: node scripts/build.mjs [выход.html] → один файл, работает без интернета
// Движок частиц, рецепты и Three.js берутся из скила effects-forge этой же библиотеки (или FF=<папка assets>)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path'; import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), A = resolve(here, '../assets');
const FF = process.env.FF || resolve(here, '../../../../effects-forge/skills/effects-forge/assets');
const out = process.argv[2] || resolve(here, '../out/shchupalca.html');
const strip = (s) => s.replace(/^import .*$/gm, '').replace(/^export (const|function|class)/gm, '$1').replace(/^export \{[^}]*\};?$/gm, '');
const rd = (p) => readFileSync(p, 'utf8');
const three = rd(resolve(FF, 'vendor/three.iife.js')), fx = strip(rd(resolve(FF, 'fx-forge.js'))), rec = strip(rd(resolve(FF, 'recipes.js')));
const bank = rd(resolve(A, 'bank/bank.json')), golosa = strip(rd(resolve(A, 'bank/golosa.mjs')));
const mine = ['head.js', 'sound.js', 'tentacle.js', 'world.js', 'places.js', 'main.js'].map((f) => `// ---- ${f}\n` + rd(resolve(A, f))).join('\n');
const skill = `(()=>{'use strict';\n${fx}\n${rec}\nconst SOUND_BANK=${bank};\n${golosa}\n${mine}\n})();`;
const html = rd(resolve(A, 'index.html')).replace('/*__CODE__*/', () => `${three}\n${skill}`.replace(/<\/script/gi, '<\\/script'));
mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, html); writeFileSync(out.replace(/\.html$/, '.skill.js'), skill);
const kb = (s) => (Buffer.byteLength(s) / 1024).toFixed(1);
console.log(`${out}: ${kb(html)} КБ | three ${kb(three)} | Кузница эффектов ${kb(fx + rec)} | банк звуков ${kb(bank)} | щупальца ${kb(mine)}`);
