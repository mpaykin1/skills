// Diagnostic replay only; unsupported shaders intentionally prevent acceptance.
import assert from 'node:assert/strict';
import {installCharacterDrawProbe} from './character-draw-probe.mjs';
import {captureTargetPair} from './target-visual-pair.mjs';
import {sampleSourceFrames} from './source-frame-sample.mjs';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const requireTool = createRequire(new URL('../../meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/package.json', import.meta.url));
const {chromium, webkit} = requireTool('playwright-core');
const [input, screenshotPrefix] = process.argv.slice(2);
if (!input) throw Error('Usage: node probe-three-worlds-browser.mjs DIAGNOSTIC.html [SCREENSHOT_PREFIX]');
const html = await readFile(input);
if (process.env.C02_FRAME_SAMPLE_MS) {
  assert.notEqual(process.env.C02_TARGET_PAIR, '1', 'Live timing must not run in frozen capture');
  assert.equal(createHash('sha256').update(html).digest('hex'),
    '4acd2eac6c46a84fc9f968fcae7d1cbe32890c75e3b5d77f872bf6740faff55a', 'Unexpected live frame fixture');
}
if (process.env.C02_COMPARE_HERO_SKIN === '1') {
  assert.equal(process.env.C02_TARGET_PAIR, '1', 'Skin comparison requires frozen capture');
  assert.equal(process.env.C02_TARGET_KIND, 'hero', 'Skin comparison requires source-bound hero');
}
if (process.env.C02_TARGET_PAIR === '1') assert.ok([
  'a518d58c4e8e7697fd03ccba5fa99ffc11ab6cde468f8b1ecf5fd827ecd7ca87',
  '1bef7f32a0ca568d029c037ec59329449f36642a50533f6f30cb3a87d3391004',
  'c056fec4f17059f5dd7da2b68bae6e42ab905e5a2c6784c17c3897f5ca049806',
].includes(createHash('sha256').update(html).digest('hex')), 'Unexpected pinned fixture for visual pair');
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
  const targetKind = process.env.C02_TARGET_KIND || 'shader';
  const drawProbe = await page.evaluateHandle(installCharacterDrawProbe, targetKind);
  const inventory = await page.evaluate(() => {
    if (window.__c02Scene !== window.__isle.scene) throw Error('Not the game scene');
    const originals = new Map();
    window.__isle.scene.traverse(object => { if (object.isMesh) originals.set(object, object.geometry); });
    window.__c02GeometrySnapshot = originals;
    const unsupported = JSON.parse(document.querySelector('[data-real-ascii-toggle]').dataset.unsupported || '[]');
    return {meshes: originals.size, unsupported};
  });
  const toggle = page.locator('[data-real-ascii-toggle]');
  const checkWorldFrame = async mode => {
    const png = await page.screenshot(screenshotPrefix ? {path: screenshotPrefix + '-' + mode + '.png'} : {});
    const colors = await page.evaluate(async encoded => {
      const image = new Image(); image.src = 'data:image/png;base64,' + encoded; await image.decode();
      const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
      const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0);
      // Fixed pinned-scene region, clear of the HUD/menu/touch controls.
      const pixels = ctx.getImageData(40, 200, 240, 220).data, distinct = new Set();
      for (let i = 0; i < pixels.length; i += 4) {
        distinct.add(((pixels[i] >> 3) << 10) | ((pixels[i + 1] >> 3) << 5) | (pixels[i + 2] >> 3));
        if (distinct.size >= 8) break;
      }
      return distinct.size;
    }, png.toString('base64'));
    assert.ok(colors >= 8, 'Pinned world region is blank in ' + mode + ' mode');
  };
  assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
  await checkWorldFrame('ascii');
  await toggle.click();
  assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
  const time = await page.evaluate(() => window.__isle.G.time);
  await page.waitForFunction(time => window.__isle.G.time > time, time);
  await checkWorldFrame('original');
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
  const targetPair = process.env.C02_TARGET_PAIR === '1'
    ? await captureTargetPair(page, screenshotPrefix, targetKind, process.env.C02_COMPARE_HERO_SKIN === '1', process.env.C02_TARGET_VIEW || 'isolated') : null;
  assert.deepEqual(errors, []);
  const characterDraws = await drawProbe.evaluate(probe => probe.snapshot());
  if (targetKind === 'hero') {
    assert.equal(characterDraws.length, 1, 'Pinned hero geometry/texture binding must be unique');
    const programs = Object.entries(characterDraws[0].gpuPrograms);
    assert.ok(programs.some(([mode, program]) => mode.startsWith('ascii/') && program.glyphAtlas), 'Hero has no actual glyph-program draw');
    assert.ok(programs.some(([mode, program]) => mode.startsWith('original/') && !program.glyphAtlas), 'Hero original program was not restored');
    if (process.env.C02_COMPARE_HERO_SKIN === '1') assert.ok(programs.some(([mode, program]) =>
      mode.startsWith('ascii/') && program.glyphAtlas && program.characterProfileAtFirstDraw === 1), 'Hero skin experiment has no actual GPU program draw');
  }
  if (process.env.C02_REQUIRE_CHARACTER_SHADER === '1') {
    assert.ok(characterDraws.some(entry => Object.entries(entry.gpuPrograms).some(([key, program]) =>
      key.startsWith('ascii/') && program.glyphAtlas && program.characterProfileAtFirstDraw === 1)),
      'No target draw used the experimental skin glyph program');
    assert.ok(characterDraws.some(entry => Object.entries(entry.gpuPrograms).some(([key, program]) =>
      key.startsWith('original/') && !program.glyphAtlas && program.characterProfileAtFirstDraw === null)),
      'Original target draw did not preserve its source program');
  }
  await drawProbe.evaluate(probe => probe.restore());
  await drawProbe.dispose();
  const frameSample = process.env.C02_FRAME_SAMPLE_MS ? await sampleSourceFrames(page, Number(process.env.C02_FRAME_SAMPLE_MS)) : null;
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({frameSample, targetKind, targetPair, characterDraws, diagnosticOnly: true, engine, ...inventory, movement: true, geometryRestored: true, errors}));
} finally { await browser.close(); }
