#!/usr/bin/env node
// ПЛОЩАДКА — правила игровых сайтов, которых нет в докторе. Ошибки, экран, утечки и чёрный экран здесь НЕ повторяются: их смотрит doctor.mjs.
//   node portal.mjs игра.html|папка --out площадка [--basic] [--ru-ok] [--start "#play"] [--gamealia]
//   --basic    первый запуск на CrazyGames: реклама запрещена, сигнал начала игры обязателен
//   --ru-ok    игра только на русском, английский не требуется
//   --lint     ошибки вызовов видеокарты (webgl-lint, MIT) и доступность кнопок (axe-core, MPL-2.0): npm i webgl-lint@1.11.4 axe-core@4.14.1
//   --gamealia ещё и открытый робот Gamealia (MIT, вход не нужен): npm i gamealia-mcp playwright-core
// Источники: docs.crazygames.com/requirements (technical, gameplay), autotest Gamealia. Сверено 29.12.2026; лимиты меняются.
// Код выхода: 0 — обязательное прошло, 1 — есть FAIL.
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module';
import { playwright, serve, startGame, play } from './lib.mjs';
const A = process.argv.slice(2), has = n => A.includes(n), opt = (n, d) => { const i = A.indexOf(n); return i < 0 ? d : A[i + 1]; };
const target = A[0]; if (!target || target.startsWith('--')) { console.error('node portal.mjs <игра.html|папка> [--out папка] [--basic] [--ru-ok] [--gamealia]'); process.exit(2); }
const out = opt('--out', 'portal-out'), basic = has('--basic'), F = []; fs.mkdirSync(out, { recursive: true });
const add = (ok, id, text, fact = '', soft = false) => F.push({ level: ok === null ? 'SKIP' : ok ? 'OK' : soft ? 'WARN' : 'FAIL', id, text, fact: String(fact).slice(0, 300) });

// ── 1. Файлы ──
const isDir = fs.existsSync(target) && fs.statSync(target).isDirectory(), root = isDir ? path.resolve(target) : path.dirname(path.resolve(target));
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const files = isDir ? walk(root) : [path.resolve(target)], html = isDir ? path.join(root, 'index.html') : files[0], MB = 1048576;
if (!fs.existsSync(html)) { console.error('Нет ' + html); process.exit(2); }
const size = files.reduce((s, f) => s + fs.statSync(f).size, 0) / MB, src = fs.readFileSync(html, 'utf8');
const code = src + files.filter(f => /\.m?js$/.test(f) && !/bridge|three|\.min\./i.test(path.basename(f))).map(f => fs.readFileSync(f, 'utf8')).join('\n');
add(size <= 50, 'size', 'Первая загрузка до 50 МБ', size.toFixed(1) + ' МБ'); add(size <= 20, 'size-phone', 'До 20 МБ — для главной страницы на телефоне', size.toFixed(1) + ' МБ', true);
{ const odd = files.map(f => path.relative(root, f)).filter(f => /[^\x00-\x7f]/.test(f)); add(!isDir || !odd.length, 'latin', 'Имена файлов латиницей', odd.slice(0, 3)); }
add(files.length <= 1500, 'files', 'Файлов до 1500', files.length);
add(!/(?:src|href)\s*=\s*["']\/(?!\/)/.test(src), 'paths', 'Пути относительные, не от корня сайта');
add(!/https?:\/\/(localhost|127\.0\.0\.1)/.test(code), 'localhost', 'Нет ссылок на свой компьютер');
add(!/requestFullscreen/.test(code), 'fullscreen', 'Своей кнопки «на весь экран» нет: её даёт площадка', '', true);
const fat = files.filter(f => /\.(png|jpe?g)$/i.test(f) && fs.statSync(f).size > 500 * 1024).map(f => path.basename(f)); add(!fat.length, 'images', 'Нет картинок PNG/JPEG тяжелее 500 КБ', fat.slice(0, 5), true);

// ── 2. Учебный SDK CrazyGames: игра думает, что она на площадке. Свой SDK игры не нужен: Playgama Bridge включает этот режим сам. ──
const SDK = `(()=>{const log=n=>(...a)=>{__pt.msg.push(n)};const ST='__ptsave',rd=()=>JSON.parse(localStorage.getItem(ST)||'{}'),wr=o=>localStorage.setItem(ST,JSON.stringify(o));const ls=[];window.__ptMute=v=>{game.settings.muteAudio=v;ls.forEach(f=>f({...game.settings}))};
const base={settings:{muteAudio:false,disableChat:false},addSettingsChangeListener(f){ls.push(f)},isInstantMultiplayer:false};
const game=new Proxy(base,{get:(t,k)=>k in t?t[k]:log(String(k))});
const user={isUserAccountAvailable:false,getUser:async()=>null,addAuthListener(){},systemInfo:{countryCode:'US',locale:'en-US',device:{type:'desktop'},os:{name:'Windows'},browser:{name:'Chrome'}}};
const ad=new Proxy({},{get:(t,k)=>(a,cb)=>{__pt.msg.push('ad.'+String(k));cb?.adError?.({code:'other'});return Promise.resolve(false)}});
const data={getItem:k=>rd()[k]??null,setItem:(k,v)=>{const o=rd();o[k]=String(v);wr(o);__pt.msg.push('save')},removeItem:k=>{const o=rd();delete o[k];wr(o)},clear(){}};
window.CrazyGames={SDK:{init:async()=>{},environment:'crazygames',game,user,ad,data,banner:new Proxy({},{get:()=>async()=>{}})}}})()`;
const INIT = () => {
  const S = window.__pt = { msg: [], ru: new Set(), dialogs: 0, an: [] };
  // Надпись, которая мелькнула и погасла, тоже считается. Кнопка выбора языка — нет.
  new MutationObserver(L => { for (const m of L) for (const n0 of [m.target, ...m.addedNodes]) { const n = n0.nodeType === 3 ? n0.parentElement : n0, t = n?.textContent || ''; if (n?.closest && !n.closest('head,script,style,#lang,[data-lang]') && !/^(HTML|BODY)$/.test(n.tagName) && n.children.length < 3 && /[а-яё]{3}/i.test(t)) S.ru.add(t.trim().slice(0, 60)); } }).observe(document, { subtree: true, childList: true, characterData: true });
  for (const k of ['alert', 'confirm', 'prompt']) window[k] = () => { S.dialogs++; return null; };
  // Громкость меряем на выходе, а не верим значку.
  const C = window.AudioNode?.prototype, o = C?.connect; if (o) C.connect = function (d, ...a) { if (d === this.context?.destination && !this.__pt) { try { const an = this.context.createAnalyser(); an.fftSize = 2048; o.call(this, an); an.__pt = 1; S.an.push(an); } catch {} } return o.call(this, d, ...a); };
  S.rms = () => Math.max(0, ...S.an.map(n => { if (n.context.state !== 'running') return 0; const b = new Float32Array(n.fftSize); n.getFloatTimeDomainData(b); return Math.sqrt(b.reduce((s, x) => s + x * x, 0) / b.length); }));
};
const LOOK = () => { const small = [], cut = [], W = innerWidth, H = innerHeight; for (const e of document.querySelectorAll('body *')) { if (/^(SCRIPT|STYLE)$/.test(e.tagName) || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue; const t = [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data.trim()).join(' ').trim(); if (!t) continue; const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 11) small.push(`«${t.slice(0, 24)}» ${f}px`); if (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1) cut.push(`«${t.slice(0, 24)}»`); } return { small, cut, sel: getComputedStyle(document.body).userSelect }; };

const srv = await serve(target), chrome = await playwright().chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
// Размеры рамки CrazyGames, которых нет у доктора.
const small = [], cut = [], ru = new Set(); let dialogs = 0, calls = new Set(), started = true, sel = '', loud = 0, muted = null, saved = null, taught = null;
for (const [w, h, touch] of [[800, 450, true], [907, 510, false], [821, 462, false], [1920, 1080, false]]) {
  const ctx = await chrome.newContext({ viewport: { width: w, height: h }, locale: 'en-US', isMobile: touch, hasTouch: touch }); await ctx.addInitScript(INIT);
  await ctx.route('**/sdk.crazygames.com/**', r => r.fulfill({ body: SDK, contentType: 'text/javascript' }));
  const page = await ctx.newPage(); await page.goto(srv.url + '?platform_id=crazy_games', { waitUntil: 'load', timeout: 60000 }); await page.waitForTimeout(3000);
  await startGame(page, opt('--start')); await play(page, 6); await page.waitForTimeout(500); await page.screenshot({ path: path.join(out, `${w}x${h}.png`) });
  const v = await page.evaluate(LOOK), s = await page.evaluate(() => ({ msg: [...__pt.msg], ru: [...__pt.ru], d: __pt.dialogs }));
  if (h === 450) small.push(...v.small); cut.push(...v.cut.map(x => `${w}×${h} ${x}`)); sel = v.sel; s.ru.forEach(x => ru.add(x)); dialogs += s.d; s.msg.forEach(x => calls.add(x)); started &&= s.msg.includes('gameplayStart');
  if (w === 907) { // площадка выключила звук: на выходе обязана быть тишина
    const listen = async sec => { let m = 0; for (let i = 0; i < sec * 5; i++) { if (i % 4 === 0) await page.mouse.click(w / 2, h * .45).catch(() => {}); m = Math.max(m, await page.evaluate(() => __pt.rms())); await page.waitForTimeout(200); } return m; };
    loud = await listen(4); if (await page.evaluate(() => typeof __ptMute === 'function')) { await page.evaluate(() => __ptMute(true)); await page.waitForTimeout(800); muted = await listen(3); }
  }
  if (w === 1920) { // новичок на компьютере, меню не открывал: видит ли он, чем управлять. Надпись или значок с aria-label; нарисованное на холсте бот не прочтёт.
    const p2 = await (await chrome.newContext({ viewport: { width: 1280, height: 720 }, locale: 'en-US' })).newPage(); await p2.goto(srv.url, { waitUntil: 'load', timeout: 60000 }); await p2.waitForTimeout(1500); await startGame(p2, opt('--start'));
    const keys = await p2.evaluate(() => { let s = ''; for (const f of document.scripts) s += f.src ? '' : f.textContent; return s; }) + code; taught = !/keydown/.test(keys) ? 'нет клавиш' : false;
    for (let i = 0; i < 16 && !taught; i++) { taught = await p2.evaluate(() => { for (const e of document.querySelectorAll('body *')) { const t = (e.getAttribute('aria-label') || '') + ' ' + [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.data).join(' '); if (/\bWASD\b|W[ ,/]+A[ ,/]+S[ ,/]+D|arrows?\b|\bspace|\b(tap|click|hold|drag|swipe|press)\b|стрелк|пробел|нажми|коснись|тапни|удержива|зажми/i.test(t) && !/^(SCRIPT|STYLE|TITLE)$/.test(e.tagName) && e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) { const r = e.getBoundingClientRect(); if (r.width && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight) return t.trim().slice(0, 60); } } return false; }); await p2.waitForTimeout(500); }
    await p2.screenshot({ path: path.join(out, 'novichok.png') }); await p2.context().close(); }
  if (w === 821) { // вернувшийся игрок: сохранение обязано прочитаться. Bridge отдаёт уже разобранный объект, и лишний JSON.parse роняет весь запуск
    const read = () => page.evaluate(() => { const o = {}, walk = (v, p) => { if (typeof v === 'string' && /^[{[]/.test(v)) try { v = JSON.parse(v); } catch {} if (v && typeof v === 'object') for (const k in v) walk(v[k], p + '.' + k); else if (typeof v === 'number') o[p] = v; }; walk(localStorage.getItem('__ptsave') || '{}', ''); return o; });
    // Каждому числу сохранения добавляем 5: так видно, прочитала ли игра именно его, даже если бот ничего не заработал.
    await page.waitForTimeout(1500); await page.evaluate(() => { const up = v => typeof v === 'string' && /^[{[]/.test(v) ? (() => { try { return JSON.stringify(up(JSON.parse(v))); } catch { return v; } })() : Array.isArray(v) ? v : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, /day|date|time|ver|seed/i.test(k) ? x : up(x)])) : Number.isInteger(v) && v < 1e6 ? v + 5 : v; const s = localStorage.getItem('__ptsave'); if (s) window.__up = up(s); });
    const up = await page.evaluate(() => window.__up); if (up) { await ctx.addInitScript(s => { if (!sessionStorage.__up) { sessionStorage.__up = 1; localStorage.setItem('__ptsave', s); } }, up);
      const log = []; page.on('console', m => /JSON|SyntaxError/.test(m.text()) && log.push(m.text().replace(/\s+/g, ' ').slice(0, 160))); page.on('pageerror', e => /JSON|SyntaxError/.test(e) && log.push(String(e).slice(0, 160))); await page.evaluate(() => sessionStorage.removeItem('__up')); await page.reload({ waitUntil: 'load' }); const a = await read(); await page.waitForTimeout(3000); await startGame(page, opt('--start')); await play(page, 4); await page.waitForTimeout(1500); const b = await read(), lost = Object.keys(a).filter(k => a[k] > 0 && !(b[k] >= a[k] - 4)); saved = { log, lost: lost.map(k => `${k.slice(1)}: ${a[k]} → ${b[k] ?? 'нет'}`), n: Object.keys(a).length }; } }
  await ctx.close();
}
// ── 2а. Диагностика открытыми инструментами (идея — PR #458, ChatGPT). Находки — WARN: инструмент вмешивается в игру, сначала повторить без него. ──
if (has('--lint')) {
  const find = n => { for (const r of [process.cwd() + '/', import.meta.url]) try { return createRequire(r).resolve(n); } catch {} return null; };
  const lint = find('webgl-lint/webgl-lint.js') || find('webgl-lint'), axe = find('axe-core/axe.min.js');
  if (!lint) add(null, 'gl-lint', 'webgl-lint не установлен, вызовы видеокарты НЕ проверены'); else {
    const page = await (await chrome.newContext({ viewport: { width: 960, height: 540 } })).newPage(), errs = new Set(); page.on('pageerror', e => errs.add(String(e.message || e).replace(/\s+/g, ' ').slice(0, 200))); page.on('console', m => m.type() === 'error' && /webgl|gl\.|uniform|attrib/i.test(m.text()) && errs.add(m.text().replace(/\s+/g, ' ').slice(0, 200)));
    await page.addInitScript(() => { const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { const g = o.call(this, k, ...a); if (g && /webgl/.test(k)) { window.__gl = g; Promise.resolve().then(() => { window.__lint ||= !!g.getExtension('GMAN_debug_helper'); }); } return g; }; }); await page.addInitScript({ path: lint });
    await page.goto(srv.url, { waitUntil: 'load', timeout: 60000 }); await page.waitForTimeout(2000); await startGame(page, opt('--start')); await play(page, 6);
    if (!await page.evaluate(() => !!window.__gl)) add(null, 'gl-lint', 'WebGL в игре нет, проверять нечего'); else if (!await page.evaluate(() => window.__lint) /* сам отключается после 1000 отрисовок, поэтому отметка ставится сразу */) add(null, 'gl-lint', 'webgl-lint не подключился, НЕ проверено'); else add(!errs.size, 'gl-lint', 'Нет неверных вызовов видеокарты', [...errs].slice(0, 3).join(' | '), true);
    await page.context().close();
  }
  if (!axe) add(null, 'access', 'axe-core не установлен, доступность НЕ проверена'); else {
    const page = await (await chrome.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage(), seen = new Map(), run = async () => { await page.addScriptTag({ path: axe }); for (const v of await page.evaluate(async () => (await axe.run()).violations.filter(v => /serious|critical/.test(v.impact)).map(v => [v.id, v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(', ')]))) seen.set(v[0], v[1]); };
    await page.goto(srv.url, { waitUntil: 'load', timeout: 60000 }); await page.waitForTimeout(2000); try { await run(); await startGame(page, opt('--start')); await run(); add(!seen.size, 'access', 'Кнопки и надписи доступны (контраст, имена кнопок)', [...seen].map(x => x.join(': ')).slice(0, 4).join(' | '), true); } catch (e) { add(null, 'access', 'Доступность НЕ проверена: ' + String(e.message).split('\n')[0]); }
    await page.context().close();
  }
}
await chrome.close(); srv.close();
if (!has('--ru-ok')) add(!ru.size, 'english', 'В английской версии нет русских надписей, даже мелькнувших', [...ru].slice(0, 5).join(' | '));
add(!small.length, 'text-size', 'Текст не мельче 11 px в рамке 800×450', [...new Set(small)].slice(0, 5).join(', '));
add(!cut.length, 'text-cut', 'Надписи не выходят за рамку площадки', [...new Set(cut)].slice(0, 5).join(', '));
add(!dialogs, 'dialogs', 'Нет окон alert / confirm / prompt', dialogs);
add(sel === 'none', 'select', 'Текст страницы не выделяется пальцем (user-select: none)', sel, true);
add(started, 'gameplay-start', 'Игра сообщает площадке, что бой начался', [...calls].filter(x => !/^ad\./.test(x)).join(', '), !basic);
if (basic) add(![...calls].some(x => /^ad\./.test(x)), 'no-ads', 'На первом запуске рекламы нет', [...calls].filter(x => /^ad\./.test(x)).join(', '));
add(!!taught, 'controls', 'Новичок на компьютере видит управление без меню', taught || 'за 8 секунд ни одной подсказки; если она нарисована на холсте — проверить novichok.png глазами');
if (!saved?.n) add(null, 'saves', 'Возвращение игрока: игра ничего не сохранила через площадку, НЕ проверено'); else add(!saved.log.length && saved.lost.length * 2 < saved.n /* отметку вроде «играл = 1» игра вправе ставить заново */, 'saves', 'Вернувшийся игрок получает своё сохранение', [...saved.log, ...saved.lost].slice(0, 4).join(' | '));
if (loud < .001) add(null, 'mute', 'Выключение звука площадкой: звука не было слышно, НЕ проверено'); else if (muted === null) add(null, 'mute', 'Выключение звука площадкой: игра не подключает SDK, НЕ проверено'); else add(muted <= .001, 'mute', 'Площадка выключила звук — тишина', `${loud.toFixed(3)} → ${muted.toFixed(4)}`);

// ── 3. Открытый робот Gamealia: из 56 проверок показываем только чужие для нас находки. ──
if (has('--gamealia')) await new Promise(done => {
  let bin; for (const r of [process.cwd() + '/', import.meta.url]) try { bin = path.join(path.dirname(createRequire(r).resolve('gamealia-mcp/package.json')), 'dist/gamealia-mcp.mjs'); break; } catch {}
  if (!bin || !isDir) { add(null, 'gamealia', !bin ? 'Робот Gamealia не установлен: npm i gamealia-mcp playwright-core' : 'Роботу Gamealia нужна папка с index.html'); return done(); }
  const p = spawn('node', [bin], { env: { ...process.env, GAMEALIA_TELEMETRY: '0', DO_NOT_TRACK: '1' }, stdio: ['pipe', 'pipe', 'ignore'] }), say = o => p.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...o }) + '\n'); let b = '';
  const end = () => { clearTimeout(t); p.kill(); done(); }, t = setTimeout(() => { add(null, 'gamealia', 'Робот Gamealia не ответил за 5 минут'); end(); }, 300000);
  p.stdout.on('data', d => { b += d; for (let i; (i = b.indexOf('\n')) >= 0;) { const l = b.slice(0, i); b = b.slice(i + 1); let m; try { m = JSON.parse(l); } catch { continue; }
    if (m.id === 1) { say({ method: 'notifications/initialized' }); say({ id: 2, method: 'tools/call', params: { name: 'gamealia_run_autotest', arguments: { dir: root, build: false, images: 0 } } }); }
    else if (m.id === 2) { // их SDK и их реклама нам не нужны; остальное уже смотрим сами
      const skip = /^(sdk_|locale$|loading_stop|no_external_ads|network_blocklist|remote_code|hardcoded_text|image_compression|size$|permissions)/, seen = new Set(), P = (m.result?.structuredContent?.problems || []).filter(x => !skip.test(x.id) && !seen.has(x.id) && seen.add(x.id));
      if (!m.result?.structuredContent) add(null, 'gamealia', 'Робот Gamealia ответил ошибкой', JSON.stringify(m.error || m.result)); else if (!P.length) add(true, 'gamealia', 'Робот Gamealia: ничего нового'); for (const x of P) add(false, 'gamealia-' + x.id, 'Gamealia: ' + x.id, x.message, true); end(); } } });
  say({ id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'game-repair-boost', version: '1' } } });
});
const bad = F.filter(f => f.level === 'FAIL').length; fs.writeFileSync(path.join(out, 'portal.json'), JSON.stringify({ target, verdict: bad ? 'FAIL' : 'PASS', findings: F }, null, 1));
console.log('═══ ПЛОЩАДКА: ' + target); for (const l of ['FAIL', 'WARN', 'SKIP', 'OK']) for (const f of F.filter(x => x.level === l)) console.log(`${l.padEnd(5)}${f.text}${f.fact ? ' — ' + f.fact : ''}${l === 'FAIL' ? '   → portals.md#' + f.id : ''}`);
console.log(`Снимки: ${out}/ (посмотреть глазами)\nИТОГ: ${bad ? `FAIL (${bad})` : 'PASS'}`); process.exit(bad ? 1 : 0);
