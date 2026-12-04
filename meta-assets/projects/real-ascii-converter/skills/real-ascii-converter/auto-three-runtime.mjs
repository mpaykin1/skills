import {createAsciiConverter} from './three-ascii.mjs';
import {resolveObserverV7Shader} from './observer-v7-shaders.mjs';

const scenes = new WeakMap();
const unsupported = new Set();
let enabled = true;
let frames = 0;

const toggle = document.createElement('button');
toggle.type = 'button';
toggle.dataset.realAsciiToggle = '';
toggle.textContent = 'Оригинал';
toggle.setAttribute('aria-pressed', 'true');
if (REAL_ASCII_OBSERVER_V7) {
  toggle.style.cssText = 'min-height:44px;padding:6px 12px';
} else {
  toggle.style.cssText = 'position:fixed;z-index:2147483647;right:8px;top:8px;padding:8px 12px;background:#101418;color:white;border:1px solid #aab3bd;border-radius:5px';
}
toggle.addEventListener('click', () => {
  enabled = !enabled;
  toggle.textContent = enabled ? 'Оригинал' : 'ASCII';
  toggle.setAttribute('aria-pressed', String(enabled));
});

export function renderWithAscii(three, scene, render) {
  if (!scene?.isScene) return render();
  if (!toggle.isConnected) {
    const menu = REAL_ASCII_OBSERVER_V7 && document.querySelector('#v5Menu .v5-controls');
    if (menu) menu.prepend(toggle);
    else document.body?.append(toggle);
  }
  frames++;
  if (!enabled) return render();

  let state = scenes.get(scene);
  if (!state) {
    state = {
      active: false,
      converter: createAsciiConverter(three, {
        mode: 'replace',
        resolveShader: REAL_ASCII_OBSERVER_V7 ? resolveObserverV7Shader : undefined,
        onUnsupported(material, object, reason) {
          unsupported.add(JSON.stringify({material: material.name || material.type, object: object.name || object.type, reason}));
        },
      }),
    };
    scenes.set(scene, state);
  }
  if (state.active) return render();
  state.active = true;
  try {
    state.converter.update(performance.now() / 1000);
    state.converter.scan(scene).setEnabled(true);
    return render();
  } finally {
    state.active = false;
    state.converter.setEnabled(false);
    toggle.dataset.frames = String(frames);
    toggle.dataset.unsupported = JSON.stringify([...unsupported].map((item) => JSON.parse(item)));
  }
}
