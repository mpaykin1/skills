import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {categories} from '../../packages/meta-game-precision-guard/skills/meta-game-precision-guard/scripts/contract-guard/runner.mjs';
import {preflight} from './qa.mjs';

test('C06 consumes the real contract runner without treating plans as observations', async context => {
  const root = await mkdtemp(join(tmpdir(), 'qa-contracts-'));
  context.after(() => rm(root, {recursive: true, force: true}));
  const candidate = join(root, 'game.html'), path = join(root, 'contracts.json');
  const html = '<!doctype html><button>Start</button>';
  await writeFile(candidate, html);
  const candidateSha256 = createHash('sha256').update(html).digest('hex');
  // Independent synthetic design fixture; no real game acceptance is claimed.
  const design = {version: '1', game: 'fixture', revision: 'revision-1', designSource: 'fixture design',
    scope: categories.map(category => ({category, applicable: category === 'ui', basis: 'fixture scope'})),
    observations: [{id: 'screen', source: 'rendered screen', unit: 'state', method: 'observe after input'}],
    contracts: [{id: 'start', category: 'ui', source: 'fixture design', actor: 'player', object: 'start button',
      classification: 'interface', allowed: true, preconditions: [], routePolicy: 'not-applicable', thresholds: [],
      observations: ['screen'], outcomes: [{id: 'playing', description: 'game is playable', observations: ['screen']}],
      scenarios: [{id: 'tap-start', condition: 'normal', description: 'tap Start once', routeBranch: 'not-applicable',
        actions: [{id: 'tap', command: 'tap Start', parameters: {}}], expects: ['playing'], samples: []}]}]};
  const contracts = {path, game: 'fixture', revision: 'revision-1', candidateSha256};
  const run = () => preflight({baseline: candidate, candidate, selectedProfiles: [], contracts});
  await writeFile(path, JSON.stringify(design));
  const result = await run();
  assert.equal(result.status, 'pending');
  assert.equal(result.gameplay.plan.status, 'CONTRACT_VALID_RUNTIME_UNVERIFIED');
  assert.equal(result.gameplay.plan.cases[0].scenarioId, 'tap-start');
  assert.equal(result.gameplay.plan.contractHash, createHash('sha256').update(JSON.stringify(design)).digest('hex'));
  contracts.revision = 'wrong';
  assert.equal((await run()).status, 'blocked');
  contracts.revision = 'revision-1'; contracts.candidateSha256 = 'a'.repeat(64);
  assert.equal((await run()).status, 'blocked');
  contracts.candidateSha256 = candidateSha256;
  design.contracts[0].scenarios[0].expects = ['unknown'];
  await writeFile(path, JSON.stringify(design));
  assert.equal((await run()).status, 'blocked');
});
