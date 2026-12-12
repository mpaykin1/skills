import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright-core';

const html = await readFile(new URL('../play.html', import.meta.url), 'utf8');
const entry = 'https://ivw.test/play.html';
const screenshots = process.env.IVW_SCREENSHOTS;
if (screenshots) await mkdir(screenshots, { recursive: true });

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
    await page.reload();
    await page.waitForFunction(() => globalThis.cascades?.().ready && globalThis.cascades().renderCount >= 4);
    await route.tap();
    await page.waitForFunction(() => globalThis.cascades().state.route.mode === 'link');
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction(() => globalThis.cascades().state.route.s >= globalThis.Traversal.LINK);
    await page.keyboard.up('ArrowUp');
    await page.waitForFunction(() => Math.abs(globalThis.cascades().state.route.v) <= .08);
    await route.tap();

    const load = page.getByRole('button', { name: 'Загрузить ящик' });
    const unload = page.getByRole('button', { name: 'Выгрузить ящик' });
    await load.tap();
    assert.equal(await page.evaluate(() => globalThis.cascades().state.route.liftCargoMass), 55);
    if (screenshots) {
      await unload.waitFor({ state: 'visible' });
      await page.waitForFunction(() => globalThis.cascades().cameraZoom >= 2.1);
      await page.screenshot({ path: join(screenshots, `${engine.name()}-cargo-loaded.png`) });
    }
    async function travelWithCargo(key, destination, direction) {
      await page.keyboard.down(key);
      try {
        await page.waitForFunction(sign => Math.sign(globalThis.cascades().state.route.liftV) === sign, direction);
      } finally {
        await page.keyboard.up(key);
      }
      await page.waitForFunction(sign => {
        const { state } = globalThis.cascades();
        return Math.sign(state.route.liftV) === sign && document.querySelector('[data-harbor]').disabled;
      }, direction, { timeout: 5000 });
      await page.waitForFunction(tier => {
        const { state } = globalThis.cascades();
        return state.tier === tier && state.route.liftV === 0;
      }, destination, { timeout: 45000 });
      assert.equal(await page.evaluate(() => globalThis.cascades().state.route.liftCargoMass), 55);
      await unload.tap();
      const cargo = await page.evaluate(() => {
        const { state } = globalThis.cascades();
        return [state.liftCargoTier, state.route.liftCargoMass];
      });
      assert.deepEqual(cargo, [destination, 0]);
    }

    await travelWithCargo('ArrowUp', 1, 1);
    if (screenshots) {
      await load.waitFor({ state: 'visible' });
      await page.waitForFunction(() => globalThis.cascades().cameraZoom >= 2.1);
      await page.screenshot({ path: join(screenshots, `${engine.name()}-cargo-unloaded.png`) });
    }
    await load.tap();
    assert.equal(await page.evaluate(() => globalThis.cascades().state.route.liftCargoMass), 55);
    await travelWithCargo('ArrowDown', 0, -1);
    assert.deepEqual(problems, []);
    console.log(engine.name() + ': cargo travels both ways, with unloading locked during motion');
    console.log(engine.name() + ': pier returns to stairs and reaches the lift and ladder approaches through touch controls');
  } finally {
    await browser.close();
  }
}
