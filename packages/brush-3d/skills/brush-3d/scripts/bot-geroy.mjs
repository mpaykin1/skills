// бот: телефон 390×844 (касания) и ПК; снимки каждой анимации, ошибки, потеря видеокарты
import { createRequire } from 'module'; const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node-tools/node_modules/playwright');
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = process.argv[2], OUT = process.argv[3] || '.', MODE = process.argv[4] || 'phone';   // node bot-geroy.mjs <папка демо> <папка снимков> phone|pc
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
const URL_ = `http://127.0.0.1:${srv.address().port}/`;
const b = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs = [];
const phone = MODE === 'phone';
const ctx = await b.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, deviceScaleFactor: phone ? 2 : 1, hasTouch: phone, isMobile: phone, acceptDownloads: true });
await ctx.addInitScript(() => { window.t = 1; window.P = 2; window.g = 3; window.W = 4; window.H = 5; });
const p = await ctx.newPage(); p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text()); });
await p.goto(URL_);
await p.waitForTimeout(900); await p.screenshot({ path: OUT + `/${MODE}-00-intro.png` });
await p.waitForFunction(() => window.__hero?.H && !window.__hero.intro.on, null, { timeout: 60000 });
await p.waitForTimeout(1500);
const st = () => p.evaluate(() => ({ frames: __hero.frames(), tris: __hero.tris(), calls: __hero.calls(), post: __hero.Q.post, pr: __hero.Q.pr, info: __hero.info() }));
console.log(MODE, 'ready', JSON.stringify(await st()));
for (const s of ['idle', 'walk', 'attack', 'roar']) {
  await p.evaluate(s => __hero.setState(s), s);
  await p.waitForTimeout(s === 'attack' ? 1300 : 2200);
  await p.screenshot({ path: OUT + `/${MODE}-${s}.png` });
}
// повернуть пальцем/мышью
if (phone) { const cdp = await ctx.newCDPSession(p); const tp = (x, y) => ({ x, y }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [tp(300, 400)] }); for (let i = 1; i <= 20; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [tp(300 - i * 10, 400)] }); await p.waitForTimeout(30); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
else { await p.mouse.move(800, 400); await p.mouse.down(); for (let i = 1; i <= 20; i++) { await p.mouse.move(800 - i * 15, 400); await p.waitForTimeout(30); } await p.mouse.up(); }
await p.waitForTimeout(1500); await p.screenshot({ path: OUT + `/${MODE}-rotated.png` });
// потеря видеокарты
await p.evaluate(() => { window.__lostExt = __hero.renderer.getContext().getExtension('WEBGL_lose_context'); __lostExt.loseContext(); });
await p.waitForTimeout(3000);
const lost = await p.evaluate(() => ({ lost: __hero.lost(), frames: __hero.frames(), ctxLost: __hero.renderer.getContext().isContextLost() }));
await p.screenshot({ path: OUT + `/${MODE}-after-lost.png` });
console.log(MODE, 'after lost', JSON.stringify(lost), JSON.stringify(await st()));
console.log('errors', errs.length, errs.slice(0, 12).join('\n'));
await b.close(); srv.close();
