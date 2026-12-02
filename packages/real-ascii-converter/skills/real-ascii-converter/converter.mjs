// Compatibility entry point for v0.6 consumers.
import { createAsciiConverter } from './three-ascii.mjs';

export { inventory } from './surface.mjs';
export { createSpatialIndex, optimizeCopy } from './pipeline.mjs';

export function createConverter(THREE, { onUnsupported = () => {}, densityScale = 1, monochrome = true } = {}) {
  const converter = createAsciiConverter(THREE, {
    monochrome,
    semanticDensity: true,
    paper: 0.18,
    resolve: (material, object) => object.userData?.asciiMaterial ?? material.userData?.asciiMaterial ?? 'stone',
    onUnsupported: (material, object, reason) => onUnsupported(object, material, reason),
  });
  const setAbsoluteDensity = converter.setDensity;
  converter.setDensity = scale => setAbsoluteDensity(12 * scale);
  converter.setDensity(densityScale);
  return converter;
}
