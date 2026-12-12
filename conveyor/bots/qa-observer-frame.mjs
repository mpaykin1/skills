import assert from 'node:assert/strict';

// Wait for actual on-screen render completions, not only the simulation clock.
export async function captureObserverFrame(page) {
  await page.evaluate(() => {
    const game = window.__isle, renderer = game.renderer, original = renderer.render;
    if (window.__qaNativeFrame) throw Error('Frame capture already installed');
    const state = {frames: 0, url: null, error: null};
    const wrapper = function(...args) {
      const result = original.apply(this, args);
      if (renderer.getRenderTarget() === null && !state.error && state.frames < 3) {
        try {
          const gl = renderer.getContext();
          if (gl.isContextLost()) throw Error('WebGL context lost during capture');
          gl.finish();
          state.url = game.canvas.toDataURL('image/png'); state.frames++;
        } catch (error) { state.error = error.message; }
      }
      return result;
    };
    renderer.render = wrapper;
    window.__qaNativeFrame = {state, restore() {
      if (renderer.render !== wrapper) throw Error('Render capture ownership changed');
      renderer.render = original;
      if (renderer.render !== original) throw Error('Render method was not restored');
      delete window.__qaNativeFrame;
    }};
  });
  let result;
  try {
    await page.waitForFunction(() => window.__qaNativeFrame.state.error || window.__qaNativeFrame.state.frames >= 3,
      null, {polling: 100, timeout: 15_000});
    result = await page.evaluate(() => window.__qaNativeFrame.state);
  } finally { await page.evaluate(() => window.__qaNativeFrame.restore()); }
  assert.equal(result.error, null);
  assert.ok(result.frames >= 3 && result.url?.startsWith('data:image/png;base64,'));
  return {png: Buffer.from(result.url.split(',')[1], 'base64'), completedScreenRenders: result.frames, renderMethodRestored: true};
}
