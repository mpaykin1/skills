// Бот погоды 2: каждое новое семейство крупно (6 видов) + улица с разными районами; ошибки шейдеров
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs';
const [,, file, out = '/tmp/f2'] = process.argv;
const br = await chromium.launch({ executablePath: '/tmp/cft/chrome-headless-shell-linux64/chrome-headless-shell', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await br.newContext({ viewport: { width: +(process.env.VP || 640), height: +(process.env.VP || 640) }, deviceScaleFactor: 1 }); ctx.setDefaultTimeout(120000); const pg = await ctx.newPage();
const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text().slice(0, 3000)); });
await pg.goto('file://' + file); await pg.waitForFunction(() => window.__TF_STATE && window.__TF_STATE.ready, null, { timeout: 120000 }).catch(() => errs.push('NOREADY'));
const zs = (process.env.Z || '27,28,29,30,31,32,33,34,35,36,37,38,39').split(',').map(Number);
for (const z of zs) { await pg.evaluate(z => window.__TF_GO('gallery', z, 5), z); await pg.waitForTimeout(+(process.env.W || 3500)); await pg.screenshot({ path: `${out}-z${z}.png` }); }
for (const s of (process.env.SS || '').split(',').filter(Boolean)) { await pg.evaluate(s => window.__TF_GO('street', -1, +s), s); await pg.waitForTimeout(5000); await pg.screenshot({ path: `${out}-st${s}.png` }); }
console.log(JSON.stringify({ errs: errs.slice(0, 8), nErr: errs.length, st: await pg.evaluate(() => window.__TF_STATE) }));
await br.close();
