// Бот-проверка Chalk Script: 0 ошибок, кадры в ключевые моменты, телефон/ПК, iPhone-глобалы, замер.
// Запуск: node bot_check.mjs <demo.html> <папка-кадров> [путь к chrome-headless-shell]
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/opt/node-tools/node_modules/playwright');
import fs from 'fs';
import path from 'path';

const [, , demo, outDir, exe] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const url = 'file://' + path.resolve(demo);
const browser = await chromium.launch({
  executablePath: exe,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
let errors = [];
const report = {};
async function run(name, viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: opts.dpr || 1, isMobile: !!opts.mobile, hasTouch: !!opts.mobile });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(name + ': ' + e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push(name + ' console: ' + m.text()); });
  if (opts.globals) await page.addInitScript(() => { window.t = 1; window.P = 2; window.g = 3; window.W = 4; window.H = 5; window.cs = 6; window.S = 7; });
  await page.goto(url);
  await page.waitForFunction(() => window.__chalk && window.__chalkFrames > 3, null, { timeout: 20000 });
  const info = await page.evaluate(() => ({ count: window.__chalk.cs.count(), plan: window.__chalk.plan }));
  report[name] = { segments: info.count, plan: info.plan };
  for (const t of opts.times || []) {
    await page.evaluate(tt => { window.__fixedTime = tt; window.__chalk.kick(); }, t);
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${outDir}/${name}_t${String(t).replace('.', '_')}.png` });
  }
  if (opts.perf) {
    await page.evaluate(() => { window.__fixedTime = null; window.__chalk.kick(); });
    const f0 = await page.evaluate(() => window.__chalkFrames);
    await page.waitForTimeout(3000);
    const f1 = await page.evaluate(() => window.__chalkFrames);
    report[name].fps_swiftshader = (f1 - f0) / 3;
    // число отрисовок за кадр
    report[name].drawsPerFrame = await page.evaluate(() => {
      const gl = window.__chalk.cs.gl; let n = 0;
      const o1 = gl.drawElementsInstanced.bind(gl), o2 = gl.drawArrays.bind(gl), o3 = gl.drawElements.bind(gl);
      gl.drawElementsInstanced = (...a) => { n++; return o1(...a); };
      gl.drawArrays = (...a) => { n++; return o2(...a); };
      gl.drawElements = (...a) => { n++; return o3(...a); };
      return new Promise(r => requestAnimationFrame(() => { n = 0; requestAnimationFrame(() => r(n)); }));
    });
  }
  if (opts.menu) {
    await page.evaluate(() => { window.__fixedTime = null; });
    await page.click('#mb');
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${outDir}/${name}_menu.png` });
    await page.fill('#it', 'Привет, Мир!');
    await page.fill('#ic', 'Hello 2026');
    await page.selectOption('#ip', 'house');
    await page.click('#go');
    await page.evaluate(() => { window.__fixedTime = 3.2; window.__chalk.kick(); });
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${outDir}/${name}_custom_title.png` });
    const p = await page.evaluate(() => window.__chalk.plan);
    await page.evaluate(tt => { window.__fixedTime = tt; window.__chalk.kick(); }, p.endB + 1);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${outDir}/${name}_custom_house.png` });
    // все символы есть в шрифте?
    report.missingGlyphs = await page.evaluate(() => {
      const all = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюяABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,!?-:';
      return [...all].filter(c => !window.__chalk.cs.hasGlyph(c)).join('');
    });
    // экран не прокручивается
    report.scroll = await page.evaluate(() => { window.scrollTo(0, 500); return [window.scrollY, document.documentElement.scrollHeight <= innerHeight + 1]; });
  }
  await ctx.close();
}
await run('desktop', { width: 1792, height: 828 }, { times: [0.35, 0.7, 1.0, 1.7, 3.2, 3.6, 4.6], perf: true, menu: true });
await run('iphone', { width: 390, height: 844 }, { dpr: 3, mobile: true, globals: true, times: [1.0, 4.6, 9, 16] });
await run('iphone_land', { width: 844, height: 390 }, { dpr: 3, mobile: true, times: [4.6, 16] });
await browser.close();
report.errors = errors;
fs.writeFileSync(`${outDir}/report.json`, JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
process.exit(errors.length ? 1 : 0);
