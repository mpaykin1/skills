import assert from 'node:assert/strict';
import {chromium, webkit} from 'playwright-core';

export async function verifyInBrowser(browserType, html, launchOptions = {}) {
  const browser = await browserType.launch(launchOptions);
  const problems = [];
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
    const url = 'http://127.0.0.1:4198/index.html';
    await page.route('**/*', (route) => {
      if (route.request().isNavigationRequest() && route.request().url() === url) {
        return route.fulfill({path: html, contentType: 'text/html'});
      }
      problems.push('Unexpected request: ' + route.request().url());
      return route.abort();
    });
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(message.text());
    });

    await page.goto(url);
    const menu = page.locator('#v5Menu');
    const summary = menu.locator('summary');
    const toggle = menu.locator('[data-real-ascii-toggle]');
    await page.waitForFunction(() => window.__isle?.G.state === 'play', null, {timeout: 45_000});
    await page.waitForFunction(() => Number(document.querySelector('[data-real-ascii-toggle]')?.dataset.frames) >= 4,
      null, {timeout: 45_000});
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
    assert.equal(await toggle.isVisible(), false);
    await summary.tap();

    await toggle.tap();
    assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
    const originalTime = await page.evaluate(() => window.__isle.G.time);
    await page.waitForFunction((time) => window.__isle.G.time > time, originalTime);

    await toggle.tap();
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
    await summary.tap();
    assert.equal(await toggle.isVisible(), false);
    const position = await page.evaluate(() => {
      const {x, z} = window.__isle.player.pos;
      return {x, z};
    });
    await page.keyboard.down('KeyW');
    try {
      await page.waitForFunction(({x, z}) => {
        const pos = window.__isle.player.pos;
        return Math.hypot(pos.x - x, pos.z - z) > 0.3;
      }, position, {timeout: 20_000});
    } finally {
      await page.keyboard.up('KeyW');
    }

    assert.deepEqual(JSON.parse(await toggle.getAttribute('data-unsupported')), []);
    assert.deepEqual(problems, []);
  } catch (error) {
    throw new Error(browserType.name() + ': ' + error.message + (problems[0] ? '\n' + problems[0] : ''), {cause: error});
  } finally {
    await browser.close();
  }
}

export async function verify({html}) {
  await verifyInBrowser(chromium, html, {
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  await verifyInBrowser(webkit, html);
  return true;
}
