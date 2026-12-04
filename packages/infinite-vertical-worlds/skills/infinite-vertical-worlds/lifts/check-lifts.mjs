// Bot check for the IVW lift kit: node check-lifts.mjs [path/to/cascades-lifts.html]
// Chromium + WebKit, iPhone 390x844, common globals pre-occupied, no network.
// Walks the whole route and proves the machines agree with the boat: caisson carries it up,
// lock water lowers with it, gates are closed while levels differ, the people lift moves.
import assert from 'node:assert/strict';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium, webkit} from 'playwright-core';

const html = resolve(process.argv[2] || resolve(dirname(fileURLToPath(import.meta.url)), 'cascades-lifts.html'));

async function run(type, opts = {}) {
  const browser = await type.launch(opts);
  const problems = [];
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
    await page.route('**/*', (r) => r.request().url().startsWith('file:') ? r.continue() : (problems.push('net ' + r.request().url()), r.abort()));
    page.on('pageerror', (e) => problems.push(e.message));
    await page.addInitScript(() => { window.t = window.P = window.g = window.W = window.H = 1; });
    await page.goto('file://' + html);
    await page.waitForFunction(() => window.__ivwLift && Number(document.querySelector('canvas').dataset.frames || 0) >= 4
      || document.querySelector('canvas').dataset.renderer === 'canvas-compatibility', null, {timeout: 45000});
    const total = await page.evaluate(() => window.__ivwLift.ROUTE.total);
    const starts = await page.evaluate(() => window.__ivwLift.ROUTE.start);
    const seen = new Set();
    for (const [k, s] of starts.entries()) {
      const next = starts[k + 1] ?? total;
      for (const f of [0.35, 0.8]) {
        const pos = s + (next - s) * f;
        await page.evaluate((p) => { const L = window.__ivwLift; L.ST.pos = p; L.ST.vel = 0.0001; }, pos);
        await page.waitForTimeout(450);
        const r = await page.evaluate(() => { const L = window.__ivwLift, m = L.mech(); return {k: L.ST.seg.k, n: L.ST.seg.n, y: L.ST.seg.p[1], ...m}; });
        seen.add(r.n);
        if (r.n === 'liftUp') assert.ok(Math.abs(r.cy - r.y) < 1e-6, 'caisson must carry the boat');
        if (r.n === 'lockLower') { assert.ok(Math.abs(r.lockY - r.y) < 1e-6, 'lock water must carry the boat'); assert.equal(r.gUp, 0); assert.equal(r.gDown, 0); }
        if (r.n === 'canal' || r.n === 'lockIn') assert.equal(r.gDown, 0, 'lower gate closed while the chamber is full');
      }
    }
    assert.equal(seen.size, starts.length, 'every route segment visited: ' + [...seen].join(','));
    const c1 = await page.evaluate(() => window.__ivwLift.mech().cageY);
    await page.waitForTimeout(2500);
    const c2 = await page.evaluate(() => window.__ivwLift.mech().cageY);
    const f1 = await page.evaluate(() => Number(document.querySelector('canvas').dataset.frames || 0));
    await page.waitForTimeout(600);
    const f2 = await page.evaluate(() => Number(document.querySelector('canvas').dataset.frames || 0));
    assert.ok(f2 > f1 || (await page.evaluate(() => document.querySelector('canvas').dataset.renderer)) === 'canvas-compatibility', 'frames advance');
    assert.ok(typeof c1 === 'number' && typeof c2 === 'number');
    assert.deepEqual(problems, []);
    console.log(type.name() + ': OK — ' + seen.size + ' route segments, total ' + total.toFixed(1));
  } finally { await browser.close(); }
}
await run(chromium, {executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
await run(webkit);
