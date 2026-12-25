// Бот страницы без браузера: jsdom + node-web-audio-api. Жмёт каждую кнопку, проверяет, что звук стартовал, ошибок нет,
// два звука подряд разные, касание меню работает. node scripts/page-smoke.mjs <собранный.html>
import { createRequire } from 'module'; import fs from 'fs';
const require = createRequire(import.meta.url), P = process.env.NWA_DIR || '/tmp/nwa/node_modules/';
const { JSDOM } = require(P + 'jsdom'), NWA = require(P + 'node-web-audio-api');
const html = fs.readFileSync(process.argv[2], 'utf8'), errors = [], started = [];
let clock = 0;
const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, beforeParse(w) {
  w.OfflineAudioContext = NWA.OfflineAudioContext;
  w.AudioContext = class extends NWA.OfflineAudioContext { constructor() { super(1, 32000 * 60, 32000); this._st = 'suspended'; }
    get state() { return this._st; } resume() { this._st = 'running'; return Promise.resolve(); }
    createBufferSource() { const s = super.createBufferSource(), st = s.start.bind(s); s.start = (...a) => { if (s.buffer && s.buffer.length > 1) started.push(s.buffer); setTimeout(() => s.onended && s.onended(), 30); return st(...a); }; return s; } };
  w.HTMLCanvasElement.prototype.getContext = () => new Proxy({}, { get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => (t[k] = v, true) });
  w.HTMLMediaElement.prototype.play = () => Promise.resolve(); w.HTMLMediaElement.prototype.pause = () => {};
  w.URL.createObjectURL = () => 'blob:x';
  w.performance.now = () => clock;
  w.addEventListener('error', e => errors.push(e.message));
  w.console.error = (...a) => errors.push(a.join(' '));
} });
const w = dom.window, d = w.document, sleep = ms => new Promise(r => setTimeout(r, ms));
const btns = [...d.querySelectorAll('.b')]; let fails = [];
if (btns.length !== 13) fails.push('кнопок ' + btns.length);
const ev = (el, t) => el.dispatchEvent(new w.Event(t, { bubbles: true }));
for (const rnd of [0, 1]) for (const b of btns) { clock += 2000; const n = started.length; ev(b, 'pointerdown'); ev(b, 'pointerup'); for (let i = 0; i < 100 && started.length === n; i++) await sleep(20); if (started.length === n) fails.push(`${b.dataset.k}: звук не стартовал`); }
// один вид дважды: второй звук не копия первого (сравнение формы волны)
for (let i = 0; i < 13 && i + 13 < started.length; i++) { const a = started[i].getChannelData(0), b = started[i + 13].getChannelData(0); let s = 0, n = Math.min(a.length, b.length); for (let j = 0; j < n; j += 4) s += Math.abs(a[j] - b[j]); if (a.length === b.length && s < 1e-3) fails.push(`${btns[i].dataset.k}: второй звук = первый`); }
for (let i = 1; i < started.length; i++) { const a = started[i - 1], b = started[i]; if (a.length === b.length && a.getChannelData(0)[2000] === b.getChannelData(0)[2000]) fails.push(`звук ${i} повторил прошлый`); }
ev(d.getElementById('mbtn'), 'pointerup'); if (!d.getElementById('menu').classList.contains('open')) fails.push('меню не открылось');
const full = d.querySelector('[data-m=full]'); ev(full, 'pointerup'); clock += 2000; const n0 = started.length; ev(btns[1], 'pointerup'); for (let i = 0; i < 100 && started.length === n0; i++) await sleep(20); if (started.length === n0) fails.push('после смены режима звука нет');
const vis = [...d.body.querySelectorAll('#pad *, #wave')].map(e => e.textContent.trim()).filter(Boolean);
if (vis.length) fails.push('текст на экране: ' + vis.join('|'));
fails = fails.concat(errors);
console.log(`запущено звуков: ${started.length}, ошибок: ${errors.length}`); console.log(fails.length ? 'FAIL\n - ' + fails.join('\n - ') : 'OK'); process.exit(fails.length ? 1 : 0);
