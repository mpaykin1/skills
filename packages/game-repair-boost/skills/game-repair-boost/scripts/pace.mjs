#!/usr/bin/env node
// СКОРОСТЬ НА РАЗНЫХ ЭКРАНАХ: одна и та же игра при 30, 60, 144 и 240 кадрах в секунду обязана идти одинаково быстро.
//   node pace.mjs игра.html --state "GAME.hero.x" [--start "#play"] [--seconds 4] [--tolerance 8]
// --state — число, которое само ровно растёт или убывает (путь героя, ярость, таймер). Координата того, кто кружит, не годится. Несколько — через «;». Код выхода 1 — скорость зависит от экрана.
import { playwright, serve, startGame, CLOCK, advance } from './lib.mjs';
const A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf(n); return i < 0 ? d : A[i + 1]; }, target = A[0], state = opt('--state'), sec = +opt('--seconds', 4), tol = +opt('--tolerance', 8);
if (!target || !state) { console.error('node pace.mjs <игра> --state "число" [--start кнопка] [--seconds 4]'); process.exit(2); }
const srv = await serve(target), chrome = await playwright().chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), ex = state.split(';').map(s => s.trim()).filter(Boolean), R = {};
const read = page => page.evaluate(ex => ex.map(e => { try { return +(0, eval)(e); } catch { return NaN; } }), ex);
for (const fps of [30, 60, 144, 240]) {
  const ctx = await chrome.newContext({ viewport: { width: 320, height: 200 }, locale: 'en-US' }); await ctx.addInitScript(CLOCK, 7); const page = await ctx.newPage(); await page.goto(srv.url, { waitUntil: 'load', timeout: 60000 });
  // Разгон у всех одинаковый, 60 кадров: различие только в измеряемом отрезке.
  let going = false; const pump = (async () => { while (!going) { await advance(page, 100, 60).catch(() => {}); await new Promise(r => setTimeout(r, 10)); } })(); await startGame(page, opt('--start')); going = true; await pump; await page.evaluate(() => 0);
  const t = await page.evaluate(() => __clock.now); await advance(page, Math.max(0, 9000 - t), 60); // Скорость — середина по коротким отрезкам: сброс числа или смена этапа боя замер не портит.
  const S = [await read(page)]; for (let i = 0; i < sec * 4; i++) { await advance(page, 250, fps); S.push(await read(page)); }
  R[fps] = ex.map((_, i) => { const d = S.slice(1).map((v, k) => v[i] - S[k][i]).filter(x => isFinite(x) && x !== 0).sort((x, y) => x - y); return d.length < 3 ? NaN : d[d.length >> 1] * 4; }); await ctx.close();
}
await chrome.close(); srv.close(); let bad = 0;
ex.forEach((e, i) => { const base = R[60][i]; if (!isFinite(base) || Math.abs(base) < 1e-9) { bad = Math.max(bad, 1); console.log(`FAIL ${e}: почти не менялось — выбрать другое число или дать --start`); return; } const off = Object.entries(R).map(([f, v]) => [f, Math.round((v[i] / base - 1) * 100)]), ko = off.some(([, p]) => Math.abs(p) > tol); if (ko) bad = 1; console.log(`${ko ? 'FAIL' : 'OK  '} ${e}: ${off.map(([f, p]) => `${f} к/с ${p > 0 ? '+' : ''}${p}%`).join(' · ')}${ko ? '   → recipes.md#loop-dt' : ''}`); });
console.log(`ИТОГ: ${bad ? 'FAIL' : 'PASS'}`); process.exit(bad);
