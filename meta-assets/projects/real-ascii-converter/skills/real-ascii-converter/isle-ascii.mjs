// Inserted into the standalone copy after its scene and effects are constructed.
hero.userData.asciiSkip = true; // The source hero is an animated billboard.
const ascii = createAsciiConverter(THREE, {
  density: 1.1,
  paper: 0.68,
  ink: 1.8,
  resolve(material) {
    if (material === water.material || material.vertexShader === WATER_VERT) return 'water';
    return material === terrainMat || material.vertexShader === AG_GROUND_V ? 'stone' : 'default';
  },
  resolveShader(material) {
    if (material.vertexShader === AG_GROUND_V) {
      return {
        vertexAnchor: 'vW=p+aPos;',
        fragmentAnchor: 'gl_FragColor=vec4(o,1.);',
        position: 'vW',
        normal: 'vec3(0.0, 1.0, 0.0)',
      };
    }
    if (material.vertexShader === PART_VERT || material.vertexShader === FLY_VERT) {
      return { point: true, fragmentAnchor: 'gl_FragColor = vec4(vColor, a);' };
    }
    if (material.vertexShader === WATER_VERT) {
      return {
        vertexAnchor: 'vWorld = wp.xyz;',
        fragmentAnchor: 'gl_FragColor = vec4(col, alpha);',
      };
    }
    if (material.vertexShader.includes('attribute vec3 aCol; attribute float aEm; attribute float aAo;')) {
      return {
        vertexAnchor: 'vW=wp.xyz;',
        fragmentAnchor: 'gl_FragColor=vec4(oc+em*(1.-fg*.62),1.);',
      };
    }
    return null;
  },
});
const monochrome = attachMonochromePass(composer, ShaderPass);
monochrome.setEnabled(false);

const asciiControls = document.createElement('div');
Object.assign(asciiControls.style, {
  position: 'fixed', zIndex: 101, bottom: 'max(8px, env(safe-area-inset-bottom))',
  left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: '6px',
});
function graphicsButton(label, shortcut, text, active) {
  const button = document.createElement('button');
  button.type = 'button';
  button.title = `${label} (${shortcut})`;
  button.textContent = text;
  button.setAttribute('aria-label', label);
  button.setAttribute('aria-pressed', String(active));
  Object.assign(button.style, {
    minHeight: '44px', padding: '0 10px', background: '#15161ff2', color: '#f7e4bd',
    border: '1px solid #aa9871', borderRadius: '4px', touchAction: 'manipulation',
  });
  asciiControls.append(button);
  return button;
}
const asciiButton = graphicsButton('Графика ASCII', 'X', 'ASCII', true);
const monoButton = graphicsButton('Чёрно-белая графика', 'G', 'Ч/Б', false);
let monochromeSelected = false;
function refreshGraphicsMode() {
  monochrome.setEnabled(ascii.enabled && monochromeSelected);
  monoButton.hidden = !ascii.enabled;
  monoButton.setAttribute('aria-pressed', String(monochromeSelected));
  asciiButton.setAttribute('aria-pressed', String(ascii.enabled));
  asciiButton.textContent = ascii.enabled ? 'ASCII' : 'Оригинал';
}
asciiButton.addEventListener('click', () => {
  ascii.setEnabled(!ascii.enabled);
  refreshGraphicsMode();
});
monoButton.addEventListener('click', () => {
  monochromeSelected = !monochromeSelected;
  refreshGraphicsMode();
});
addEventListener('keydown', (event) => {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.code === 'KeyX') asciiButton.click();
  if (event.code === 'KeyG' && ascii.enabled) monoButton.click();
});
document.body.append(asciiControls);
let nextAsciiScan = 0;
function refreshAscii() {
  ascii.update(G.time);
  if (G.time < nextAsciiScan) return;
  nextAsciiScan = G.time + 0.2;
  ascii.scan(scene);
}
