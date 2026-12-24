#!/usr/bin/env node
// ДОКТОР ИГР — один запуск: ошибки + тормоза + экран + звук + второй заход. Ничего в игре не меняет.
//   node doctor.mjs игра.html --out отчёт/                      первый осмотр (замер «было»)
//   node doctor.mjs новая.html --out отчёт2/ --baseline отчёт/report.json,отчёт-2/report.json   после правки: «стало» против «было»
// Ключи: --start "#play" кнопка старта · --seconds 15 · --soak 180 долгий прогон на утечки · --scenario мой.mjs
//        --no-webkit · --quick (только ошибки и нагрузка) · --seed 7
// Код выхода: 0 = PASS, 1 = есть FAIL, 2 = игру не удалось проверить.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';
import { playwright, serve, PROBE, BUSY, startGame, play, cap } from './lib.mjs';

const A = process.argv.slice(2), opt = (n, d = null) => { const i = A.indexOf(n); return i < 0 ? d : A[i + 1]; }, has = n => A.includes(n);
const target = A[0]; if (!target || target.startsWith('--')) { console.error('node doctor.mjs <игра.html|папка|https://…> [--out папка] [--baseline report.json]'); process.exit(2); }
const out = opt('--out', 'doctor-out'), secs = +opt('--seconds', 15), soak = +opt('--soak', 0), seed = +opt('--seed', 7), startSel = opt('--start'), quick = has('--quick');
fs.mkdirSync(out, { recursive: true });
// Замер «было» лучше снять дважды и дать через запятую: берётся худшее значение, и обычный разброс не примут за ухудшение.
const base = opt('--baseline') ? opt('--baseline').split(',').map(f => JSON.parse(fs.readFileSync(f, 'utf8'))).reduce((a, b) => { for (const k in b.metrics) if (typeof b.metrics[k] === 'number' && !(a.metrics[k] >= b.metrics[k])) a.metrics[k] = b.metrics[k]; return a; }) : null;
const scenario = opt('--scenario') ? (await import(pathToFileURL(path.resolve(opt('--scenario'))).href)).default : null;

// Лимиты телефона — правило владельца «ТЕЛЕФОН БЕЗ ТОРМОЗОВ». Не ослаблять.
const LIM = { lights: 4, offLights: 0, scenePasses: 1, draws: 150, triangles: 150000, bufferKB: 64, textureKB: 128, cpuPixelOps: 0 };
const NAME = { lights: 'Ламп в сцене', offLights: 'Выключенных ламп', scenePasses: 'Сцена рисуется раз за кадр', draws: 'Отрисовок за кадр', triangles: 'Треугольников за кадр', bufferKB: 'Геометрии за кадр, КБ', textureKB: 'Текстур за кадр, КБ', cpuPixelOps: 'Пикселей процессором за кадр' };
const F = []; const add = (level, id, text, fix = '') => { F.push({ level, id, text, fix }); };

// ── 1. Чтение кода ────────────────────────────────────────────────
const srv = await serve(target);
let bytes = 0;
if (srv.local) {
  const src = fs.readFileSync(srv.local, 'utf8'); bytes = fs.statSync(srv.local).size;
  const line = i => src.slice(0, i).split('\n').length;
  let all = '';
  for (const m of src.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const type = (m[1].match(/type\s*=\s*["']?([^"'\s>]+)/i) || [])[1] || '';
    if (/\bsrc\s*=/i.test(m[1])) { const u = (m[1].match(/src\s*=\s*["']?([^"'\s>]+)/i) || [])[1]; const f = u && !/^(https?:|\/\/|data:)/.test(u) && path.join(path.dirname(srv.local), u.split('?')[0]); if (f && fs.existsSync(f) && !/three|bridge|vendor|\.min\./i.test(f)) all += '\n' + fs.readFileSync(f, 'utf8'); continue; }
    if (type && !/javascript|module/i.test(type)) continue;
    all += '\n' + m[2];
    if (!/module/i.test(type)) { try { new vm.Script(m[2], { filename: 'x' }); } catch (e) { const l = +((e.stack || '').match(/^x:(\d+)/) || [])[1] || 1; add('FAIL', 'syntax', `Ошибка синтаксиса, строка ${line(m.index) + l - 1}: ${e.message}`, 'errors'); } }
  }
  const hint = (re, id, text, fix, inv = false) => { const ok = re.test(all); if (ok !== inv) add('HINT', id, text, fix); };
  if (all.length > 2000) {
    hint(/shadowMap\s*\.\s*enabled\s*=\s*(true|!0)/, 'shadow-code', 'В коде включены тени в реальном времени', 'gpu-shadows');
    hint(/preserveDrawingBuffer\s*:\s*(true|!0)/, 'preserve', 'preserveDrawingBuffer:true замедляет телефон', 'gpu-pixels');
    hint(/visibilitychange|document\.hidden/, 'hidden', 'Нет паузы при свёрнутой вкладке', 'loop-hidden', true);
    if (/PointerEvent|pointerdown/.test(all)) hint(/pointercancel|lostpointercapture/, 'pointercancel', 'Нет сброса при pointercancel: джойстик может залипнуть', 'input-cancel', true);
    if (/AudioContext/.test(all)) hint(/\.resume\s*\(/, 'audio-resume', 'Звук не будится через resume(): на iPhone будет тишина', 'audio-iphone', true);
    if (/getContext\(\s*["'`](webgl|experimental)|WebGLRenderer/.test(all)) hint(/webglcontextlost/, 'context-lost', 'Нет обработки потери видеокарты (webglcontextlost)', 'gpu-lost', true);
    if (/devicePixelRatio/.test(all)) hint(/min\s*\([^)]*devicePixelRatio|devicePixelRatio[^;]{0,40}(,|>|\?)\s*[\d.]/, 'dpr', 'Чёткость экрана (devicePixelRatio) не ограничена', 'gpu-pixels', true);
    hint(/\b(frame|frames|tick|ticks)\s*(\+\+|\+=\s*1\b)/, 'frame-count', 'Есть счётчик кадров: проверить, что скорость игры не зависит от FPS', 'loop-dt');
  }
}

// ── 2. Браузеры ───────────────────────────────────────────────────
const pw = playwright();
const chrome = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--enable-precise-memory-info'] });
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const origin = new URL(srv.url).origin;
function watch(page, log) {
  page.on('pageerror', e => log.err.push(String(e.stack || e).split('\n').slice(0, 2).join(' ')));
  page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) log.con.push(m.text().slice(0, 220)); });
  page.on('request', r => { const u = r.url(); if (/^https?:/.test(u) && new URL(u).origin !== origin) log.ext.add(new URL(u).host); });
  page.on('response', r => { if (r.status() >= 400) log.bad.add(r.status() + ' ' + r.url().slice(0, 120)); });
  page.on('crash', () => log.err.push('ВКЛАДКА УПАЛА (crash)')); page.on('dialog', d => d.dismiss().catch(() => {}));
}
const newLog = () => ({ err: [], con: [], ext: new Set(), bad: new Set() });
const ask = (page, fn, arg, ms = 8000) => Promise.race([page.evaluate(fn, arg).catch(() => undefined), new Promise(r => setTimeout(() => r('__hang'), ms))]);
async function open(browser, ctxOpt, { busy = false, probe = true } = {}) {
  const ctx = await browser.newContext(ctxOpt), log = newLog();
  if (probe) await ctx.addInitScript(PROBE, seed); if (busy) await ctx.addInitScript(BUSY);
  const page = await ctx.newPage(); watch(page, log);
  const t0 = Date.now(); let loaded = true;
  await page.goto(srv.url, { waitUntil: 'load', timeout: 60000 }).catch(e => { loaded = false; log.err.push('Не открылась: ' + e.message.split('\n')[0]); });
  return { ctx, page, log, loaded, loadMs: Date.now() - t0 };
}
// Снимок «не пустой»: считаем разные цвета прямо в чистой вкладке.
const judge = await (await chrome.newContext()).newPage();
async function shot(page, name) {
  const file = path.join(out, name + '.png'); const b = await page.screenshot({ timeout: 20000 }).catch(() => null); if (!b) return null;
  fs.writeFileSync(file, b);
  const colors = await judge.evaluate(async d => { const i = new Image(); i.src = d; await i.decode(); const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 64, 64); const p = x.getImageData(0, 0, 64, 64).data, s = new Set(); for (let k = 0; k < p.length; k += 4) s.add((p[k] >> 3) << 10 | (p[k + 1] >> 3) << 5 | p[k + 2] >> 3); return s.size; }, 'data:image/png;base64,' + b.toString('base64'));
  return { file, colors, b };
}
const pct = (a, q) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * q))]; };
const uniq = a => [...new Set(a)];

// ── 3. Телефон: игра, нагрузка, зависания ─────────────────────────
console.log('Телефон 390×844: загрузка и игра…');
const M = { bytes }; const P = await open(chrome, PHONE); const cdp = await P.ctx.newCDPSession(P.page);
if (!P.loaded) { console.error(P.log.err.join('\n')); await chrome.close(); srv.close(); process.exit(2); }
M.loadMs = P.loadMs;
await P.page.waitForTimeout(2500);
await shot(P.page, '01-start');
if (scenario?.start) await scenario.start(P.page, cdp); else await startGame(P.page, startSel);
await P.page.waitForTimeout(1500);
const s1 = await shot(P.page, '02-game');
const vis = await ask(P.page, () => { const r = document.querySelector('canvas')?.getBoundingClientRect(); return { sx: scrollX, sy: scrollY, r: r && [r.x, r.y, r.width, r.height].map(Math.round) }; });
const target_ = async (fn, a) => { for (const f of P.page.frames()) { const r = await Promise.race([f.evaluate(fn, a).catch(() => null), new Promise(x => setTimeout(() => x('__hang'), 8000))]); if (r) return r; } return null; };
for (const f of P.page.frames()) await f.evaluate(() => { const S = window.__doc; if (S) { S.frames.length = S.gaps.length = 0; S.compiled = 0; S.armed = true; } }).catch(() => {});
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
let stuck = null, wantPause = false; // если игра зациклится, отладчик покажет строку
const files = new Map(); cdp.on('Debugger.scriptParsed', e => files.set(e.scriptId, e.url));
cdp.on('Debugger.paused', e => { if (wantPause) stuck = e.callFrames.map(f => [f, files.get(f.location.scriptId) || f.url]).filter(x => x[1]).slice(0, 4).map(([f, u]) => `${f.functionName || '(без имени)'} ${u.split('/').pop()}:${f.location.lineNumber + 1}`).join(' ← '); cdp.send('Debugger.resume').catch(() => {}); });
await cdp.send('Debugger.enable');
await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start');
let moved = 0, hang = 0;
const onStep = async () => { const v = await ask(P.page, () => { const r = document.querySelector('canvas')?.getBoundingClientRect(); return { sx: scrollX, sy: scrollY, r: r && [r.x, r.y, r.width, r.height].map(Math.round) }; }); if (v === '__hang') { hang++; return 'hang'; } if (v && vis && vis !== '__hang' && (Math.abs(v.sx) + Math.abs(v.sy) > 1 || JSON.stringify(v.r) !== JSON.stringify(vis.r))) moved++; };
const played = scenario?.play ? await cap(scenario.play(P.page, secs, cdp), secs * 1000 + 60000) : await play(P.page, secs, { cdp, onStep });
if ((played === 'hang' || played === '__hang') && await ask(P.page, () => 1) === '__hang') {
  wantPause = true; await cap(cdp.send('Debugger.pause')); await new Promise(r => setTimeout(r, 1500));
  add('FAIL', 'freeze', `Игра зависла намертво${stuck ? '. Застряла здесь: ' + stuck : ''}`, 'freeze');
  for (const e of [...new Set(P.log.err)].slice(0, 6)) add('FAIL', 'error', 'Телефон: ' + e, 'errors');
  finish();
}
const profile = (await cap(cdp.send('Profiler.stop'), 20000, null))?.profile || { nodes: [] }; await cap(cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })); await cap(cdp.send('Debugger.disable'));
const s2 = await shot(P.page, '03-later');
if (hang) add('FAIL', 'freeze', 'Игра не отвечала дольше 8 с, потом очнулась', 'freeze');
let D = []; for (const f of P.page.frames()) { const r = await Promise.race([f.evaluate(() => window.__doc && { frames: window.__doc.frames, gaps: window.__doc.gaps, lights: window.__doc.lights, shadow: window.__doc.shadow, compiled: window.__doc.compiled, lost: window.__doc.lost, snap: window.__doc.snap(), ctx: window.__doc.audio.ctx.map(c => c.state), started: window.__doc.audio.started }).catch(() => null), new Promise(x => setTimeout(() => x(null), 8000))]); if (r && r.frames.length) D.push(r); }
D = D.sort((a, b) => b.frames.reduce((s, x) => s + x.draws + x.c2, 0) - a.frames.reduce((s, x) => s + x.draws + x.c2, 0))[0];
if (!D) add('FAIL', 'no-frames', 'Во время игры не нарисовано ни одного кадра', 'freeze');
else {
  const fr = D.frames.filter(x => x.draws || x.c2), avg = k => fr.length ? fr.reduce((s, x) => s + x[k], 0) / fr.length : 0, med = k => pct(fr.map(x => x[k]), .5);
  const pass = fr.map(x => { const big = Math.max(...x.seg); return x.seg.filter(n => n >= 20 && n >= big * .3).length; });
  Object.assign(M, { frames: fr.length, lights: D.lights, offLights: med('off'), scenePasses: pct(pass, .5), draws: Math.round(avg('draws')), triangles: Math.round(avg('tris')), bufferKB: Math.round(med('buf') / 1024), textureKB: Math.round(med('tex') / 1024), cpuPixelOps: +avg('cpu').toFixed(2), canvasOps: Math.round(avg('c2')), gradients: +avg('grad').toFixed(1), jsMsP50: +pct(fr.map(x => x.js), .5).toFixed(1), jsMsP95: +pct(fr.map(x => x.js), .95).toFixed(1), worstGapMs: Math.round(Math.max(0, ...D.gaps)), shadersInPlay: D.compiled, loops: pct(fr.map(x => x.raf), .5), shadow: D.shadow, ...Object.fromEntries(Object.entries(D.snap).map(([k, v]) => ['live_' + k, v == null ? null : +(+v).toFixed(1)])) });
  if (!fr.length) add('FAIL', 'no-frames', 'Цикл игры идёт, но на экран ничего не рисуется', 'black');
  for (const k in LIM) if (M[k] > LIM[k]) { const old = base?.metrics?.[k]; const debt = old > LIM[k] && M[k] <= old * 1.1; add(debt ? 'OLD' : 'FAIL', k, `${NAME[k]}: ${M[k]} (лимит ${LIM[k]}${old != null ? ', было ' + old : ''})`, { lights: 'gpu-lights', offLights: 'gpu-lights', scenePasses: 'gpu-passes', draws: 'gpu-draws', triangles: 'gpu-draws', bufferKB: 'gpu-upload', textureKB: 'gpu-upload', cpuPixelOps: 'gpu-pixels' }[k]); }
  if (M.shadow) add(base?.metrics?.shadow ? 'OLD' : 'FAIL', 'shadow', 'Тени считаются в реальном времени', 'gpu-shadows');
  if (M.jsMsP95 > 33) add('WARN', 'js', `Код игры занимает ${M.jsMsP95} мс кадра на слабом телефоне (хорошо: до 16, терпимо: до 33)`, 'cpu-hot');
  if (M.worstGapMs > 1000) add('WARN', 'gap', `Самая долгая остановка кадра ${M.worstGapMs} мс`, 'freeze');
  if (M.shadersInPlay > 2) add('WARN', 'shaders', `Шейдеры собираются прямо во время игры: ${M.shadersInPlay} (каждый — рывок)`, 'gpu-warm');
  if (M.gradients > 6) add('WARN', 'grad', `Новых градиентов за кадр: ${M.gradients}`, 'cpu-alloc');
  if (M.loops > 1) add('WARN', 'loops', `Игровых циклов одновременно: ${M.loops}. Больше одного — часто забытый старый цикл после рестарта`, 'loop-double');
  if (D.lost) add('FAIL', 'lost', 'Видеокарта сбросила игру (context lost)', 'gpu-lost');
  if (D.ctx.length && D.ctx.every(s => s !== 'running')) add('WARN', 'audio', `Звук после нажатий не запущен (${D.ctx.join(', ')})`, 'audio-iphone');
  if (D.ctx.length > 1) add('WARN', 'audio-many', `Создано AudioContext: ${D.ctx.length}, нужен один`, 'audio-leak');
}
if (moved) add('FAIL', 'screen-moves', `Экран сдвигался от джойстика (${moved} раз)`, 'screen-lock');
for (const [s, n] of [[s1, 'после старта'], [s2, 'через время']]) if (s && s.colors < 4) add('FAIL', 'black', `Экран ${n} пустой (цветов: ${s.colors})`, 'black');
if (s1 && s2 && s1.b.equals(s2.b)) add('WARN', 'still', 'Картинка не изменилась за всё время игры: бот мог не попасть в саму игру — указать --start или --scenario', 'freeze');

// Кто ест процессор: функция, строка, доля.
{
  const dt = profile.timeDeltas || [], self = new Map(), by = new Map(profile.nodes.map(n => [n.id, n])); let total = 0;
  profile.samples?.forEach((id, i) => { const c = by.get(id)?.callFrame; if (!c || /^\((idle|program|root)\)$/.test(c.functionName)) return; const t = dt[i] / 1000; total += t; const k = `${c.functionName || '(без имени)'} — ${c.url.split('/').pop() || 'встроенная'}:${c.lineNumber + 1}`; self.set(k, (self.get(k) || 0) + t); });
  M.top = [...self].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => ({ where: k, share: +(100 * v / (total || 1)).toFixed(1) }));
}
if (P.log.ext.size) add('FAIL', 'external', 'Игра берёт файлы из интернета: ' + [...P.log.ext].join(', '), 'offline');
if (P.log.bad.size) add('FAIL', '404', 'Не загрузились файлы: ' + [...P.log.bad].slice(0, 5).join('; '), 'offline');

// ── 4. Свёрнутая вкладка и долгий прогон ──────────────────────────
if (!quick) {
  const h = await ask(P.page, async () => {
    const S = window.__doc; if (!S) return null; const set = v => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v ? 'hidden' : 'visible' }); document.dispatchEvent(new Event('visibilitychange')); };
    set(true); await new Promise(r => setTimeout(r, 900)); const r = S.audio.ctx.map(c => c.state); set(false); await new Promise(r => setTimeout(r, 500)); return { hidden: r, back: S.audio.ctx.map(c => c.state) };
  });
  if (h && h !== '__hang' && h.hidden.includes('running')) add('WARN', 'hidden-sound', 'В свёрнутой вкладке звук не останавливается', 'loop-hidden');
  if (soak) {
    console.log(`Долгий прогон ${soak} с…`); const S = [];
    for (let i = 0; i < Math.max(4, Math.round(soak / 15)); i++) { await play(P.page, 15, { cdp }); await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); const x = await target_(() => window.__doc && window.__doc.snap()); if (x && x !== '__hang') S.push(x); }
    M.soak = S; const half = S.length >> 1;
    for (const [k, n, min] of [['heap', 'Память, МБ', 8], ['voices', 'Звуковые голоса', 12], ['tex', 'Текстуры', 12], ['buf', 'Буферы геометрии', 40], ['prog', 'Шейдеры', 6], ['dom', 'Элементы страницы', 60]]) {
      const m = a => a.reduce((s, x) => s + (x[k] || 0), 0) / (a.length || 1), a = m(S.slice(1, half + 1)), b = m(S.slice(half)), z = S.at(-1)?.[k] || 0;
      if (b - a > min && b > a * 1.2 && z >= b * .95) add('FAIL', 'leak-' + k, `Растёт со временем — ${n}: ${a.toFixed(0)} → ${z.toFixed(0)}`, k === 'voices' ? 'audio-leak' : 'leak');
    }
  }
}
const gather = (log, where) => { for (const e of uniq(log.err).slice(0, 6)) add('FAIL', 'error', `${where}: ${e}`, 'errors'); for (const e of uniq(log.con).slice(0, 4)) add('WARN', 'console', `${where}: ${e}`, 'errors'); };

// ── 5. Второй заход, все формы экрана, занятые имена, iPhone ──────
if (!quick) {
  console.log('Второй заход вернувшегося игрока…');
  const n = P.log.err.length; await P.page.reload({ waitUntil: 'load', timeout: 60000 }).catch(() => {}); await P.page.waitForTimeout(2000);
  if (scenario?.start) await scenario.start(P.page, cdp).catch(() => {}); else await startGame(P.page, startSel);
  await play(P.page, 8, { cdp }); const again = P.log.err.splice(n); gather(P.log, 'Телефон'); gather({ err: again.filter(e => !P.log.err.includes(e)), con: [] }, 'Второй заход');
} else gather(P.log, 'Телефон');
await P.ctx.close();
if (!quick) {
  const VIEW = [['iphone-se', 375, 667, true], ['landscape', 844, 390, true], ['square', 640, 640, true], ['desktop', 1280, 720, false]];
  for (const [name, w, h, mob] of VIEW) {
    console.log(`Экран ${name} ${w}×${h}…`);
    const X = await open(chrome, { viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: mob, hasTouch: mob }, { busy: name === 'desktop' });
    await X.page.waitForTimeout(1500); if (scenario?.start) await scenario.start(X.page, null).catch(() => {}); else await startGame(X.page, startSel);
    await play(X.page, 4); const s = await shot(X.page, 'screen-' + name);
    if (s && s.colors < 4) add('FAIL', 'black', `Пустой экран ${name}`, 'black');
    const ui = await ask(X.page, () => {
      const r = [], W = innerWidth, H = innerHeight; const name = e => (e.innerText || e.getAttribute('aria-label') || e.id || e.className || e.tagName).toString().trim().slice(0, 24);
      if (document.documentElement.scrollWidth > W + 2) r.push(['overflow', 'страница шире экрана на ' + (document.documentElement.scrollWidth - W) + ' px']);
      for (const e of document.querySelectorAll('button,[role=button],[onclick]')) {
        const b = e.getBoundingClientRect(), c = getComputedStyle(e); if (!e.checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) || c.pointerEvents === 'none' || b.width < 4) continue;
        const x = b.x + b.width / 2, y = b.y + b.height / 2;
        let p = e.parentElement, scroll = false; while (p) { if (/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 4) { scroll = true; break; } p = p.parentElement; }
        if (b.left < -2 || b.right > W + 2 || b.top < -2 || b.bottom > H + 2) { if (!scroll) r.push(['cut', `кнопка «${name(e)}» обрезана экраном`]); continue; }
        const t = document.elementFromPoint(x, y); if (t && t !== e && !e.contains(t) && !t.contains(e)) r.push(['covered', `кнопка «${name(e)}» накрыта «${name(t)}»`]);
        else if (navigator.maxTouchPoints && Math.min(b.width, b.height) < 36) r.push(['small', `кнопка «${name(e)}» ${Math.round(b.width)}×${Math.round(b.height)} мала для пальца`]);
      } return r.slice(0, 8);
    });
    if (ui && ui !== '__hang') for (const [k, t] of ui) add('WARN', 'ui-' + k, `${name}: ${t}`, 'screen-fit');
    gather(X.log, name === 'desktop' ? 'Компьютер (имена t, P, g, W, H заняты площадкой)' : name); await X.ctx.close();
  }
  if (!has('--no-webkit')) {
    console.log('iPhone (WebKit)…');
    let wk = null; try { wk = await pw.webkit.launch(); } catch (e) { add('SKIP', 'webkit', 'iPhone-движок WebKit не запустился, на нём НЕ проверено: npx playwright install --with-deps webkit'); }
    if (wk) {
      try {
        const X = await open(wk, pw.devices['iPhone 13'] || PHONE, { busy: true }); await X.page.waitForTimeout(2500);
        if (scenario?.start) await scenario.start(X.page, null).catch(() => {}); else await startGame(X.page, startSel);
        await play(X.page, 8); const s = await shot(X.page, 'iphone-webkit'); if (s && s.colors < 4) add('FAIL', 'black', 'На iPhone (WebKit) экран пустой', 'black');
        gather(X.log, 'iPhone WebKit, имена заняты'); M.webkit = true;
      } catch (e) { add('SKIP', 'webkit', 'Проверка на WebKit оборвалась: ' + e.message.split('\n')[0]); }
      await wk.close().catch(() => {});
    }
  }
}
await blackout();
await chrome.close(); srv.close();
finish();

// ── 5б. Телефон отобрал видеокарту: картинка обязана вернуться сама ─
// Работающие кнопки не доказывают, что игра видна, поэтому на снимке остаются только холсты. restoreContext() не вызывается: на телефоне его может не быть.
async function blackout() {
  if (!P.loaded || !(M.draws > 0)) return;
  console.log('Отбираем видеокарту: вернётся ли картинка…');
  const ctx = await chrome.newContext(PHONE), log = newLog();
  await ctx.addInitScript(() => { const L = window.__gls = [], o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { const g = o.call(this, k, ...a); if (g && /webgl/.test(k) && !L.some(x => x.g === g)) L.push({ g, x: g.getExtension('WEBGL_lose_context') }); return g; }; window.__fs = 0; const P = WebGL2RenderingContext.prototype, ss = P.shaderSource; P.shaderSource = function (s, t) { if (!/SHADER_TYPE Mesh/.test(t) && t.length > __fs) __fs = t.length; return ss.call(this, s, t); }; });
  const page = await ctx.newPage(); watch(page, log);
  try {
    await page.goto(srv.url, { waitUntil: 'load', timeout: 60000 }); await page.waitForTimeout(2500);
    if (scenario?.start) await scenario.start(page, null).catch(() => {}); else await startGame(page, startSel);
    await page.waitForTimeout(1500);
    const css = 'body *:not(canvas):not(:has(canvas)){visibility:hidden!important}';
    const look = async name => {
      const tags = []; for (const f of page.frames()) tags.push(await f.addStyleTag({ content: css }).catch(() => null));
      const b = await page.screenshot({ timeout: 20000 }); for (const t of tags) if (t) await t.evaluate(e => e.remove()).catch(() => {});
      if (name) fs.writeFileSync(path.join(out, name + '.png'), b);
      return judge.evaluate(async d => { const i = new Image(); i.src = d; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 64, 64); const p = x.getImageData(0, 0, 64, 64).data; let s = 0, q = 0; for (let k = 0; k < p.length; k += 4) { const l = p[k] * .3 + p[k + 1] * .6 + p[k + 2] * .1; s += l; q += l * l; } s /= 4096; return Math.sqrt(Math.max(0, q / 4096 - s * s)); }, 'data:image/png;base64,' + b.toString('base64'));
    };
    const was = await look(); if (was < 1) { add('SKIP', 'blackout', 'Возврат картинки не проверен: до потери экран был почти одноцветным, дать --start или --scenario', 'gpu-lost'); return; }
    for (let i = 1; i <= 2; i++) {
      let n = 0; for (const f of page.frames()) n += await f.evaluate(() => { let n = 0; for (const { g, x } of window.__gls || []) if (x && g.canvas.isConnected && !g.isContextLost()) { x.loseContext(); n++; } return n; }).catch(() => 0);
      if (!n) { add('SKIP', 'blackout', 'Возврат картинки не проверен: видеокарту не удалось отобрать', 'gpu-lost'); return; }
      let now = 0; for (let k = 0; k < 7; k++) { await page.waitForTimeout(1000); now = await look('blackout-' + i).catch(() => 0); if (k >= 2 && now >= Math.max(.7, was * .2)) break; }
      if (now < Math.max(.7, was * .2)) { add('FAIL', 'blackout', `Телефон отобрал видеокарту (${i}-й раз), и картинка не вернулась: кнопки есть, игры не видно`, 'gpu-lost'); return; }
    }
    for (const e of uniq(log.err).slice(0, 3)) add('FAIL', 'error', 'После потери видеокарты: ' + e, 'errors');
    M.blackout = 'ok';
    const fs1 = Math.max(0, ...await Promise.all(page.frames().map(f => f.evaluate(() => window.__fs || 0).catch(() => 0))));
    M.shaderChars = fs1; if (fs1 > 14000) add('WARN', 'heavy-shader', `Самый длинный шейдер ${fs1} знаков: iPhone может отказать на нём снова и снова. Первый кадр рисовать лёгким, тяжёлое включать ступенями`, 'gpu-steps');
  } catch (e) { add('SKIP', 'blackout', 'Проверка возврата картинки оборвалась: ' + e.message.split('\n')[0], 'gpu-lost'); } finally { await ctx.close().catch(() => {}); }
}

// ── 6. Сравнение «было → стало» и итог ────────────────────────────
function finish() {
if (base && M.frames) {
  const b = base.metrics, slack = { draws: 5, triangles: 2000, bufferKB: 8, textureKB: 16, canvasOps: 20, jsMsP50: 1.5, jsMsP95: 4, live_heap: 15, live_tex: 4, live_buf: 20 };
  for (const k in slack) if (b[k] != null && M[k] != null && M[k] > b[k] * (k.startsWith('js') ? 1.25 : 1.1) && M[k] - b[k] > slack[k] && !F.some(f => f.id === k)) add('FAIL', 'worse-' + k, `Стало хуже, ${k}: ${b[k]} → ${M[k]}`, 'compare');
  if (b.frames && M.frames && b.canvasOps + b.draws > 10 && (M.canvasOps + M.draws) < (b.canvasOps + b.draws) * .4) add('WARN', 'lost-content', `Рисуется намного меньше прежнего (${b.canvasOps + b.draws} → ${M.canvasOps + M.draws}): сравнить снимки, не пропало ли что-то`, 'compare');
}
const seen = new Set(), L = F.filter(f => { const k = f.level + f.id + f.text.replace(/^[^:]*: /, ''); return !seen.has(k) && seen.add(k); });
const bad = L.filter(f => f.level === 'FAIL').length;
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify({ target, verdict: bad ? 'FAIL' : 'PASS', metrics: M, findings: L }, null, 1));
console.log(`\n═══ ДОКТОР ИГР: ${target}`);
for (const lv of ['FAIL', 'OLD', 'WARN', 'SKIP', 'HINT']) for (const f of L.filter(x => x.level === lv)) console.log(`${lv.padEnd(5)}${f.text}${f.fix ? `   → recipes.md#${f.fix}` : ''}`);
const row = (k, n) => M[k] != null && console.log(`  ${n}: ${base ? (base.metrics[k] ?? '—') + ' → ' : ''}${M[k]}`);
console.log('Цифры:'); for (const [k, n] of [['bytes', 'размер файла, байт'], ['draws', 'отрисовок WebGL'], ['triangles', 'треугольников'], ['canvasOps', 'операций Canvas 2D'], ['bufferKB', 'геометрии за кадр, КБ'], ['textureKB', 'текстур за кадр, КБ'], ['jsMsP50', 'код игры, мс обычно (процессор ×4 медленнее)'], ['jsMsP95', 'код игры, мс в тяжёлых кадрах'], ['shadersInPlay', 'шейдеров собрано во время игры'], ['live_heap', 'память, МБ'], ['live_voices', 'звуковых голосов']]) row(k, n);
if (M.top?.length) { console.log('Кто ест процессор:'); for (const t of M.top.slice(0, 8)) console.log(`  ${String(t.share).padStart(5)}%  ${t.where}`); }
console.log(`Снимки и report.json: ${out}/ (снимки посмотреть глазами)\nИТОГ: ${bad ? `FAIL (${bad})` : 'PASS'}`);
process.exit(bad ? 1 : 0);
}
