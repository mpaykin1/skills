// Бот безопасного запуска: 1) обычный запуск — слои включаются по одному; 2) дважды отнять видеокарту без restore — картинка вернулась;
// 3) слабый телефон (phone-sim.js): слой не собирается, на другом пропадает видеокарта — выключаются только они, запоминается, кадр не чёрный.
import { chromium } from '/opt/node-tools/node_modules/playwright/index.mjs'; import fs from 'node:fs';
const [,, file, out = '/tmp/safe'] = process.argv;
const br = await chromium.launch({ executablePath: '/tmp/cft/chrome-headless-shell-linux64/chrome-headless-shell', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const R = {};
async function page(sim) { const ctx = await br.newContext({ viewport: { width: 400, height: 700 }, deviceScaleFactor: 1 }); ctx.setDefaultTimeout(400000);
  if (sim) await ctx.addInitScript({ path: new URL('./phone-sim.js', import.meta.url).pathname });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  await pg.goto('file://' + file); return { pg, errs, ctx }; }
const st = pg => pg.evaluate(() => ({ ...window.__TF_STATE, banner: !document.getElementById('err').hidden, sim: window.__SIMLOG && window.__SIMLOG(), canv: document.querySelectorAll('canvas#c').length }));
const until = async (pg, f, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const s = await st(pg).catch(() => null); if (s && f(s)) return s; await pg.waitForTimeout(1000); } return st(pg); };
const lose = pg => pg.evaluate(() => { document.getElementById('c').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(); return 1; });
{ const { pg, errs } = await page(false);
  R.a0 = await until(pg, s => s.ready && s.layers && s.layers.length >= 4 && s.beast, 240000); await pg.screenshot({ path: out + '-a0.png' });
  const t1 = R.a0.t; await lose(pg); R.a1 = await until(pg, s => s.boots === 1 && s.ready, 60000); const ta = R.a1.t; await pg.waitForTimeout(1500); R.a1b = await st(pg); await pg.screenshot({ path: out + '-a1.png' });
  await lose(pg); R.a2 = await until(pg, s => s.boots === 2 && s.ready, 60000); await pg.waitForTimeout(1500); R.a2b = await st(pg); await pg.screenshot({ path: out + '-a2.png' });
  R.aLive = { frames1: R.a1b.t > ta, frames2: R.a2b.t > R.a2.t }; R.aErr = errs; }
{ const { pg, errs } = await page(true);
  R.b0 = await until(pg, s => s.ready && s.boots >= 1 && s.layers && s.layers.includes('city') && s.beast, 300000); await pg.screenshot({ path: out + '-b0.png' });
  await pg.reload(); R.b1 = await until(pg, s => s.ready && s.layers && s.layers.includes('city') && s.beast, 300000); await pg.screenshot({ path: out + '-b1.png' });
  R.bErr = errs; }
console.log(JSON.stringify(R, (k, v) => typeof v === 'number' ? Math.round(v * 100) / 100 : v));
await br.close();
