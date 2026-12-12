import {isDeepStrictEqual} from 'node:util';
import {VIEWPORTS} from './look-capture.mjs';

export const REFERENCE_SHA256 = '0fbe7dafab4df74eae51e0317a9e0afdf6826704b3a0a02b94a6d50d04bc8d5e';
const validHash = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const positive = value => Number.isFinite(value) && value > 0;
const fraction = value => Number.isFinite(value) && value >= 0 && value <= 1;

function validate(sample) {
  if (!sample || typeof sample.session !== 'string' || !sample.session.trim()) return 'Missing capture session';
  const pair = sample.capture;
  if (pair?.status !== 'CAPTURED') return pair?.reason || 'Missing captured pair';
  if (!isDeepStrictEqual(pair.original?.state, pair.ascii?.state) ||
      !pair.original?.state || !Object.keys(pair.original.state).length) return 'Scene signatures differ or are missing';
  for (const mode of ['original', 'ascii']) {
    const view = pair[mode];
    if (!Array.isArray(view.errors) || !positive(view.frameMs) || !positive(view.fps) ||
        !['drawCalls', 'triangles', 'programs'].every(key => Number.isSafeInteger(view.counters?.[key]) && view.counters[key] >= 0)) return 'Incomplete capture metrics';
    // requestAnimationFrame frequency alone does not prove the game rendered.
    if (!positive(view.renderFps)) return 'Missing actual rendered-frame FPS';
  }
  const {glyphs, colorDistance, primitiveCount, volumePassed, unsupportedMaterials} = sample.metrics || {};
  if (!glyphs || !Number.isSafeInteger(glyphs.cells) || glyphs.cells < 1 ||
      !Number.isSafeInteger(glyphs.matched) || glyphs.matched < 0 || glyphs.matched > glyphs.cells ||
      !fraction(glyphs.glyphFraction) || !fraction(glyphs.darkGlyphFraction) || glyphs.darkGlyphFraction > glyphs.glyphFraction ||
      Math.abs(glyphs.glyphFraction - glyphs.matched / glyphs.cells) > 1e-12 ||
      !positive(glyphs.meanInkPaperContrast) || glyphs.meanInkPaperContrast < 1 || !fraction(glyphs.meanCorrelation) ||
      !fraction(colorDistance) || !Number.isSafeInteger(primitiveCount) || primitiveCount < 0 ||
      typeof volumePassed !== 'boolean' || !Array.isArray(unsupportedMaterials)) return 'Missing or invalid visual measurements';
  if (!glyphs.matched) return 'No measurable glyphs';
  return null;
}

// Evaluates measurements only. The caller must capture both builds in the same
// browser session, measure their PNGs with look-metrics, and verify file hashes.
// This is not a release gate or a physical-phone performance certification.
export function compareLookMeasurements({referenceSha256, candidateSha256, reference, candidate} = {}) {
  const blocked = reason => ({schema: 'look-verdict/1', status: 'BLOCKED', reasons: [reason]});
  if (referenceSha256 !== REFERENCE_SHA256 || !validHash(candidateSha256)) return blocked('Unverified build identity');
  if (!Array.isArray(reference) || !Array.isArray(candidate) ||
      reference.length !== VIEWPORTS.length || candidate.length !== VIEWPORTS.length) return blocked('Both required viewports must be measured');
  const results = [];
  for (const viewport of VIEWPORTS) {
    const matching = samples => samples.filter(sample => isDeepStrictEqual(sample?.viewport, viewport));
    const refs = matching(reference), games = matching(candidate);
    if (refs.length !== 1 || games.length !== 1) return blocked('Missing or duplicate viewport');
    const ref = refs[0], game = games[0];
    const invalid = validate(ref) || validate(game);
    if (invalid) return blocked(invalid);
    if (ref.session !== game.session) return blocked('Reference and candidate used different capture sessions');
    if (ref.capture.original.errors.length || ref.capture.ascii.errors.length ||
        ref.metrics.primitiveCount || !ref.metrics.volumePassed || ref.metrics.unsupportedMaterials.length) return blocked('Reference checks did not pass');
    const reasons = [];
    const {original, ascii} = game.capture;
    if (original.errors.length || ascii.errors.length) reasons.push('Game emitted browser or WebGL errors');
    if (game.metrics.primitiveCount) reasons.push('Placeholder primitives detected');
    if (!game.metrics.volumePassed) reasons.push('Model-space volume check failed');
    if (game.metrics.unsupportedMaterials.length) reasons.push('Materials are not covered by the ASCII renderer');
    const atMost = (value, limit, reason) => { if (value > limit + 1e-12) reasons.push(reason); };
    const atLeast = (value, limit, reason) => { if (value + 1e-12 < limit) reasons.push(reason); };
    atMost(game.metrics.colorDistance, ref.metrics.colorDistance, 'Color drift exceeds reference');
    for (const key of ['glyphFraction', 'meanInkPaperContrast', 'meanCorrelation']) {
      atLeast(game.metrics.glyphs[key], ref.metrics.glyphs[key], key + ' is below reference');
    }
    atMost(game.metrics.glyphs.darkGlyphFraction, ref.metrics.glyphs.darkGlyphFraction, 'Bare glyphs on dark paper exceed reference');
    atMost(ascii.frameMs, original.frameMs * 1.15, 'ASCII frame time exceeds original by more than 15%');
    atLeast(ascii.renderFps, original.renderFps / 1.15, 'ASCII rendered FPS cost exceeds 15%');
    atLeast(ascii.renderFps, ref.capture.ascii.renderFps, 'Rendered FPS is below reference');
    for (const key of ['drawCalls', 'triangles', 'programs']) {
      atMost(ascii.counters[key], original.counters[key] * 1.15, key + ' exceeds original by more than 15%');
    }
    results.push({viewport, status: reasons.length ? 'REWORK' : 'PASS', reasons});
  }
  return {schema: 'look-verdict/1', referenceSha256, candidateSha256,
    status: results.some(result => result.status === 'REWORK') ? 'REWORK' : 'PASS', results};
}
