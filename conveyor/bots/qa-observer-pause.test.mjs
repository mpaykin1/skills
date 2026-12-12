import {blockExternalWebSockets} from './qa-network-guard.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {prepareGameplayPlan} from './qa-contracts.mjs';
import {probeChromiumJoystick} from './qa-observer-joystick.mjs';
import {probeObserverJump, probePausedJump, probeTouchJump} from './qa-observer-jump.mjs';
import {captureObserverFrame} from './qa-observer-frame.mjs';
import {probeChromiumActionCancel} from './qa-observer-action-cancel.mjs';
import {chromium, webkit} from '../../meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/node_modules/playwright-core/index.mjs';

// A real input regression only; this does not constitute full C06 coverage.
test('pinned Observer jumps, moves and pauses through real controls', {timeout: 90_000}, async context => {
  assert.ok(process.env.OBSERVER_HTML, 'OBSERVER_HTML is required');
  const html = await readFile(process.env.OBSERVER_HTML);
  assert.equal(createHash('sha256').update(html).digest('hex'),
    '8c25767d9cb106c85de47a286d9f985d0c6b0584a8034d4dc2fe97b56c023a3a');
  const candidateSha256 = createHash('sha256').update(html).digest('hex');
  const plan = await prepareGameplayPlan({path: fileURLToPath(new URL('../contracts/observer-pause.json', import.meta.url)),
    game: 'observer-world-en-v7', revision: 'c9fcd646e7bd35fc02dba4d234345610aa2db87d', candidateSha256}, candidateSha256);
  assert.equal(plan.cases.length, 1, 'This trusted adapter implements one explicitly scoped scenario');
  assert.equal(plan.cases[0].scenarioId, 'pause-resume-through-menu');
  assert.deepEqual(plan.cases[0].actions.map(action => action.command), ['move-with-keyboard', 'open-game-menu', 'toggle-pause', 'observe-paused-interval', 'toggle-pause', 'close-game-menu', 'move-with-keyboard', 'tap-v7-stick']);
  assert.deepEqual(plan.cases[0].expected.map(outcome => outcome.id), ['paused', 'resumed', 'location-preserved', 'pause-holds', 'movement-responds', 'movement-resumes', 'stick-released']);
  assert.deepEqual(plan.cases[0].actions[3].parameters, {milliseconds: 750, code: 'KeyW'});
  assert.deepEqual(plan.cases[0].actions[0].parameters, {code: 'KeyW', minimumDistance: .3});
  assert.deepEqual(plan.cases[0].actions[6].parameters, {code: 'KeyW', minimumDistance: .3});
  assert.deepEqual(plan.cases[0].actions[7].parameters, {xFraction: .75, yFraction: .5});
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
  await blockExternalWebSockets(page, errors);
  await page.goto(url);
  await page.waitForFunction(() => window.__isle?.G.state === 'play', null, {timeout: 45_000});
  const jumpPlan = await prepareGameplayPlan({path: fileURLToPath(new URL('../contracts/observer-jump.json', import.meta.url)),
    game: 'observer-world-en-v7', revision: 'c9fcd646e7bd35fc02dba4d234345610aa2db87d', candidateSha256}, candidateSha256);
  console.log('jump scoped contract', await probeObserverJump(page, jumpPlan));
  console.log('touch jump scoped contract', await probeTouchJump(page, jumpPlan));
  if (engine === 'chromium') {
    const actionPlan = await prepareGameplayPlan({path:fileURLToPath(new URL('../contracts/observer-action-cancel.json',import.meta.url)),
      game:'observer-world-en-v7',revision:'c9fcd646e7bd35fc02dba4d234345610aa2db87d',candidateSha256},candidateSha256);
    console.log('action cancel scoped contract',await probeChromiumActionCancel(page,actionPlan));
  }
  const initial = await page.evaluate(() => window.__isle.player.pos.toArray());
  await page.keyboard.down('KeyW');
  try {
    await page.waitForFunction(({initial, minimum}) => {
      const current = window.__isle.player.pos.toArray();
      return Math.hypot(initial[0] - current[0], initial[2] - current[2]) > minimum;
    }, {initial, minimum: .3}, {timeout: 45_000});
  } finally { await page.keyboard.up('KeyW'); }
  await page.locator('#v5Menu summary').tap();
  await page.locator('#v5Pause').tap();
  await page.waitForFunction(() => window.__isle.G.state === 'paused');
  assert.equal(await page.locator('#v5Pause').isVisible(), true);
  console.log('paused jump scoped contract', await probePausedJump(page, jumpPlan));
  const position = await page.evaluate(() => window.__isle.player.pos.toArray());
  const pausedTime = await page.evaluate(() => window.__isle.G.time);
  await page.keyboard.down('KeyW');
  try { await page.waitForTimeout(plan.cases[0].actions[3].parameters.milliseconds); }
  finally { await page.keyboard.up('KeyW'); }
  const held = await page.evaluate(() => ({state: window.__isle.G.state,
    time: window.__isle.G.time, position: window.__isle.player.pos.toArray()}));
  assert.equal(held.state, 'paused');
  assert.ok(held.time > pausedTime, 'Observe continuing render frames while the player is paused');
  assert.ok(Math.hypot(...position.map((value, index) => value - held.position[index])) < .01,
    'Player must remain in place throughout the observed pause');
  await page.locator('#v5Pause').tap();
  await page.waitForFunction(() => window.__isle.G.state === 'play');
  const resumed = await page.evaluate(() => window.__isle.player.pos.toArray());
  assert.ok(Math.hypot(...position.map((value, index) => value - resumed[index])) < .01,
    'Resume must not move the player to a different location');
  await page.locator('#v5Menu summary').tap();
  await page.keyboard.down('KeyW');
  try {
    await page.waitForFunction(({initial, minimum}) => {
      const current = window.__isle.player.pos.toArray();
      return Math.hypot(initial[0] - current[0], initial[2] - current[2]) > minimum;
    }, {initial: resumed, minimum: .3}, {timeout: 45_000});
  } finally { await page.keyboard.up('KeyW'); }
  assert.equal(await page.evaluate(() => window.__isle.G.state), 'play');
  const stick = page.locator('#v7Stick');
  assert.equal(await stick.isVisible(), true);
  const beforeTouch = await page.evaluate(() => window.__OBSERVER_WORLD_V7__.mobile.counters.moveCount);
  await stick.evaluate(element => {
    window.__qaStickEvents = [];
    for (const type of ['pointerdown', 'pointerup']) element.addEventListener(type, event =>
      window.__qaStickEvents.push({type, trusted: event.isTrusted, pointerType: event.pointerType,
        transform: document.querySelector('#v7Knob').style.transform}), {once: true});
  });
  const box = await stick.boundingBox(), point = plan.cases[0].actions[7].parameters;
  assert.ok(box);
  await page.touchscreen.tap(box.x + box.width * point.xFraction, box.y + box.height * point.yFraction);
  const events = await page.evaluate(() => window.__qaStickEvents);
  assert.deepEqual(events.map(({transform, ...event}) => event), [
    {type: 'pointerdown', trusted: true, pointerType: 'touch'},
    {type: 'pointerup', trusted: true, pointerType: 'touch'}]);
  assert.ok(events[0].transform.includes('calc('), 'Source joystick handler must show displaced knob on press');
  assert.match(events[1].transform, /^translate\(-50%,\s*-50%\)$/);
  assert.ok(await page.evaluate(() => window.__OBSERVER_WORLD_V7__.mobile.counters.moveCount) > beforeTouch);
  if (engine === 'chromium') {
    const joystickPlan = await prepareGameplayPlan({path: fileURLToPath(new URL('../contracts/observer-joystick.json', import.meta.url)),
      game: 'observer-world-en-v7', revision: 'c9fcd646e7bd35fc02dba4d234345610aa2db87d', candidateSha256}, candidateSha256);
    console.log('joystick scoped contract', await probeChromiumJoystick(page, joystickPlan));
  }
  assert.deepEqual(errors, []);
  if (engine === 'webkit') assert.deepEqual(await page.evaluate(() =>
    ['t', 'P', 'g', 'W', 'H'].filter(name => window[name] !== Symbol.for(name))), []);
  if (process.env.QA_OBSERVER_SCREENSHOT || process.env.QA_REQUIRE_WORLD === '1') {
    await page.waitForFunction(() => window.__isle.G.time > 3, null, {timeout: 45_000});
    const native = await captureObserverFrame(page);
    console.log('native world capture', {completedScreenRenders: native.completedScreenRenders, renderMethodRestored: native.renderMethodRestored});
    if (process.env.QA_OBSERVER_SCREENSHOT) await writeFile(process.env.QA_OBSERVER_SCREENSHOT.replace(/\.png$/i, '.native.png'), native.png);
    const png = await page.screenshot({path: process.env.QA_OBSERVER_SCREENSHOT || undefined});
    if (process.env.QA_REQUIRE_WORLD === '1') {
      for (const [capture, bytes] of [['page', png], ['native', native.png]]) {
      const colors = await page.evaluate(async encoded => {
        const image = new Image(); image.src = 'data:image/png;base64,' + encoded; await image.decode();
        const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
        const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0);
        const sx = image.width / 390, sy = image.height / 844;
        const rgba = ctx.getImageData(Math.floor(40 * sx), Math.floor(200 * sy), Math.max(1, Math.floor(240 * sx)), Math.max(1, Math.floor(220 * sy))).data, unique = new Set();
        for (let i = 0; i < rgba.length; i += 4) {
          unique.add(((rgba[i] >> 3) << 10) | ((rgba[i + 1] >> 3) << 5) | (rgba[i + 2] >> 3));
          if (unique.size >= 8) break;
        }
        return unique.size;
      }, bytes.toString('base64'));
      assert.ok(colors >= 8, 'Observer world region is blank in ' + capture + ' capture despite a responsive pause menu');
      }
    }
    assert.deepEqual(errors, []);
  }
});
