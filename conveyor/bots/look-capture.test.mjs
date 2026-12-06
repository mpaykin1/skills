import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {capturePair, VIEWPORTS} from './look-capture.mjs';

const requireTool = createRequire(new URL('../../meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/package.json', import.meta.url));
const {chromium} = requireTool('playwright-core');

test('capture separates rendered frames from RAF callbacks and missing counters', async context => {
  const root = await mkdtemp(join(tmpdir(), 'look-capture-'));
  context.after(() => rm(root, {recursive: true, force: true}));
  // A synthetic rendering fixture, not a game or a phone benchmark.
  await writeFile(join(root, 'index.html'), `<!doctype html><canvas id="c"></canvas><script>
    const gl = document.querySelector('canvas').getContext('webgl2');
    if (!gl) throw Error('WebGL2 missing');
    window.framesRendered = 0; window.frozen = false;
    let tick = 0;
    function frame() {
      if (window.frozen) return;
      // Deliberately render on only every second RAF callback.
      if (++tick % 2 === 0) { gl.clearColor(.2,.3,.4,1); gl.clear(gl.COLOR_BUFFER_BIT); window.framesRendered++; }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  </script>`);
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
  context.after(() => browser.close());
  const adapter = {
    start: page => page.waitForFunction(() => window.framesRendered > 5),
    freeze: page => page.evaluate(() => { window.frozen = true; }),
    state: page => page.evaluate(() => ({camera: [0, 0, 0], frozen: window.frozen})),
    counters: page => page.evaluate(() => ({drawCalls: 1, triangles: 0, programs: 0, renderedFrames: window.framesRendered})),
  };
  const options = {browser, root, entry: 'index.html', adapter, viewport: VIEWPORTS[0]};
  const pair = await capturePair(options);
  assert.equal(pair.status, 'CAPTURED', pair.reason);
  for (const mode of ['original', 'ascii']) {
    assert.deepEqual(pair[mode].errors, []);
    assert.ok(pair[mode].renderedFrames > 0);
    assert.ok(pair[mode].renderFps > 0);
    assert.ok(pair[mode].renderFps < pair[mode].fps * .75,
      'half-rate rendering must not be reported as full RAF FPS');
  }
  adapter.counters = async () => ({drawCalls: 1, triangles: 0, programs: 0});
  const unmeasured = await capturePair(options);
  assert.equal(unmeasured.status, 'CAPTURED', unmeasured.reason);
  assert.equal(unmeasured.ascii.renderFps, null);
});
