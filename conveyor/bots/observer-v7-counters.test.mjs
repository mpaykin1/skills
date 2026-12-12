import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import {test} from 'node:test';
import {installObserverCounters, readObserverCounters, restoreObserverCounters} from './observer-v7-counters.mjs';
import {captureObserverVisualPair} from './look-observer-capture.mjs';

const requireTool = createRequire(new URL('../../meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/package.json', import.meta.url));
const {chromium} = requireTool('playwright-core');
const expected = '8c25767d9cb106c85de47a286d9f985d0c6b0584a8034d4dc2fe97b56c023a3a';

test('pinned Observer counts completed frames and all composer passes in both modes', {timeout: 90_000}, async context => {
  assert.ok(process.env.OBSERVER_HTML, 'OBSERVER_HTML must identify the pinned C02 build');
  const html = await readFile(process.env.OBSERVER_HTML);
  assert.equal(createHash('sha256').update(html).digest('hex'), expected);
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
  context.after(() => browser.close());
  const page = await browser.newPage({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
  const errors = [], url = 'http://observer.test/';
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.route('**/*', route => {
    if (route.request().isNavigationRequest() && route.request().url() === url) {
      return route.fulfill({body: html, contentType: 'text/html'});
    }
    errors.push('External request: ' + route.request().url());
    return route.abort();
  });
  await page.goto(url);
  await page.waitForFunction(() => window.__isle?.G.state === 'play', null, {timeout: 45_000});
  await installObserverCounters(page);
  const toggle = page.locator('#v5Menu [data-real-ascii-toggle]');
  await page.locator('#v5Menu summary').tap();
  for (const ascii of [true, false]) {
    if ((await toggle.getAttribute('aria-pressed') === 'true') !== ascii) await toggle.tap();
    const before = await readObserverCounters(page);
    await page.waitForFunction(count => window.__lookObserverCounters.state.renderedFrames > count + 5, before.renderedFrames);
    const after = await readObserverCounters(page);
    assert.ok(after.renderedFrames > before.renderedFrames);
    assert.ok(after.drawCalls > 1, 'Count every composer pass, not just the final fullscreen quad');
    assert.ok(after.triangles > 1);
    assert.ok(after.programs > 0);
  }
  await restoreObserverCounters(page);
  assert.equal(await page.evaluate(() => Boolean(window.__lookObserverCounters)), false);
  assert.deepEqual(errors, []);
  const pair = await captureObserverVisualPair({browser, html, viewport: {width: 390, height: 844}});
  assert.equal(pair.status, 'CAPTURED');
  assert.equal(pair.sampling, 'frozen-visual-only');
  assert.deepEqual(pair.original.state, pair.ascii.state);
  assert.deepEqual(pair.original.errors, []);
  assert.deepEqual(pair.ascii.errors, []);
  assert.equal(pair.ascii.renderFps, null);
  assert.equal(pair.semanticCandidates.status, 'INCOMPLETE');
  assert.equal(pair.semanticCandidates.visibility, 'GPU_UNVERIFIED');
  assert.ok(pair.semanticCandidates.rays > 0);
  assert.equal(pair.gpuContribution.status, 'DIAGNOSTIC_ONLY');
  assert.equal(pair.gpuContribution.stable, true);
  assert.equal(pair.gpuContribution.gpuVisible, null);
  console.log('Source GPU contribution changes', Object.fromEntries(Object.entries(pair.gpuContribution.regions)
    .map(([region, probes]) => [region, probes.filter(probe => probe.contributionChanged).length])));
  for (const probes of Object.values(pair.semanticCandidates.regions)) {
    assert.ok(probes.length <= 64);
    assert.ok(probes.every(probe => probe.gpuVisible === null));
  }
  console.log('Unverified semantic candidates', Object.fromEntries(Object.entries(pair.semanticCandidates.regions)
    .map(([region, probes]) => [region, {count: probes.length, foreground: probes.filter(probe => probe.foreground.length).length}])));
  assert.notDeepEqual(pair.original.png, pair.ascii.png);
  if (process.env.OBSERVER_FRAMES) {
    await mkdir(process.env.OBSERVER_FRAMES, {recursive: true});
    await writeFile(join(process.env.OBSERVER_FRAMES, 'observer-original.png'), pair.original.png);
    await writeFile(join(process.env.OBSERVER_FRAMES, 'observer-ascii.png'), pair.ascii.png);
    await writeFile(join(process.env.OBSERVER_FRAMES, 'observer-semantic-candidates.json'), JSON.stringify(pair.semanticCandidates, null, 2));
    await writeFile(join(process.env.OBSERVER_FRAMES, 'observer-gpu-contribution.json'), JSON.stringify(pair.gpuContribution, null, 2));
  }
});
