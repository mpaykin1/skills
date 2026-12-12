import assert from 'node:assert/strict';
import {test} from 'node:test';
import {compareLookMeasurements, REFERENCE_SHA256} from './look-verdict.mjs';
import {VIEWPORTS} from './look-capture.mjs';

// Synthetic measurements test the decision logic, not any game's quality.
function fixture() {
  const samples = () => VIEWPORTS.map(viewport => {
    const render = () => ({state: {camera: [0, 1, 2], time: 10}, errors: [],
      frameMs: 20, fps: 50, renderFps: 50,
      counters: {drawCalls: 20, triangles: 1000, programs: 20}});
    return {viewport, session: 'same-run-chromium',
      capture: {status: 'CAPTURED', original: render(), ascii: render()},
      metrics: {glyphs: {cells: 100, matched: 80, glyphFraction: .8,
        darkGlyphFraction: .1, meanInkPaperContrast: 3, meanCorrelation: .9},
      colorDistance: .1, primitiveCount: 0, volumePassed: true, unsupportedMaterials: []}};
  });
  return {referenceSha256: REFERENCE_SHA256, candidateSha256: 'a'.repeat(64),
    reference: samples(), candidate: samples()};
}

test('matching measured pairs pass in both viewports without changing inputs', () => {
  const input = fixture(), before = structuredClone(input);
  const result = compareLookMeasurements(input);
  assert.equal(result.status, 'PASS');
  assert.equal(result.results.length, 2);
  assert.deepEqual(input, before);
});

test('missing identities, viewports, measurements or rendered FPS block advancement', () => {
  const mutations = [
    input => { input.referenceSha256 = 'b'.repeat(64); },
    input => { input.candidateSha256 = ''; },
    input => { input.candidate.pop(); },
    input => { input.candidate[1] = structuredClone(input.candidate[0]); },
    input => { input.candidate[0].session = 'different-run'; },
    input => { input.candidate[0].capture.status = 'BLOCKED'; },
    input => { input.candidate[0].capture.ascii.state.time++; },
    input => { delete input.candidate[0].capture.ascii.renderFps; },
    input => { input.candidate[0].capture.ascii.renderFps = NaN; },
    input => { input.candidate[0].metrics.glyphs.meanInkPaperContrast = null; },
    input => { input.candidate[0].metrics.glyphs.matched = 0; },
    input => { delete input.candidate[0].metrics.volumePassed; },
    input => { delete input.candidate[0].metrics.unsupportedMaterials; },
    input => { input.reference[0].capture.ascii.errors.push('reference shader error'); },
  ];
  for (const mutate of mutations) {
    const input = fixture(); mutate(input);
    assert.equal(compareLookMeasurements(input).status, 'BLOCKED', mutate.toString());
  }
});

test('visual regressions and browser errors request rework', () => {
  const mutations = [
    sample => { sample.capture.ascii.errors.push('shader compile failed'); },
    sample => { sample.metrics.primitiveCount = 1; },
    sample => { sample.metrics.volumePassed = false; },
    sample => { sample.metrics.unsupportedMaterials.push('ShaderMaterial'); },
    sample => { sample.metrics.colorDistance = .11; },
    sample => { sample.metrics.glyphs.matched = 79; sample.metrics.glyphs.glyphFraction = .79; },
    sample => { sample.metrics.glyphs.meanInkPaperContrast = 2.9; },
    sample => { sample.metrics.glyphs.meanCorrelation = .89; },
    sample => { sample.metrics.glyphs.darkGlyphFraction = .11; },
  ];
  for (const mutate of mutations) {
    const input = fixture(); mutate(input.candidate[1]);
    const verdict = compareLookMeasurements(input);
    assert.equal(verdict.status, 'REWORK', mutate.toString());
    assert.equal(verdict.results[0].status, 'PASS');
    assert.ok(verdict.results[1].reasons.length);
  }
});

test('15 percent cost boundary is inclusive; higher costs request rework', () => {
  for (const key of ['drawCalls', 'triangles', 'programs']) {
    const input = fixture(), ascii = input.candidate[0].capture.ascii;
    ascii.counters[key] *= 1.15;
    // Keep integer counters at the exact boundary despite floating-point math.
    ascii.counters[key] = Math.round(ascii.counters[key]);
    assert.equal(compareLookMeasurements(input).status, 'PASS');
    ascii.counters[key]++;
    assert.equal(compareLookMeasurements(input).status, 'REWORK');
  }
  const input = fixture(), ascii = input.candidate[0].capture.ascii;
  ascii.frameMs = 23;
  assert.equal(compareLookMeasurements(input).status, 'PASS');
  ascii.frameMs = 23.01;
  assert.equal(compareLookMeasurements(input).status, 'REWORK');
  const slow = fixture();
  slow.candidate[0].capture.ascii.renderFps = 30;
  assert.equal(compareLookMeasurements(slow).status, 'REWORK');
});
