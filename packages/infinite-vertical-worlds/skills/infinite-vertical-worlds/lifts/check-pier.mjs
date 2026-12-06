import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium, webkit } from 'playwright-core';

const html = await readFile(new URL('../play.html', import.meta.url), 'utf8');
const entry = 'https://ivw.test/play.html';

for (const engine of [chromium, webkit]) {
  const browser = await engine.launch(engine === chromium ? {
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  } : {});
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const problems = [];
    page.on('pageerror', error => problems.push(error.message));
    await page.route('**/*', route => {
      if (route.request().url() === entry) return route.fulfill({ contentType: 'text/html; charset=utf-8', body: html });
      problems.push('Unexpected request: ' + route.request().url());
      return route.abort();
    });
    await page.goto(entry);
    await page.waitForFunction(() => globalThis.cascades?.().ready && globalThis.cascades().renderCount >= 4);

    const harbor = page.locator('[data-harbor]');
    const route = page.locator('[data-action]');
    await harbor.tap();
    await page.waitForFunction(() => globalThis.cascades().state.mode === 'pier');
    await harbor.tap();
    await page.waitForFunction(() => {
      const { state } = globalThis.cascades();
      return state.mode === 'route' && state.route.mode === 'stairs';
    });

    await harbor.tap();
    await page.waitForFunction(() => globalThis.cascades().state.mode === 'pier');
    const tier = await page.evaluate(() => globalThis.cascades().state.tier);
    await route.tap();
    await page.waitForFunction(() => {
      const { state } = globalThis.cascades();
      return state.mode === 'route' && state.route.mode === 'link';
    });
    assert.equal(await page.evaluate(() => globalThis.cascades().state.tier), tier);
    await route.tap();
    await page.waitForFunction(() => globalThis.cascades().state.route.mode === 'stairs');
    await harbor.tap();
    await page.waitForFunction(() => globalThis.cascades().state.mode === 'pier');
    await page.locator('[data-climb]').tap();
    await page.waitForFunction(() => globalThis.cascades().state.mode === 'climb');
    assert.equal(await page.evaluate(() => globalThis.cascades().state.climb.lower), tier);
    assert.deepEqual(problems, []);
    console.log(engine.name() + ': pier returns to stairs and reaches the lift and ladder approaches through touch controls');
  } finally {
    await browser.close();
  }
}
