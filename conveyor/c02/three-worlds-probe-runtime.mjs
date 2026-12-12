import {renderWithAscii as renderBase} from '../../meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/auto-three-runtime.mjs';
import {createNormalGeometryScope} from './normal-geometry-scope.mjs';

const normals = createNormalGeometryScope();
export function renderWithAscii(three, scene, render) {
  if (scene !== globalThis.__isle?.scene) return renderBase(three, scene, render);
  const toggle = document.querySelector('[data-real-ascii-toggle]');
  const enabled = !toggle || toggle.getAttribute('aria-pressed') === 'true';
  return normals.render(scene, () => renderBase(three, scene, render), enabled);
}
addEventListener('pagehide', () => normals.dispose());
