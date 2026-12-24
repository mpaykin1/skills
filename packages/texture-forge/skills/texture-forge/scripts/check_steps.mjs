// Проверка ступеней без браузера: телефон отказывает на заданных ступенях, остальные обязаны включиться. node scripts/check_steps.mjs
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
globalThis.document = { hidden: false };
const gpuSteps = new Function(fs.readFileSync(fileURLToPath(new URL('../assets/gpu-steps.js', import.meta.url)), 'utf8') + ';return gpuSteps')();
const ORDER = [1, 2, 4, 8, 16]; let bad = 0; const ok = (v, t) => { console.log(v ? 'OK  ' : 'FAIL', t); if (!v) bad = 1; };
function phone(broken, die) { let store = null, mask = 0, losses = 0, runs = 0, first = null, s; const mk = () => { runs++; s = gpuSteps({ order: ORDER, save: o => store = JSON.stringify(o), load: () => store && JSON.parse(store), apply: m => mask = m }); s.boot(); first ??= mask; }; mk();
  const gl = { readPixels() {}, isContextLost: () => false };
  for (let i = 0; i < 6000; i++) { if (mask & broken) { if (die) mk(); else { losses++; s.lost(); } if (losses > 50 || runs > 50) break; continue; } s.frame(gl); }
  return { mask, losses, runs, first, again: (mk(), mask) }; }
let r = phone(0); ok(r.first === 0 && r.mask === 31 && r.again === 31, 'сильный телефон: первый кадр лёгкий, потом включено всё, при втором запуске сразу');
r = phone(4 | 16); ok(r.mask === 11 && r.losses === 2, 'отказ на двух ступенях: выключены только они, отказов ровно два');
r = phone(31); ok(r.mask === 0 && r.losses === 5, 'не тянет ничего: мир остаётся на лёгких шейдерах');
r = phone(8, true); ok(r.mask === 23 && r.runs < 6, 'страница погибает на ступени: ступень запрещена, остальные включены');
process.exit(bad);
