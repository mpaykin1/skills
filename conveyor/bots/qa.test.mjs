import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { preflight } from './qa.mjs';

const directory = await mkdtemp(join(tmpdir(), 'conveyor-qa-'));
const baseline = join(directory, 'baseline.html');
const candidate = join(directory, 'broken.html');
const viewport = '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">';
try {
  await writeFile(baseline, viewport + '<style>html,body{margin:0;overflow:hidden}</style>');
  await writeFile(candidate, viewport + '<div style="height:200vh"></div>'
    + '<script>P = 7; throw Error("QA deliberate mutation");</script>');

  const clean = await preflight({ baseline, candidate: baseline });
  assert.equal(clean.status, 'pending', JSON.stringify(clean.checks));
  assert.equal(clean.checks.length, 4);
  assert.ok(clean.checks.every(check => check.errors.length === 0));

  const broken = await preflight({ baseline, candidate });
  assert.equal(broken.status, 'fail');
  assert.ok(broken.errors.includes('HTML больше исходной версии'));
  for (const check of broken.checks) {
    assert.ok(check.errors.includes('QA deliberate mutation'), JSON.stringify(check));
    assert.ok(check.errors.some(error => error.includes('прокручивается')), JSON.stringify(check));
  }
  assert.ok(broken.checks.find(check => check.profile === 'webkit-iphone').errors
    .some(error => error.includes('Игра перезаписала занятые имена: P')));
  console.log('QA preflight: four profiles detected the runtime and screen regression');
} finally {
  await rm(directory, { recursive: true, force: true });
}
