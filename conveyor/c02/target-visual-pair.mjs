import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';

// Isolated direct-scene diagnostic, not the game's camera/compositor or FPS.
export async function captureTargetPair(page, prefix, targetKind = 'shader', compareSkin = false, view = 'isolated') {
  assert.ok(prefix, 'A screenshot prefix is required for the target pair');
  assert.ok(['shader', 'hero'].includes(targetKind));
  assert.ok(!compareSkin || targetKind === 'hero', 'Skin comparison requires the source-bound hero');
  assert.ok(['isolated', 'game'].includes(view), 'Unknown target capture view');
  await page.evaluate(({targetKind, view}) => {
    const game = window.__isle, T = game.THREE;
    if (view === 'game' && typeof window.__c02RenderCompositor !== 'function') throw Error('Pinned compositor fixture required');
    const candidates = [];
    game.scene.traverse(object => {
      const material = object.material;
      const matches = targetKind === 'hero'
        ? object.geometry === game.heroGeo && material?.map === game.heroTex
        : material?.isShaderMaterial
          && material.vertexShader.includes('vC=aCol; vE=aEm; vA=aAo; gl_Position=projectionMatrix*viewMatrix*wp;')
          && material.fragmentShader.includes('gl_FragColor=vec4(applyFog(lit,em,vW),1.);');
      if (object.isMesh && matches && object.visible) {
        let visible = true;
        for (let parent = object.parent; parent; parent = parent.parent) visible &&= parent.visible;
        if (visible) candidates.push(object);
      }
    });
    if (!candidates.length) throw Error('No visible target shader mesh');
    if (targetKind === 'hero' && candidates.length !== 1) throw Error('Hero binding is not unique');
    game.scene.updateMatrixWorld(true);
    const target = candidates[0], box = new T.Box3().setFromObject(target);
    const center = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3());
    if (box.isEmpty() || !Number.isFinite(size.length()) || size.length() <= 0) throw Error('Invalid target bounds');
    const camera = game.camera.clone(), radius = size.length() / 2;
    const angle = Math.min(camera.fov * Math.PI / 360,
      Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect));
    const distance = radius / Math.sin(angle) * 1.15;
    camera.position.copy(center).add(game.camera.position.clone().sub(center).normalize().multiplyScalar(distance));
    camera.near = Math.max(.001, distance - radius * 2);
    camera.far = distance + radius * 4;
    camera.lookAt(center); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
    const visibility = [];
    game.scene.traverse(object => {
      if (view === 'isolated' && object.geometry && object.material && object !== target) {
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
      time: game.G.time, player: game.player.pos.toArray(), camera: game.camera.position.toArray(),
      quaternion: game.camera.quaternion.toArray(),
      uniforms: Object.entries(target.material.uniforms || {}).filter(([,u]) => typeof u.value === 'number')});
    const style = document.createElement('style');
    game.canvas.dataset.c02TargetCanvas = '';
    style.textContent = 'body * { visibility:hidden !important } canvas[data-c02-target-canvas] { visibility:visible !important }';
    document.head.append(style);
    const profile = Object.getOwnPropertyDescriptor(target.userData, 'asciiMaterial');
    const sourceMaterial = target.material;
    const restoreProfile = () => {
      if (profile) Object.defineProperty(target.userData, 'asciiMaterial', profile);
      else delete target.userData.asciiMaterial;
      const restored = Object.getOwnPropertyDescriptor(target.userData, 'asciiMaterial');
      if (profile ? !restored || Object.keys(profile).some(key => restored[key] !== profile[key]) : restored) {
        throw Error('Hero profile descriptor was not restored');
      }
    };
    window.__c02Pair = {target, camera, visibility, raf, now, signature, style, targetKind, view,
      restoreProfile, sourceMaterial, skinMaterial: null, initial: null};
  }, {targetKind, view});
  // A previously scheduled callback may run once. Wait for it to drain before
  // taking the reference signature; no game RAF can schedule another callback.
  await page.waitForTimeout(100);
  await page.evaluate(() => { window.__c02Pair.initial = window.__c02Pair.signature(); });
  try {
    const frames = [];
    for (const mode of compareSkin ? ['original', 'ascii', 'skin'] : ['original', 'ascii']) {
      const encoded = await page.evaluate(mode => {
        const pair = window.__c02Pair, game = window.__isle;
        const toggle = document.querySelector('[data-real-ascii-toggle]');
        if (mode === 'skin') {
          pair.target.userData.asciiMaterial = 'skin';
          // scan() retains each object's original/converted pair. A fresh
          // diagnostic source material forces classification without editing
          // the universal converter or reusing its cached default binding.
          pair.skinMaterial ||= pair.sourceMaterial.clone();
          pair.target.material = pair.skinMaterial;
        } else { pair.restoreProfile(); pair.target.material = pair.sourceMaterial; }
        if ((toggle.getAttribute('aria-pressed') === 'true') !== (mode !== 'original')) toggle.click();
        game.renderer.setRenderTarget(null);
        if (pair.view === 'game') window.__c02RenderCompositor();
        else game.renderer.render(game.scene, pair.camera);
        if (pair.signature() !== pair.initial) {
          const before = JSON.parse(pair.initial), after = JSON.parse(pair.signature());
          throw Error('Target pose changed during pair: ' + Object.keys(before)
            .filter(key => JSON.stringify(before[key]) !== JSON.stringify(after[key])).join(', '));
        }
        // Export in the same task as the actual draw. A page screenshot can
        // capture WebKit's preceding compositor frame even after GPU finish.
        game.renderer.getContext().finish();
        return game.canvas.toDataURL('image/png');
      }, mode);
      assert.ok(encoded.startsWith('data:image/png;base64,'));
      const png = Buffer.from(encoded.split(',')[1], 'base64'); frames.push(png);
      await writeFile(prefix + '-target-' + mode + '.png', png);
      assert.equal(await page.evaluate(() => window.__c02Pair.signature() === window.__c02Pair.initial), true);
    }
    assert.notDeepEqual(frames[0], frames[1], 'Native original/ASCII target frames must differ');
    if (compareSkin) assert.notDeepEqual(frames[1], frames[2], 'Skin experiment must differ from the source profile');
    return await page.evaluate(compareSkin => ({sampling: window.__c02Pair.view === 'game' ? 'frozen-source-camera-and-compositor' : 'isolated-frozen-direct-scene',
      target: window.__c02Pair.target.uuid, samePose: true, fps: null,
      modes: compareSkin ? ['original', 'ascii', 'skin-experiment'] : ['original', 'ascii'],
      capture: 'same-task-native-webgl-canvas', width: window.__isle.canvas.width, height: window.__isle.canvas.height,
      identity: window.__c02Pair.targetKind === 'hero' ? 'source heroGeo + heroTex' : 'exact shader-anchor mesh; not identified as player/character'}), compareSkin);
  } finally {
    await page.evaluate(() => {
      const pair = window.__c02Pair;
      pair.restoreProfile();
      pair.target.material = pair.sourceMaterial;
      pair.skinMaterial?.dispose();
      for (const [object, visible] of pair.visibility) object.visible = visible;
      window.requestAnimationFrame = pair.raf; performance.now = pair.now;
      pair.style.remove();
      delete window.__isle.canvas.dataset.c02TargetCanvas;
      delete window.__c02Pair;
    });
  }
}
