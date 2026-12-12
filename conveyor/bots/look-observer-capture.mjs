import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {VIEWPORTS} from './look-capture.mjs';
import {collectObserverCandidates} from './look-observer-candidates.mjs';
import {measureObserverContribution} from './look-observer-contribution.mjs';

// A visual pair from one live scene. No FPS verdict can be inferred from these
// frozen captures; performance sampling remains a separate requirement.
export async function captureObserverVisualPair({browser, html, viewport}) {
  if (createHash('sha256').update(html).digest('hex') !== '8c25767d9cb106c85de47a286d9f985d0c6b0584a8034d4dc2fe97b56c023a3a') throw Error('Unexpected Observer build');
  if (!VIEWPORTS.some(value => isDeepStrictEqual(value, viewport))) throw Error('Unsupported viewport');
  const portrait = viewport.width < viewport.height;
  const context = await browser.newContext({viewport, deviceScaleFactor: 1, isMobile: portrait, hasTouch: portrait, serviceWorkers: 'block'});
  const errors = [];
  try {
    const url = 'http://observer-look.test/';
    await context.route('**/*', route => {
      if (route.request().isNavigationRequest() && route.request().url() === url) return route.fulfill({body: html, contentType: 'text/html'});
      errors.push('External request: ' + route.request().url()); return route.abort();
    });
    await context.routeWebSocket('**/*', socket => { errors.push('External WebSocket'); socket.close(); });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window), cancel = window.cancelAnimationFrame.bind(window);
      let frozen = false, last = 0, id = -1;
      const queue = new Map();
      window.requestAnimationFrame = callback => {
        if (frozen) { const key = id--; queue.set(key, callback); return key; }
        return raf(time => {
          if (frozen) { queue.set(id--, callback); return; }
          last = time; callback(time);
        });
      };
      window.cancelAnimationFrame = key => key < 0 ? queue.delete(key) : cancel(key);
      window.__lookFrozenFrame = {
        freeze() {
          const now = performance.now();
          performance.now = () => now;
          frozen = true;
        },
        ready: () => queue.size > 0,
        render() {
          const callbacks = [...queue.values()]; queue.clear();
          if (!callbacks.length) throw Error('No queued game frame');
          callbacks.forEach(callback => callback(last));
        },
      };
    });
    await page.goto(url);
    await page.waitForFunction(() => window.__isle?.G.state === 'play' && window.__isle.G.time > 3,
      null, {timeout: 45_000});
    await page.evaluate(() => window.__lookFrozenFrame.freeze());
    await page.waitForFunction(() => window.__lookFrozenFrame.ready(), null, {polling: 100, timeout: 5_000});
    const state = () => page.evaluate(() => {
      const game = window.__isle;
      return {time: game.G.time, player: game.player.pos.toArray(),
        camera: game.camera.position.toArray(), quaternion: game.camera.quaternion.toArray()};
    });
    const take = async ascii => {
      await page.evaluate(ascii => {
        const toggle = document.querySelector('[data-real-ascii-toggle]');
        if (!toggle) throw Error('Missing Observer graphics toggle');
        if ((toggle.getAttribute('aria-pressed') === 'true') !== ascii) toggle.click();
        window.__lookFrozenFrame.render();
      }, ascii);
      const before = await state();
      const png = await page.screenshot({type: 'png'});
      if (!isDeepStrictEqual(before, await state())) throw Error('Scene changed during screenshot');
      return {png, state: before, errors: [...errors], frameMs: null, fps: null, renderFps: null};
    };
    const original = await take(false), ascii = await take(true);
    if (!isDeepStrictEqual(original.state, ascii.state)) throw Error('Frozen original/ASCII scene signatures differ');
    const semanticCandidates = await page.evaluate(collectObserverCandidates, viewport);
    const gpuContribution = await page.evaluate(measureObserverContribution, {candidates: semanticCandidates, viewport});
    if (errors.length) throw Error('GPU contribution probe errors: ' + errors.join('; '));
    if (!isDeepStrictEqual(original.state, await state())) throw Error('Candidate sampling changed the frozen scene');
    return {status: 'CAPTURED', sampling: 'frozen-visual-only', original, ascii, semanticCandidates, gpuContribution};
  } finally { await context.close(); }
}
