#!/usr/bin/env node
// ПАМЯТЬ О ПОЛОМКАХ — каждая найденная ошибка становится повторяемым случаем и проверяется в каждом следующем заходе.
//   node cases.mjs игра.html --cases игра.cases.mjs --out случаи [--fixed id1,id2]
// Файл случаев лежит рядом с игрой, образец: assets/cases.sample.mjs. Рядом сам появится игра.cases.json — журнал.
// Состояния: open → fixed (заявлено, --fixed) → verified (2 чистых прогона подряд с разным зерном) ; снова упало → open, возврат +1.
// Итог случая: PASS · FAIL · BLOCKED (до места не дошли — это НЕ пройдено) · NOT-ASKED (случай исчез из файла).
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
import { playwright, serve, CLOCK, advance } from './lib.mjs';
const A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf(n); return i < 0 ? d : A[i + 1]; }, target = A[0], file = opt('--cases');
if (!target || !file) { console.error('node cases.mjs <игра> --cases <файл.cases.mjs> [--out папка] [--fixed id,id]'); process.exit(2); }
const out = opt('--out', 'cases-out'), book = file.replace(/\.mjs$/, '.json'), J = fs.existsSync(book) ? JSON.parse(fs.readFileSync(book, 'utf8')) : {}, fixed = new Set((opt('--fixed', '') || '').split(',').filter(Boolean)); fs.mkdirSync(out, { recursive: true });
const cases = (await import(pathToFileURL(path.resolve(file)).href)).default, ids = cases.map(c => c.id); if (new Set(ids).size !== ids.length) { console.error('Повторяется id случая'); process.exit(2); }
for (const id of fixed) if (!ids.includes(id)) { console.error('Нет случая ' + id); process.exit(2); }
const seedInit = s0 => { let s = s0 >>> 0; Math.random = () => { s = (s + 0x6D2B79F5) | 0; let r = Math.imul(s ^ (s >>> 15), 1 | s); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; };
const srv = await serve(target), chrome = await playwright().chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] }); let bad = 0;
for (const c of cases) {
  const runs = [];
  for (const seed of [7, 1907]) {
    const ctx = await chrome.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'ru-RU', ...c.device }); await ctx.addInitScript(c.clock ? CLOCK : seedInit, seed); const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(String(e).slice(0, 160)));
    let n = 0, r = { outcome: 'PASS' }; const shot = async () => { const f = path.join(out, `${c.id}-${seed}-${++n}.png`); await page.screenshot({ path: f }).catch(() => {}); return f; };
    // reach — дошли ли до места; expect — что игрок обязан увидеть. Ждём результат, а не паузу, и сохраняем снимок до и после.
    // clock: true у случая — свои часы: минуты игры проходят быстро и одинаково на любом компьютере. pass(мс) двигает время игры.
    const pass = (ms, fps = 30) => c.clock ? advance(page, ms, fps) : page.waitForTimeout(ms);
    const wait = async (fn, ms) => { const t = Date.now(); let v, gone = 0; do { v = await fn(); if (v === true) return true; await pass(150); gone += 150; } while ((c.clock ? gone : Date.now() - t) < ms); return v; };
    const reach = async (what, fn, ms = 8000) => { if (await wait(fn, ms) !== true) throw { b: 1, step: what, shot: await shot() }; };
    const expect = async (what, act, fn, ms = 4000) => { const before = await shot(); await act?.(); const v = await wait(fn, ms), after = await shot(); if (v !== true) throw { step: what, saw: v === undefined ? 'этого не произошло' : JSON.stringify(v), before, shot: after }; };
    try { await page.goto(srv.url + (c.query || ''), { waitUntil: 'load', timeout: 60000 }); await pass(1200); await c.run(page, { reach, expect, shot, pass }); if (errs.length) throw { step: 'во время случая ошибка в игре', saw: errs[0] }; }
    catch (e) { r = e.b ? { outcome: 'BLOCKED', step: e.step, shot: e.shot } : { outcome: e.step ? 'FAIL' : 'BLOCKED', step: e.step || 'сбой сценария: ' + String(e.message || e).split('\n')[0], saw: e.saw, before: e.before, shot: e.shot }; }
    runs.push(r); await ctx.close(); if (r.outcome !== 'PASS') break;
  }
  const last = runs.at(-1), h = J[c.id] ||= { state: 'open', back: 0 }, was = h.state; if (fixed.has(c.id)) h.state = 'fixed';
  if (last.outcome === 'FAIL') { if (was !== 'open') h.back++; h.state = 'open'; } else if (last.outcome === 'PASS' && h.state === 'fixed') h.state = 'verified';
  Object.assign(h, { title: c.title, from: c.from, outcome: last.outcome, step: last.step, saw: last.saw, shot: last.shot }); if (last.outcome !== 'PASS') bad++;
  console.log(`${last.outcome.padEnd(9)} ${c.id} [${h.state}${h.back ? ', возвращалась ' + h.back : ''}] ${c.title}${last.step ? `\n          ожидали: ${last.step}${last.saw ? `\n          увидели: ${last.saw}` : ''}\n          снимок: ${last.shot || '—'}` : ''}`);
}
for (const id in J) if (!ids.includes(id)) { J[id].outcome = 'NOT-ASKED'; bad++; console.log(`NOT-ASKED ${id} — случай пропал из файла, вернуть: ${J[id].title}`); }
fs.writeFileSync(book, JSON.stringify(J, null, 1)); await chrome.close(); srv.close(); console.log(`ИТОГ: ${bad ? `FAIL (${bad})` : 'PASS'}, случаев ${cases.length}`); process.exit(bad ? 1 : 0);
