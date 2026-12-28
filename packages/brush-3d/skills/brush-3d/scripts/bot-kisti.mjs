// бот: телефон 390×844 (касания) и ПК 1280×800 (мышь); рисует все кисти, лепит, штампует, склеивает, выгружает
import { createRequire } from 'module'; const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node-tools/node_modules/playwright');
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = process.argv[2] || '/tmp/b3d/demo', OUT = process.argv[3] || '/tmp/b3d/shots';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0);
const URL_ = `http://127.0.0.1:${srv.address().port}/`;
const b = await chromium.launch({ executablePath: '/tmp/spc/chrome/chromium', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errs = [];
async function open(vp, touch) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: touch ? 3 : 1, hasTouch: touch, isMobile: touch, acceptDownloads: true });
  await ctx.addInitScript(() => { window.t = 1; window.P = 2; window.g = 3; window.W = 4; window.H = 5; });   // заняты глобалы площадки
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push('pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  await p.goto(URL_); await p.waitForTimeout(2500); return { ctx, p };
}
const cdpDrag = async (p, cdp, pts) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pts[0][0], y: pts[0][1] }] }); for (const [x, y] of pts.slice(1)) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] }); await p.waitForTimeout(16); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(150); };
const arc = (cx, cy, r, a0, a1, n = 24) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (n - 1); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
const line = (x0, y0, x1, y1, n = 20) => Array.from({ length: n }, (_, i) => [x0 + (x1 - x0) * i / (n - 1), y0 + (y1 - y0) * i / (n - 1)]);
const st = p => p.evaluate(() => ({ parts: __b3d.parts.filter(q => !q.removed).map(q => q.name), tris: __b3d.tris(), calls: __b3d.calls(), post: __b3d.Q.post, pr: __b3d.Q.pr }));

// ---------- телефон ----------
{
  const { ctx, p } = await open({ width: 390, height: 844 }, true); const cdp = await ctx.newCDPSession(p);
  await p.screenshot({ path: OUT + '/p01-start.png' });
  const tap = async sel => { const r = await p.locator(sel).boundingBox(); await cdpDrag(p, cdp, [[r.x + r.width / 2, r.y + r.height / 2]]); };
  for (const [i, br] of ['pipe', 'cable', 'beam', 'chan', 'bone', 'tent'].entries()) {
    await tap('#modes [data-mode=curve]'); await tap(`#vars [data-b=${br}]`);
    const y = 300 + i * 40; await cdpDrag(p, cdp, line(110, y, 290, y + 30, 26));
  }
  await p.waitForTimeout(400); await p.screenshot({ path: OUT + '/p02-curves.png' }); console.log('phone curves', JSON.stringify(await st(p)));
  await tap('#modes [data-mode=kit]');
  for (const [i, br] of ['bolts', 'segs', 'plates', 'ribs', 'armor', 'spine', 'mix'].entries()) { await tap(`#vars [data-b=${br}]`); await cdpDrag(p, cdp, arc(195, 520, 80 + i * 6, -0.3 + i * .4, 0.6 + i * .4, 20)); }
  await p.waitForTimeout(600); await p.screenshot({ path: OUT + '/p03-kit.png' }); console.log('phone kit', JSON.stringify(await st(p)));
  await tap('#symBtn');
  await tap('#modes [data-mode=sculpt]');
  for (const br of ['draw', 'press', 'smooth', 'crease', 'inflate']) { await tap(`#vars [data-b=${br}]`); await cdpDrag(p, cdp, arc(195, 430, 50, 0, 3, 30)); }
  await p.waitForTimeout(300); await p.screenshot({ path: OUT + '/p04-sculpt.png' });
  await tap('#modes [data-mode=stamp]');
  for (const [i, br] of ['spikes', 'scales', 'ring', 'teeth'].entries()) { await tap(`#vars [data-b=${br}]`); await cdpDrag(p, cdp, [[150 + i * 30, 380 + i * 25]]); }
  await p.waitForTimeout(700); await p.screenshot({ path: OUT + '/p05-stamps.png' }); console.log('phone stamps', JSON.stringify(await st(p)));
  // орбита и щипок
  await cdpDrag(p, cdp, line(60, 150, 200, 170, 12));
  await p.waitForTimeout(500); await p.screenshot({ path: OUT + '/p06-orbit.png' });
  await tap('#menuBtn'); await p.waitForTimeout(500); await p.screenshot({ path: OUT + '/p07-menu.png' }); await tap('#menuClose');
  // склейка
  await p.evaluate(() => __b3d.merge()); await p.waitForTimeout(500);
  for (let i = 0; i < 60 && await p.evaluate(() => document.getElementById('busy').classList.contains('show')); i++) await p.waitForTimeout(500);
  await p.waitForTimeout(500); await p.screenshot({ path: OUT + '/p08-merged.png' }); console.log('phone merged', JSON.stringify(await st(p)));
  // лепка по склеенной
  await tap('#modes [data-mode=sculpt]'); await tap('#vars [data-b=inflate]'); await cdpDrag(p, cdp, arc(195, 430, 40, 0, 6, 30));
  await p.evaluate(() => __b3d.lighten()); for (let i = 0; i < 30 && await p.evaluate(() => document.getElementById('busy').classList.contains('show')); i++) await p.waitForTimeout(500);
  console.log('phone light', JSON.stringify(await st(p)));
  await p.screenshot({ path: OUT + '/p09-light.png' });
  // undo/redo
  await tap('#undo'); await tap('#undo'); await tap('#redo'); console.log('phone undo', JSON.stringify(await st(p)));
  // потеря видеокарты без восстановления
  await p.evaluate(() => document.querySelector('#stage canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
  await p.waitForTimeout(3000); await p.screenshot({ path: OUT + '/p10-lost.png' });
  console.log('phone lost', await p.evaluate(() => [__b3d.lost(), document.querySelectorAll('#stage canvas').length, __b3d.frames()]));
  await ctx.close();
}
// ---------- ПК ----------
{
  const { ctx, p } = await open({ width: 1280, height: 800 }, false);
  const drag = async pts => { await p.mouse.move(...pts[0]); await p.mouse.down(); for (const q of pts.slice(1)) { await p.mouse.move(...q); await p.waitForTimeout(12); } await p.mouse.up(); await p.waitForTimeout(150); };
  await p.keyboard.press('1'); await p.click('#vars [data-b=tent]'); await drag(arc(640, 420, 150, 3.4, 5.6, 30));
  await p.click('#vars [data-b=cable]'); await drag(line(560, 330, 760, 360, 25));
  await p.keyboard.press('2'); await p.click('#vars [data-b=armor]'); await drag(arc(640, 400, 120, .2, 2.6, 30));
  await p.keyboard.press('4'); await p.click('#vars [data-b=spikes]'); await p.mouse.click(640, 330);
  await p.waitForTimeout(800); await p.screenshot({ path: OUT + '/d01.png' }); console.log('pc', JSON.stringify(await st(p)));
  const dl = p.waitForEvent('download', { timeout: 60000 }).catch(e => null);
  await p.evaluate(() => __b3d.exportGlb()); const d = await dl;
  if (d) { const f = OUT + '/model.glb'; await d.saveAs(f); console.log('glb bytes', fs.statSync(f).size); } else console.log('glb: no download');
  await p.waitForTimeout(500); await p.screenshot({ path: OUT + '/d02.png' });
  await ctx.close();
}
console.log('ERRORS', errs.length, JSON.stringify([...new Set(errs)].slice(0, 12), null, 1));
await b.close(); srv.close();
