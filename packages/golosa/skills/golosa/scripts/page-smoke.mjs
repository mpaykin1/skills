// Проверка демо-страницы в движке iPhone (WebKit, сенсорный экран). Для GitHub Actions и локально.
//   npm i playwright@1.55.0 && npx playwright install --with-deps webkit
//   node page-smoke.mjs <папка assets/demo>   (скрипт кладут рядом с node_modules/playwright)        → OK / FAIL с причиной
// Что проверяет: страница без ошибок; настоящее касание (touchscreen.tap, не pointerdown из кода)
// включает AudioContext и реплика доигрывает до конца; выбран формат mp3 (Safari); 10 кругов-иконок;
// на экране нет лишнего текста (только реплика, пока звучит); меню ☰ открывается;
// после потери WebGL-контекста фон рисуется заново за 3 с (правило «никогда чёрный экран»);
// копия golosa-player.js в демо совпадает с assets/golosa-player.js.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { webkit, devices } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.resolve(process.argv[2] || path.join(here, '..', 'assets', 'demo'));
const fails = [];
const same = fs.readFileSync(path.join(dir, 'golosa-player.js'), 'utf8') === fs.readFileSync(path.join(dir, '..', 'golosa-player.js'), 'utf8');
if (!same) fails.push('копия golosa-player.js в демо отличается от assets/golosa-player.js');

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg' };
const srv = http.createServer((q, s) => {
  const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  if (!f.startsWith(dir) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); }
  s.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s);
}).listen(0, '127.0.0.1');
await new Promise(r => srv.once('listening', r));
const url = `http://127.0.0.1:${srv.address().port}/`;

const browser = await webkit.launch();
const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage();
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(url);
await page.waitForSelector('.who');
const n = await page.locator('.who').count();
if (n !== 10) fails.push(`кругов ${n}, ждали 10`);
const ext = await page.evaluate(() => window.__golosa.ext);
if (ext !== 'mp3') fails.push(`на iPhone выбран ${ext}, нужен mp3`);
// на экране до звука нет текста
const vis = await page.evaluate(() => [...document.body.querySelectorAll('*')].filter(e => e.offsetParent !== null && e.children.length === 0 && e.textContent.trim() && !e.closest('#menu')).map(e => e.textContent.trim()));
if (vis.length) fails.push('лишний текст на экране: ' + vis.join(' | '));
// настоящее касание по кругу «Голос из колодца» и ожидание конца реплики
const box = await page.locator('.who').nth(8).boundingBox();
await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
const st = await page.waitForFunction(() => {
  const S = window.__golosa.state; return S.ctx && S.ctx.state === 'running' && S.played >= 1 && !S.cur ? { state: S.ctx.state, played: S.played } : null;
}, null, { timeout: 15000 }).then(h => h.jsonValue()).catch(() => null);
if (!st) fails.push('после касания звук не включился или реплика не доиграла (AudioContext ' + await page.evaluate(() => window.__golosa.state.ctx && window.__golosa.state.ctx.state) + ')');
const line = await page.evaluate(() => document.getElementById('line').textContent);
if (!/Верёвка/.test(line)) fails.push('реплика не показалась: ' + line);
// меню
await page.locator('#menuBtn').tap();
await page.waitForTimeout(500);
if (!(await page.evaluate(() => document.getElementById('menu').classList.contains('open')))) fails.push('меню ☰ не открылось');
// потеря WebGL-контекста без восстановления → новый canvas за 3 с
const lost = await page.evaluate(async () => {
  const c = document.getElementById('bg'), gl = c.getContext('webgl'), ext = gl && gl.getExtension('WEBGL_lose_context');
  if (!ext) return 'нет WEBGL_lose_context';
  ext.loseContext();
  await new Promise(r => setTimeout(r, 3000));
  const n = document.getElementById('bg'); const g2 = n.getContext('webgl');
  return n !== c && g2 && !g2.isContextLost() ? 'ok' : 'фон не восстановился';
});
if (lost !== 'ok') fails.push('WebGL: ' + lost);
await page.screenshot({ path: path.join(process.env.SHOT_DIR || '/tmp', 'golosa-iphone.png') });
if (errors.length) fails.push('ошибки на странице: ' + errors.join(' | '));
await browser.close(); srv.close();
console.log(`WebKit iPhone 13: кругов ${n}, формат ${ext}, звук ${st ? st.state + ', реплик ' + st.played : 'нет'}, WebGL ${lost}`);
console.log(fails.length ? 'FAIL\n- ' + fails.join('\n- ') : 'OK');
process.exit(fails.length ? 1 : 0);
