// Diagnostic adapter for the pinned C02 Observer V7 build. Renderer.info counts
// individual composer passes; aggregate them within the actual game RAF callback.
export async function installObserverCounters(page) {
  await page.evaluate(() => {
    const renderer = window.__isle?.renderer;
    if (!renderer?.info || typeof renderer.render !== 'function') throw Error('Observer renderer is unavailable');
    if (window.__lookObserverCounters) throw Error('Observer counters already installed');
    const render = renderer.render, raf = window.requestAnimationFrame;
    const state = {renderedFrames: 0, drawCalls: 0, triangles: 0, programs: 0};
    let active = null;
    function wrappedRender(...args) {
      const result = render.apply(this, args);
      if (active) {
        active.calls += renderer.info.render.calls;
        active.triangles += renderer.info.render.triangles;
        active.renders++;
      }
      return result;
    }
    function wrappedRaf(callback) {
      return raf.call(window, timestamp => {
        const prior = active, frame = {calls: 0, triangles: 0, renders: 0};
        active = frame;
        let completed = false;
        try { callback(timestamp); completed = true; }
        finally {
          active = prior;
          if (completed && frame.renders) {
            state.renderedFrames++;
            state.drawCalls = frame.calls;
            state.triangles = frame.triangles;
            state.programs = renderer.info.programs?.length ?? 0;
          }
        }
      });
    }
    // The adapter relies on autoReset so each render reports one pass only.
    if (renderer.info.autoReset !== true) throw Error('Observer renderer counter reset contract changed');
    renderer.render = wrappedRender;
    window.requestAnimationFrame = wrappedRaf;
    window.__lookObserverCounters = {state, restore() {
      if (renderer.render === wrappedRender) renderer.render = render;
      if (window.requestAnimationFrame === wrappedRaf) window.requestAnimationFrame = raf;
      delete window.__lookObserverCounters;
    }};
  });
  await page.waitForFunction(() => window.__lookObserverCounters?.state.renderedFrames >= 2);
}

export async function readObserverCounters(page) {
  return page.evaluate(() => {
    const state = window.__lookObserverCounters?.state;
    if (!state) throw Error('Observer counters are not installed');
    return {...state};
  });
}

export async function restoreObserverCounters(page) {
  await page.evaluate(() => window.__lookObserverCounters?.restore());
}
