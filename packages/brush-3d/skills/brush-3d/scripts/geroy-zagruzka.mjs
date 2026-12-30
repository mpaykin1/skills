import { createRequire } from 'module'; const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node-tools/node_modules/playwright');
import http from 'http'; import fs from 'fs'; import path from 'path';
// загрузка своего листа кнопкой-значком (листы: только спереди, без вида спереди, шум, пустой) и взмахи пальцем
// node geroy-zagruzka.mjs <папка демо> <папка с листами> [папка снимков]
const ROOT = process.argv[2], TESTS = process.argv[3], OUT = process.argv[4] || '.', MIME = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
const b = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto(`http://127.0.0.1:${srv.address().port}/`);
await p.waitForFunction(() => window.__hero?.H && !window.__hero.intro.on, null, { timeout: 60000 });
// настоящая кнопка-значок загрузки: выбор файла
for (const f of fs.readdirSync(TESTS).filter(n => /\.(png|jpe?g|webp)$/i.test(n))) {
  const [ch] = await Promise.all([p.waitForEvent('filechooser'), p.tap('#upBtn')]);
  await ch.setFiles(path.join(TESTS, f)); await p.waitForTimeout(3500);
  console.log(f, JSON.stringify(await p.evaluate(() => __hero.info())), 'flash', await p.evaluate(() => document.getElementById('flash').className), 'errs', errs.length);
  await p.screenshot({ path: OUT + '/up-' + f });
}
// взмах пальцем меняет движение
const cdp = await ctx.newCDPSession(p);
const sw = async (x0, x1) => { const T0 = Date.now() / 1000; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: 450 }], timestamp: T0 }); for (let i = 1; i <= 6; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * i / 6, y: 450 }], timestamp: T0 + i * .02 }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: T0 + .14 }); await p.waitForTimeout(300); };
const s0 = await p.evaluate(() => __hero.S.state); await sw(320, 80); const s1 = await p.evaluate(() => __hero.S.state); await sw(320, 80); const s2 = await p.evaluate(() => __hero.S.state); await sw(80, 320); const s3 = await p.evaluate(() => __hero.S.state);
console.log('взмахи:', s0, '→', s1, '→', s2, '→', s3);
await p.waitForTimeout(1500); await p.screenshot({ path: OUT + '/swipe.png' });
console.log('errors', errs.length, errs.slice(0, 5).join(' | '));
await b.close(); srv.close();
