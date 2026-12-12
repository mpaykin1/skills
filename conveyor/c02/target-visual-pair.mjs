import assert from 'node:assert/strict';

// Isolated direct-scene diagnostic, not the game's camera/compositor or FPS.
export async function captureTargetPair(page, prefix) {
  assert.ok(prefix, 'A screenshot prefix is required for the target pair');
  await page.evaluate(() => {
    const game = window.__isle, T = game.THREE;
    const candidates = [];
    game.scene.traverse(object => {
      const material = object.material;
      if (object.isMesh && material?.isShaderMaterial && object.visible
        && material.vertexShader.includes('vC=aCol; vE=aEm; vA=aAo; gl_Position=projectionMatrix*viewMatrix*wp;')
        && material.fragmentShader.includes('gl_FragColor=vec4(applyFog(lit,em,vW),1.);')) {
        let visible = true;
        for (let parent = object.parent; parent; parent = parent.parent) visible &&= parent.visible;
        if (visible) candidates.push(object);
      }
    });
    if (!candidates.length) throw Error('No visible target shader mesh');
    game.scene.updateMatrixWorld(true);
    const target = candidates[0], box = new T.Box3().setFromObject(target);
    const center = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3());
    if (box.isEmpty() || !Number.isFinite(size.length()) || size.length() <= 0) throw Error('Invalid target bounds');
    const camera = game.camera.clone(), radius = size.length() / 2;
    const angle = Math.min(camera.fov * Math.PI / 360,
      Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect));
    const distance = radius / Math.sin(angle) * 1.15;
    camera.position.copy(center).add(new T.Vector3(0, .15, 1).normalize().multiplyScalar(distance));
    camera.near = Math.max(.001, distance - radius * 2);
    camera.far = distance + radius * 4;
    camera.lookAt(center); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    const visibility = [];
    game.scene.traverse(object => {
      if (object.geometry && object.material && object !== target) {
        visibility.push([object, object.visible]); object.visible = false;
      }
    });
    // Stop subsequent game callbacks; render the existing scene directly without
    // advancing simulation or animation. This context is closed after capture.
    const raf = window.requestAnimationFrame;
    window.requestAnimationFrame = () => 0;
    const now = performance.now;
    const fixed = now.call(performance); performance.now = () => fixed;
    const signature = () => JSON.stringify({matrix: target.matrixWorld.elements,
      positions: Array.from(target.geometry.attributes.position.array),
      time: game.G.time, player: game.player.pos.toArray(),
      uniforms: Object.entries(target.material.uniforms).filter(([,u]) => typeof u.value === 'number')});
    const style = document.createElement('style');
    style.textContent = 'body * { visibility:hidden !important } canvas { visibility:visible !important }';
    document.head.append(style);
    window.__c02Pair = {target, camera, visibility, raf, now, signature, style, initial: null};
  });
  // A previously scheduled callback may run once. Wait for it to drain before
  // taking the reference signature; no game RAF can schedule another callback.
  await page.waitForTimeout(100);
  await page.evaluate(() => { window.__c02Pair.initial = window.__c02Pair.signature(); });
  try {
    for (const mode of ['original', 'ascii']) {
      await page.evaluate(mode => {
        const pair = window.__c02Pair, game = window.__isle;
        const toggle = document.querySelector('[data-real-ascii-toggle]');
        if ((toggle.getAttribute('aria-pressed') === 'true') !== (mode === 'ascii')) toggle.click();
        game.renderer.setRenderTarget(null);
        game.renderer.render(game.scene, pair.camera);
        if (pair.signature() !== pair.initial) throw Error('Target pose changed during pair');
      }, mode);
      await page.locator('canvas').first().screenshot({path: prefix + '-target-' + mode + '.png'});
      assert.equal(await page.evaluate(() => window.__c02Pair.signature() === window.__c02Pair.initial), true);
    }
    return await page.evaluate(() => ({sampling: 'isolated-frozen-direct-scene',
      target: window.__c02Pair.target.uuid, samePose: true, fps: null,
      identity: 'exact shader-anchor mesh; not identified as player/character'}));
  } finally {
    await page.evaluate(() => {
      const pair = window.__c02Pair;
      for (const [object, visible] of pair.visibility) object.visible = visible;
      window.requestAnimationFrame = pair.raf; performance.now = pair.now;
      pair.style.remove();
      delete window.__c02Pair;
    });
  }
}
