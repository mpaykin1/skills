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
const asciiButton = document.createElement('button');
asciiButton.type = 'button';
asciiButton.textContent = 'ASCII';
asciiButton.title = 'Переключить графику (X)';
asciiButton.setAttribute('aria-label', 'Графика ASCII');
asciiButton.setAttribute('aria-pressed', 'true');
Object.assign(asciiButton.style, {
  position: 'fixed', zIndex: 101, bottom: 'max(8px, env(safe-area-inset-bottom))',
  left: '50%', transform: 'translateX(-50%)', minHeight: '44px',
  padding: '0 12px', background: '#15161ff2', color: '#f7e4bd',
  border: '1px solid #aa9871', borderRadius: '4px', touchAction: 'manipulation',
});
function toggleAscii() {
  ascii.setEnabled(!ascii.enabled);
  asciiButton.setAttribute('aria-pressed', String(ascii.enabled));
  asciiButton.textContent = ascii.enabled ? 'ASCII' : 'Оригинал';
}
asciiButton.addEventListener('click', toggleAscii);
addEventListener('keydown', (event) => {
  if (event.code === 'KeyX' && !event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey) toggleAscii();
});
document.body.append(asciiButton);
let nextAsciiScan = 0;
function refreshAscii() {
  if (G.time < nextAsciiScan) return;
  nextAsciiScan = G.time + 0.2;
  ascii.scan(scene);
}
