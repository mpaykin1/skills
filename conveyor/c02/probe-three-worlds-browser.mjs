// Diagnostic replay only; unsupported shaders intentionally prevent acceptance.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
const requireTool = createRequire(new URL('../../meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/package.json', import.meta.url));
const {chromium, webkit} = requireTool('playwright-core');
const [input, screenshotPrefix] = process.argv.slice(2);
if (!input) throw Error('Usage: node probe-three-worlds-browser.mjs DIAGNOSTIC.html [SCREENSHOT_PREFIX]');
const html = await readFile(input);
const engine = process.env.C02_PROBE_BROWSER || 'chromium';
if (!['chromium', 'webkit'].includes(engine)) throw Error('Unknown diagnostic browser');
const browser = await (engine === 'webkit' ? webkit.launch() : chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']}));
try {
  const page = await browser.newPage({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
  if (engine === 'webkit') await page.addInitScript(() => {
    for (const name of ['t', 'P', 'g', 'W', 'H']) Object.defineProperty(window, name, {value: Symbol.for(name), writable: true});
  });
  const errors = [], url = 'http://three-worlds.test/';
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.route('**/*', route => {
    if (route.request().isNavigationRequest() && route.request().url() === url) return route.fulfill({body: html, contentType: 'text/html'});
    const requested = new URL(route.request().url());
    if (requested.protocol === 'data:' || requested.protocol === 'blob:' && requested.origin === new URL(url).origin) return route.continue();
    errors.push('External request: ' + route.request().url()); return route.abort();
  });
  await page.goto(url);
  await page.waitForFunction(() => window.__isle?.G.time > 8, null, {timeout: 60_000});
  const inventory = await page.evaluate(() => {
    if (window.__c02Scene !== window.__isle.scene) throw Error('Not the game scene');
    const originals = new Map();
    window.__isle.scene.traverse(object => { if (object.isMesh) originals.set(object, object.geometry); });
    window.__c02GeometrySnapshot = originals;
    const unsupported = JSON.parse(document.querySelector('[data-real-ascii-toggle]').dataset.unsupported || '[]');
    return {meshes: originals.size, unsupported};
  });
  const toggle = page.locator('[data-real-ascii-toggle]');
  assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
  if (screenshotPrefix) await page.screenshot({path: screenshotPrefix + '-ascii.png'});
  await toggle.click();
  assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
  const time = await page.evaluate(() => window.__isle.G.time);
  await page.waitForFunction(time => window.__isle.G.time > time, time);
  if (screenshotPrefix) await page.screenshot({path: screenshotPrefix + '-original.png'});
  const position = await page.evaluate(() => ({x: window.__isle.player.pos.x, z: window.__isle.player.pos.z}));
  await page.keyboard.down('KeyW');
  try {
    await page.waitForFunction(({x, z}) => Math.hypot(window.__isle.player.pos.x - x, window.__isle.player.pos.z - z) > .3,
      position, {timeout: 20_000});
  } finally { await page.keyboard.up('KeyW'); }
  await toggle.click();
  await page.waitForFunction(() => document.querySelector('[data-real-ascii-toggle]').getAttribute('aria-pressed') === 'true');
  assert.equal(await page.evaluate(() => [...window.__c02GeometrySnapshot].every(([object, geometry]) => object.geometry === geometry)), true);
  assert.deepEqual(errors, []);
  if (engine === 'webkit') assert.deepEqual(await page.evaluate(() =>
    ['t', 'P', 'g', 'W', 'H'].filter(name => window[name] !== Symbol.for(name))), []);
  console.log(JSON.stringify({diagnosticOnly: true, engine, ...inventory, movement: true, geometryRestored: true, errors}));
} finally { await browser.close(); }
