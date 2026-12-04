import assert from 'node:assert/strict';
import { chromium, devices, webkit } from 'playwright-core';

const [address, engine = 'chromium'] = process.argv.slice(2);
if (!address || !['chromium', 'webkit'].includes(engine)) {
  throw new Error('Usage: node diagnostics/check-underwater-smoke.mjs URL [chromium|webkit]');
}

const url = new URL(address);
const isChromium = engine === 'chromium';
const browser = isChromium
  ? await chromium.launch({
      executablePath: process.env.CONVEYOR_CHROMIUM || undefined,
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
    })
  : await webkit.launch();

try {
  const page = await browser.newPage({ ...devices['iPhone 13'], serviceWorkers: 'block' });
  const errors = [];
  const models = new Set();
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url());
    if (response.ok() && new URL(response.url()).pathname.endsWith('.glb')) models.add(response.url());
  });
  await page.route('**/*', route => {
    const requestURL = route.request().url();
    if (new URL(requestURL).origin === url.origin) return route.continue();
    errors.push('External request: ' + requestURL);
    return route.abort();
  });

  await page.goto(url.href, { waitUntil: 'domcontentloaded', timeout: 45000 });
  await page.waitForFunction(() => window.__realAscii?.mode() === 'replace' && window.__isle?.G.state === 'play');
  const fonts = await page.evaluate(async () =>
    (await document.fonts.load('400 13px "Pixelify Sans"', 'ЖA')).map(font => font.status));
  assert.deepEqual(fonts, ['loaded', 'loaded']);

  await page.locator('#v5Menu > summary').tap();
  await page.locator('#btnUnderwaterAscii').tap();
  assert.equal(await page.evaluate(() => window.__realAscii.mode()), 'original');
  await page.keyboard.press('x');
  assert.equal(await page.evaluate(() => window.__realAscii.mode()), 'replace');
  await page.locator('#v5Menu > summary').tap();

  // Position the player at the first quest landmark, then exercise the real G binding.
  const submerged = await page.evaluate(() => {
    const { player, underwater } = window.__isle;
    player.pos.set(75, underwater.groundHeight(75, 34) + 0.15, 34);
    player.vel.set(0, 0, 0);
    return underwater.isSubmerged();
  });
  assert.equal(submerged, true);
  await page.keyboard.press('g');
  const quest = await page.evaluate(() => JSON.parse(localStorage.getItem('sunken-quests-v2')));
  assert.deepEqual(quest, { i: 1, visited: ['bell:0'] });
  assert.ok(models.size > 0, 'No model responses were received');
  assert.deepEqual(await page.evaluate(() => window.__realAscii.unsupported()), []);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ engine, models: models.size, quest }));
} finally {
  await browser.close();
}
