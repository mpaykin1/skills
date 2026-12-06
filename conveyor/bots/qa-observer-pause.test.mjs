import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {chromium, webkit} from '../../meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/node_modules/playwright-core/index.mjs';

// A real input regression only; this does not constitute full C06 coverage.
test('pinned Observer pauses and resumes through visible touch controls', {timeout: 90_000}, async context => {
  assert.ok(process.env.OBSERVER_HTML, 'OBSERVER_HTML is required');
  const html = await readFile(process.env.OBSERVER_HTML);
  assert.equal(createHash('sha256').update(html).digest('hex'),
    '8c25767d9cb106c85de47a286d9f985d0c6b0584a8034d4dc2fe97b56c023a3a');
  const engine = process.env.QA_OBSERVER_BROWSER || 'chromium';
  assert.ok(['chromium', 'webkit'].includes(engine));
  const browser = await (engine === 'webkit' ? webkit.launch() : chromium.launch({executablePath: process.env.CONVEYOR_CHROMIUM || undefined,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']}));
  context.after(() => browser.close());
  const page = await browser.newPage({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
  if (engine === 'webkit') await page.addInitScript(() => {
    for (const name of ['t', 'P', 'g', 'W', 'H']) Object.defineProperty(window, name, {value: Symbol.for(name), writable: true});
  });
  const errors = [], url = 'http://qa-observer.test/';
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.route('**/*', route => {
    if (route.request().isNavigationRequest() && route.request().url() === url) return route.fulfill({body: html, contentType: 'text/html'});
    const requested = new URL(route.request().url());
    if (requested.protocol === 'data:' || requested.protocol === 'blob:' && requested.origin === new URL(url).origin) return route.continue();
    errors.push('External request: ' + route.request().url()); return route.abort();
  });
  await page.goto(url);
  await page.waitForFunction(() => window.__isle?.G.state === 'play', null, {timeout: 45_000});
  await page.locator('#v5Menu summary').tap();
  await page.locator('#v5Pause').tap();
  await page.waitForFunction(() => window.__isle.G.state === 'paused');
  assert.equal(await page.locator('#v5Pause').isVisible(), true);
  const position = await page.evaluate(() => window.__isle.player.pos.toArray());
  await page.locator('#v5Pause').tap();
  await page.waitForFunction(() => window.__isle.G.state === 'play');
  const resumed = await page.evaluate(() => window.__isle.player.pos.toArray());
  assert.ok(Math.hypot(...position.map((value, index) => value - resumed[index])) < .01,
    'Resume must not move the player to a different location');
  assert.deepEqual(errors, []);
  if (engine === 'webkit') assert.deepEqual(await page.evaluate(() =>
    ['t', 'P', 'g', 'W', 'H'].filter(name => window[name] !== Symbol.for(name))), []);
});
