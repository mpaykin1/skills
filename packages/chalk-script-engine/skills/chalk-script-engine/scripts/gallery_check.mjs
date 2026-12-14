// Бот-проверка меловой галереи: 0 ошибок, 1 отрисовка за кадр, все разделы, касание, меню, телефон/ПК, iPhone-глобалы.
// Запуск: node gallery_check.mjs <gallery.html> <папка-кадров> [путь к chrome-headless-shell]
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/opt/node-tools/node_modules/playwright');
import fs from 'fs';
import path from 'path';
const [, , demo, outDir, exe] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const url = 'file://' + path.resolve(demo);
const browser = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errors = [], report = {};
const SECS = ['chars', 'beasts', 'vehicles', 'build', 'nature', 'mech', 'weapons', 'fx'];
async function run(name, viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: opts.dpr || 1, isMobile: !!opts.mobile, hasTouch: !!opts.mobile });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(name + ': ' + e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(name + ' console: ' + m.text()); });
  if (opts.globals) await page.addInitScript(() => { window.t = 1; window.P = 2; window.g = 3; window.W = 4; window.H = 5; window.cs = 6; window.S = 7; window.L = 8; });
  await page.goto(url);
  await page.waitForFunction(() => window.__chalk && window.__chalkFrames > 3, null, { timeout: 20000 });
  const r = report[name] = { sections: {} };
  for (const s of opts.secs || SECS) {
    const info = await page.evaluate(s => { window.__chalk.setSec(s); const p = window.__chalk.plan; return { items: p.items.length, cols: p.cols, end: +p.end.toFixed(1), segs: window.__chalk.cs.count() }; }, s);
    r.sections[s] = info;
    for (const tt of opts.times || [info.end + 1]) {
      await page.evaluate(tt => { window.__fixedTime = tt; window.__chalk.kick(); }, tt);
      await page.waitForTimeout(260);
      await page.screenshot({ path: `${outDir}/${name}_${s}_t${String(tt).replace('.', '_')}.png` });
    }
  }
  if (opts.perf) {
    await page.evaluate(() => { window.__fixedTime = null; window.__chalk.setSec('nature'); });
    const f0 = await page.evaluate(() => window.__chalkFrames);
    await page.waitForTimeout(3000);
    r.fps_swiftshader = ((await page.evaluate(() => window.__chalkFrames)) - f0) / 3;
    r.drawsPerFrame = await page.evaluate(() => {
      const gl = window.__chalk.cs.gl; let n = 0;
      const o1 = gl.drawElementsInstanced.bind(gl), o2 = gl.drawArrays.bind(gl), o3 = gl.drawElements.bind(gl);
      gl.drawElementsInstanced = (...a) => { n++; return o1(...a); }; gl.drawArrays = (...a) => { n++; return o2(...a); }; gl.drawElements = (...a) => { n++; return o3(...a); };
      return new Promise(res => requestAnimationFrame(() => { n = 0; requestAnimationFrame(() => res(n)); }));
    });
  }
  if (opts.tap) {
    // касание по рисунку: камера подлетает, второе касание — назад
    await page.evaluate(() => { window.__fixedTime = null; window.__chalk.setSec('beasts'); });
    await page.waitForTimeout(500);
    const z0 = await page.evaluate(() => window.__chalk.cs.cam.z);
    const pt = await page.evaluate(() => { const c = window.__chalk.cs.cam, it = window.__chalk.plan.items[3], dpr = Math.min(devicePixelRatio, 2); return { x: innerWidth / 2 + (it.x - c.x) * c.z / dpr, y: innerHeight / 2 - (it.y - c.y) * c.z / dpr }; });
    if (opts.mobile) await page.touchscreen.tap(pt.x, pt.y); else await page.mouse.click(pt.x, pt.y);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${outDir}/${name}_zoom.png` });
    const z1 = await page.evaluate(() => window.__chalk.cs.cam.z);
    r.zoomIn = +(z1 / z0).toFixed(2);
    if (opts.mobile) await page.touchscreen.tap(20, innerHeightOf(viewport) - 20); else await page.mouse.click(20, viewport.height - 20);
    await page.waitForTimeout(2500);
    r.zoomBack = +((await page.evaluate(() => window.__chalk.cs.cam.z)) / z0).toFixed(2);
  }
  if (opts.allGames) {
    // каждая игра, каждая страница: рисунки есть, у каждого есть штрихи и он не вылезает из своей клетки
    r.games = await page.evaluate(() => {
      const C = window.__chalk, out = { games: C.games, pages: 0, items: 0, emptyPages: [], noSegs: [], outOfCell: [] };
      for (let gi = 0; gi < C.games; gi++) {
        const np = C.pages('g:' + gi);
        for (let p = 0; p < np; p++) {
          C.setSec('g:' + gi, p); out.pages++;
          const pl = C.plan; if (!pl.items.length || !C.cs.count()) out.emptyPages.push(gi + '/' + p);
          for (const it of pl.items) {
            out.items++;
            const b = C.cs.tagBounds(it.id);
            if (!b || !isFinite(b.minX)) { out.noSegs.push(it.id); continue; }
            if (b.minX < it.x - 13 || b.maxX > it.x + 13 || b.minY < it.y - 12.5 || b.maxY > it.y + 14) out.outOfCell.push(it.id + ' ' + [b.minX - it.x, b.maxX - it.x, b.minY - it.y, b.maxY - it.y].map(v => v.toFixed(1)).join(','));
          }
        }
      }
      out.outCount = out.outOfCell.length; out.outOfCell = out.outOfCell.slice(0, 25);
      return out;
    });
  }
  if (opts.gameShots) {
    for (const [s, p] of opts.gameShots) {
      const info = await page.evaluate(([s, p]) => { window.__chalk.setSec(s, p); const pl = window.__chalk.plan; return { items: pl.items.length, end: pl.end }; }, [s, p]);
      await page.evaluate(tt => { window.__fixedTime = tt; window.__chalk.kick(); }, info.end + 1);
      await page.waitForTimeout(300);
      await page.screenshot({ path: `${outDir}/${name}_${s.replace(':', '')}_p${p}.png` });
    }
  }
  if (opts.swipe) {
    await page.evaluate(() => { window.__fixedTime = null; window.__chalk.setSec('g:0', 0); });
    await page.waitForTimeout(300);
    const sw = async (x0, x1) => { await page.evaluate(([x0, x1]) => { const c = document.getElementById('c'), y = innerHeight / 2;
      const ev = (t, x) => c.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: y, pointerType: 'touch', bubbles: true }));
      ev('pointerdown', x0); ev('pointerup', x1); }, [x0, x1]); await page.waitForTimeout(300); return page.evaluate(() => window.__chalk.S.page); };
    r.swipe = [await sw(300, 80), await sw(300, 80), await sw(80, 300)];
  }
  if (opts.menu) {
    await page.click('#mb'); await page.waitForTimeout(400);
    await page.screenshot({ path: `${outDir}/${name}_menu.png` });
    await page.click('#secs button[data-sec="mech"]'); await page.waitForTimeout(300);
    r.menuPick = await page.evaluate(() => window.__chalk.plan.sec);
    await page.click('#mb'); await page.waitForTimeout(300); await page.click('#icap'); await page.click('#mb');
    const end = await page.evaluate(() => window.__chalk.plan.end);
    await page.evaluate(tt => { window.__fixedTime = tt; window.__chalk.kick(); }, end + 1);
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${outDir}/${name}_nocaptions.png` });
    r.scroll = await page.evaluate(() => { window.scrollTo(0, 500); return [window.scrollY, document.documentElement.scrollHeight <= innerHeight + 1]; });
  }
  await ctx.close();
}
function innerHeightOf(v) { return v.height; }
await run('desktop', { width: 1792, height: 828 }, { perf: true, tap: true, menu: true, allGames: true, gameShots: [['g:0', 0], ['g:0', 3], ['g:1', 0], ['g:5', 0], ['g:20', 0], ['g:40', 1], ['g:60', 0], ['g:74', 0]] });
await run('iphone', { width: 390, height: 844 }, { dpr: 3, mobile: true, globals: true, perf: true, tap: true, swipe: true, times: [3, 30], gameShots: [['g:2', 0], ['g:30', 0]] });
await run('iphone_land', { width: 844, height: 390 }, { dpr: 3, mobile: true, secs: ['chars', 'fx'] });
await browser.close();
report.errors = errors;
fs.writeFileSync(`${outDir}/report.json`, JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
process.exit(errors.length ? 1 : 0);
