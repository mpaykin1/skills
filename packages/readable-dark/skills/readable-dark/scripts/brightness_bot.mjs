#!/usr/bin/env node
// ЧИТАЕМАЯ ТЬМА — bot: measures the brightness of every scene BEFORE and AFTER, judges "dark scenes read, bright scenes barely change".
// Before/after = two files (--base old.html --file new.html) or one file with an "off" switch (--file x.html --off "window.__rdOn(false)").
// Example (Winter Noir):
//   node brightness_bot.mjs --base Winter-Noir-v0.6.html --file Winter-Noir-v0.7.html \
//     --count "window.__noirViewCount" --select "i=>window.__noirSelectView(i)" --prep "window.__noirAdaptBoost=20" --frame "window.__noirFrame"
// Needs: playwright(-core) + chrome-headless-shell (Chrome for Testing). Set CHROME=/path/to/chrome-headless-shell.
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const require = createRequire(import.meta.url);
const A = {}; for (let i = 2; i < process.argv.length; i += 2) A[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
let pw; for (const p of ['playwright-core', 'playwright', '/opt/node-tools/node_modules/playwright-core']) { try { pw = require(p); break; } catch {} }
if (!pw && !A.rejudge) { console.error('playwright-core not found'); process.exit(2); }
const W = +(A.width || 390), H = +(A.height || 844), FRAMES = +(A.frames || 40);
const DARK = +(A.dark || .10);           // scene is "dark" if its median luminance (screen pixels 0..1) before is below this
const BRIGHT = +(A.bright || .15);       // scene is "bright" if its median before is at or above this; between = "mid"
const MID_MAX = +(A.midmax || .04);      // mid scenes: may rise, but at most this much, and never go down
const RISE = +(A.rise || .012);          // dark scenes: mean must rise at least this much, or
const UNVEIL = +(A.unveil || .10);       // dark scenes: share of near-black pixels (<.08) must fall at least this much
// Median is NOT the gate for dark scenes: noir keeps most of the frame dark on purpose, and near black the median sits on 8-bit steps.
const KEEP = +(A.keep || .015);          // bright scenes: median and mean may move at most this much
const HI_DROP = +(A.hidrop || .03);      // p95 may fall this much before it counts: the same unchanged game shot twice moved p95 by .015 (camera drift)
const BRIGHT_MAX = +(A.brightmax || .04);// share of pixels > .6 allowed after (no blown highlights)
const RJ = A.rejudge ? JSON.parse(fs.readFileSync(A.rejudge, 'utf8')) : null; // re-score a saved --json report without a browser
const browser = RJ ? null : await pw.chromium.launch({ executablePath: process.env.CHROME || undefined, headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function measure(file, off) {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('file://' + path.resolve(file)); await page.waitForTimeout(1500);
  if (A.prep) await page.evaluate(A.prep); if (off) await page.evaluate(off);
  const n = A.count ? await page.evaluate(A.count) : 1, out = [];
  for (let i = 0; i < n; i++) {
    if (A.select) await page.evaluate(`(${A.select})(${i})`);
    if (A.frame) { const f0 = await page.evaluate(A.frame) || 0; await page.waitForFunction(`(${A.frame}||0)>=${f0 + FRAMES}`, null, { timeout: 120000 }); }
    else await page.waitForTimeout(+(A.settle || 3000));
    const png = (await page.screenshot({ timeout: 240000 })).toString('base64');
    const s = await page.evaluate(async b64 => { // bot-side only: decode the screenshot, 160x(160*H/W) luminance histogram
      const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
      const w = 160, h = Math.round(160 * im.height / im.width), c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, L = [];
      for (let i = 0; i < d.length; i += 4) L.push((d[i] * .2126 + d[i + 1] * .7152 + d[i + 2] * .0722) / 255);
      L.sort((a, b) => a - b); const q = p => L[Math.floor(p * (L.length - 1))];
      return { mean: L.reduce((a, b) => a + b, 0) / L.length, median: q(.5), p5: q(.05), p95: q(.95), p995: q(.995), dark: L.filter(v => v < .08).length / L.length, bright: L.filter(v => v > .6).length / L.length };
    }, png);
    if (A.shots) { fs.mkdirSync(A.shots, { recursive: true }); fs.writeFileSync(path.join(A.shots, `${off ? 'off' : path.basename(file, '.html')}-${String(i + 1).padStart(2, '0')}.png`), Buffer.from(png, 'base64')); }
    out.push(s);
  }
  await page.close(); return { scenes: out, errors };
}
const before = RJ ? RJ.before : await measure(A.base || A.file, A.base ? null : A.off), after = RJ ? RJ.after : await measure(A.file, null);
if (browser) await browser.close();
const r3 = v => Math.round(v * 1000) / 1000, rows = [], fails = [];
before.scenes.forEach((b, i) => {
  const a = after.scenes[i]; if (!a) { fails.push(`scene ${i + 1}: missing after`); return; }
  const dark = b.median < DARK, mid = !dark && b.median < BRIGHT, dm = a.median - b.median, dmean = a.mean - b.mean; let ok = true, why = [];
  if (dark) { const dd = b.dark - a.dark; if (dmean < RISE && dd < UNVEIL) { ok = false; why.push(`not more readable: mean +${r3(dmean)} < +${RISE} and near-black share -${r3(dd)} < -${UNVEIL}`); } if (dm < -.003) { ok = false; why.push('median went down'); } if (a.p5 < b.p5 - .002) { ok = false; why.push('blacks went down'); } if (a.p95 < b.p95 - HI_DROP) { ok = false; why.push('highlights went down (check the shots: camera drift between shots also does this)'); } }
  else if (mid) { if (dm < -.003 || dm > MID_MAX) { ok = false; why.push(`mid scene moved ${r3(dm)}`); } if (a.p5 < b.p5 - .002) { ok = false; why.push('blacks went down'); } }
  else { if (Math.abs(dm) > KEEP || Math.abs(dmean) > KEEP) { ok = false; why.push(`bright scene moved ${r3(dm)}/${r3(dmean)}`); } }
  if (a.bright > Math.max(BRIGHT_MAX, b.bright + .01)) { ok = false; why.push(`blown ${r3(a.bright)}`); }
  rows.push({ scene: i + 1, kind: dark ? 'dark' : mid ? 'mid' : 'bright', median: `${r3(b.median)}→${r3(a.median)}`, mean: `${r3(b.mean)}→${r3(a.mean)}`, p5: `${r3(b.p5)}→${r3(a.p5)}`, p95: `${r3(b.p95)}→${r3(a.p95)}`, darkShare: `${r3(b.dark)}→${r3(a.dark)}`, ok: ok ? 'OK' : 'FAIL ' + why.join('; ') });
  if (!ok) fails.push(`scene ${i + 1}: ${why.join('; ')}`);
});
for (const e of [...new Set([...before.errors, ...after.errors])]) fails.push('page error: ' + e.slice(0, 200));
console.table(rows);
const nd = rows.filter(r => r.kind === 'dark').length;
const nm = rows.filter(r => r.kind === 'mid').length;
console.log(`scenes ${rows.length}, dark ${nd}, mid ${nm}, bright ${rows.length - nd - nm}; errors ${fails.length}`);
if (A.json) fs.writeFileSync(A.json, JSON.stringify({ rows, before, after, fails }, null, 1));
if (fails.length) { console.log('FAIL\n' + fails.join('\n')); process.exit(1); } else console.log('PASS: dark scenes read, bright scenes barely change');
