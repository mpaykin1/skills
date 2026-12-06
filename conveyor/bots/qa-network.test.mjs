import assert from 'node:assert/strict';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {chromium} from '../../meta-assets/projects/real-ascii-converter/skills/real-ascii-converter/node_modules/playwright-core/index.mjs';
import {preflight} from './qa.mjs';

test('QA rejects WebSocket attempts without connecting to the external server', async context => {
  const root = await mkdtemp(join(tmpdir(), 'qa-network-'));
  context.after(() => rm(root, {recursive: true, force: true}));
  const baseline = join(root, 'baseline.html'), candidate = join(root, 'candidate.html');
  const prefix = '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;overflow:hidden}</style>';
  await writeFile(baseline, prefix + '<!--' + ' '.repeat(500) + '-->');
  await writeFile(candidate, prefix + '<script>new WebSocket("wss://blocked.invalid/game");</script>');
  const selectedProfiles = [{name: 'chromium-390x844', engine: chromium,
    options: {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true}}];
  const clean = await preflight({baseline, candidate: baseline, selectedProfiles});
  assert.equal(clean.status, 'pending', JSON.stringify(clean));
  const broken = await preflight({baseline, candidate, selectedProfiles});
  assert.equal(broken.status, 'fail', JSON.stringify(broken));
  assert.deepEqual(broken.errors, []); // A network failure, not the byte budget.
  assert.ok(broken.checks[0].errors.some(error => error.includes('Внешний WebSocket: wss://blocked.invalid/game')));
});
