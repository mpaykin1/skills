import assert from 'node:assert/strict';

// Counts completed compositor submissions, not GPU execution time or phone FPS.
export async function sampleSourceFrames(page, milliseconds) {
  assert.ok(Number.isInteger(milliseconds) && milliseconds >= 1000 && milliseconds <= 30_000);
  await page.evaluate(() => {
    if (!window.__c02FrameProbeReady || window.__c02FrameCounters) throw Error('Pinned live frame probe required');
    const game = window.__isle, gl = game.renderer.getContext(), hooks = [], frames = [];
    if (game.G.state !== 'play') throw Error('Live frame sample requires play state');
    let draws = 0;
    const started = performance.now(), position = game.player.pos.toArray();
    const dimensions = () => [game.canvas.width, game.canvas.height];
    const before = dimensions();
    for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
      if (typeof gl[name] !== 'function') continue;
      const original = gl[name], wrapper = function(...args) { const result = original.apply(this, args); draws++; return result; };
      gl[name] = wrapper; hooks.push({name, original, wrapper});
    }
    window.__c02FrameCounters = {
      completed() { frames.push({time: performance.now(), draws}); draws = 0; },
      snapshot() { return {started, ended: performance.now(), frames, position, afterPosition: game.player.pos.toArray(),
        before, after: dimensions(), state: game.G.state, mode: document.querySelector('[data-real-ascii-toggle]').getAttribute('aria-pressed') === 'true' ? 'ascii' : 'original'}; },
      restore() {
        for (const hook of hooks) {
          if (gl[hook.name] !== hook.wrapper) throw Error('Draw hook ownership changed');
          gl[hook.name] = hook.original;
          if (gl[hook.name] !== hook.original) throw Error('Draw hook was not restored');
        }
        delete window.__c02FrameCounters;
      }
    };
  });
  let result;
  try {
    await page.keyboard.down('KeyW');
    try { await page.waitForTimeout(milliseconds); }
    finally { await page.keyboard.up('KeyW'); }
    result = await page.evaluate(() => window.__c02FrameCounters.snapshot());
  } finally { await page.evaluate(() => window.__c02FrameCounters.restore()); }
  assert.ok(result.frames.length >= 2, 'Too few completed source compositor submissions');
  assert.equal(result.state, 'play', 'Sample must finish in a live run');
  const totalDraws = result.frames.reduce((sum, frame) => sum + frame.draws, 0);
  assert.ok(totalDraws >= result.frames.length, 'Empty RAF callbacks are not rendered frames');
  const intervals = result.frames.slice(1).map((frame, i) => frame.time - result.frames[i].time).sort((a, b) => a - b);
  const span = result.frames.at(-1).time - result.frames[0].time;
  const distance = Math.hypot(result.position[0] - result.afterPosition[0], result.position[2] - result.afterPosition[2]);
  assert.ok(span > 0 && distance > .3, 'Live source motion must continue during the sample');
  return {sampling: 'unfrozen-compositor-submissions', diagnosticOnly: true, phoneGate: 'UNVERIFIED',
    mode: result.mode, endState: result.state, requestedWallMs: milliseconds, observedWallMs: result.ended - result.started,
    submittedFrames: result.frames.length, glDraws: totalDraws,
    submissionFps: (result.frames.length - 1) * 1000 / span,
    p50FrameIntervalMs: intervals[Math.floor((intervals.length - 1) * .5)],
    p95FrameIntervalMs: intervals[Math.floor((intervals.length - 1) * .95)],
    horizontalDistance: distance, drawingBufferBefore: result.before, drawingBufferAfter: result.after,
    hooksRestored: true, gpuDurationMs: null};
}
