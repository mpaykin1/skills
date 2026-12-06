import {readFile} from 'node:fs/promises';

// Reuse the existing guard's schema and semantic planner. A plan describes
// expected observations; it never counts as runtime evidence or a QA pass.
export async function prepareGameplayPlan(contracts, actualCandidateSha256) {
  if (!contracts || typeof contracts.path !== 'string' || !contracts.path ||
      typeof contracts.game !== 'string' || !contracts.game.trim() ||
      typeof contracts.revision !== 'string' || !contracts.revision.trim() ||
      !/^[a-f0-9]{64}$/.test(contracts.candidateSha256 || '') ||
      contracts.candidateSha256 !== actualCandidateSha256) {
    throw Error('Missing or mismatched gameplay contract context');
  }
  const data = JSON.parse(await readFile(contracts.path, 'utf8'));
  if (data.game !== contracts.game || data.revision !== contracts.revision) {
    throw Error('Gameplay contracts belong to a different game or revision');
  }
  const {makePlan} = await import('../../packages/meta-game-precision-guard/skills/meta-game-precision-guard/scripts/contract-guard/runner.mjs');
  return makePlan(data);
}
