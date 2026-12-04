import * as THREE from 'three';
import { createAsciiConverter } from '../three-ascii.mjs';

// A five-pixel cell rendered at 3×. Give each cell a deliberately busy texture.
window.checkAsciiCells = () => {
  const cells = 8;
  const size = cells * 15;
  const textureSize = 128;
  const data = new Uint8Array(textureSize * textureSize * 4);
  for (let y = 0; y < textureSize; y++) {
    for (let x = 0; x < textureSize; x++) {
      const value = (x + y) % 2 === 0 ? 60 : 100;
      data.set([value, value + 35, value + 60, 255], (y * textureSize + x) * 4);
    }
  }

  const map = new THREE.DataTexture(data, textureSize, textureSize);
  map.needsUpdate = true;
  const geometry = new THREE.PlaneGeometry(cells, cells);
  const material = new THREE.MeshBasicMaterial({ map, toneMapped: false });
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(geometry, material));
  const camera = new THREE.OrthographicCamera(-4, 4, 4, -4, 0.1, 10);
  camera.position.z = 2;
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setSize(size, size);
  const converter = createAsciiConverter(THREE, { density: 1 });
  const read = () => {
    renderer.render(scene, camera);
    const gl = renderer.getContext();
    const pixels = new Uint8Array(size * size * 4);
    gl.readPixels(0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    return pixels;
  };
  const original = read();
  converter.scan(scene);
  const ascii = read();

  function measure(pixels) {
    let flatFields = 0, outlinedGlyphs = 0;
    for (let cy = 0; cy < cells; cy++) for (let cx = 0; cx < cells; cx++) {
      const red = (x, y) => pixels[((cy * 15 + y) * size + cx * 15 + x) * 4];
      const boundary = [];
      const interior = [];
      for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) {
        if (x === 0 || x === 14 || y === 0 || y === 14) boundary.push(red(x, y));
        else interior.push(red(x, y));
      }
      const floor = Math.min(...boundary);
      const flat = Math.max(...boundary) - floor <= 3;
      if (flat) flatFields++;
      const top = Math.max(...interior);
      const cut = floor + (top - floor) * 0.65;
      let contiguous = 0;
      for (let y = 2; y < 13; y++) for (let x = 2; x < 13; x++) {
        if (red(x, y) >= cut && (red(x + 1, y) >= cut || red(x, y + 1) >= cut)) contiguous++;
      }
      if (flat && top - floor >= 12 && contiguous >= 5 && interior.filter(value => value <= floor + 3).length >= 10) {
        outlinedGlyphs++;
      }
    }
    return { flatFields, outlinedGlyphs };
  }

  const result = { cells: cells * cells, original: measure(original), ascii: measure(ascii),
    png: renderer.domElement.toDataURL('image/png') };
  converter.dispose();
  material.dispose();
  geometry.dispose();
  map.dispose();
  renderer.dispose();
  return result;
};
