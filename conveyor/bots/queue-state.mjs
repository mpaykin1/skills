// Pure stage machine. Adapters must bind results to the current game and stage.
export const STAGES = Object.freeze(['inbox','ascii','look','rework','levels','improve','qa','done']);
const ID = /^[a-z0-9][a-z0-9_-]{0,79}$/;
const SHA = /^[a-f0-9]{64}$/;
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x);
export function validateQueue(queue) {
  if (!record(queue) || queue.schema !== 'conveyor/1' || !Array.isArray(queue.games))
    throw new TypeError('Invalid conveyor/1 queue');
  if (!Array.isArray(queue.stages) || queue.stages.length !== STAGES.length ||
      STAGES.some((stage, i) => queue.stages[i] !== stage))
    throw new TypeError('Invalid conveyor stage declaration');
  const seen = new Set();
  for (const game of queue.games) {
    if (!record(game) || typeof game.id !== 'string' || !ID.test(game.id) ||
        !STAGES.includes(game.stage) || seen.has(game.id))
      throw new TypeError('Invalid or duplicate game ID/stage');
    seen.add(game.id);
  }
  return queue;
}
export function nextStage(game, result) {
  if (!record(game) || typeof game.id !== 'string' || !ID.test(game.id) || !STAGES.includes(game.stage))
    throw new TypeError('Invalid game');
  if (!record(result) || result.id !== game.id || result.stage !== game.stage)
    return game.stage;
  switch (game.stage) {
    case 'inbox':
    case 'ascii': return result.status === 'PASS' ? 'look' : game.stage;
    case 'look': return result.status === 'PASS' ? 'levels' : result.status === 'FAIL' ? 'rework' : game.stage;
    case 'qa': return result.status === 'PASS' ? 'done' : result.status === 'FAIL' ? 'improve' : game.stage;
    case 'rework':
    case 'levels':
    case 'improve':
      if (result.status !== 'PASS' || result.confirmed !== true ||
          typeof result.inputSha256 !== 'string' || !SHA.test(result.inputSha256) ||
          typeof result.outputSha256 !== 'string' || !SHA.test(result.outputSha256) ||
          result.inputSha256 === result.outputSha256) return game.stage;
      return {rework:'ascii',levels:'improve',improve:'qa'}[game.stage];
    default: return game.stage;
  }
}
export function applyResult(queue, result) {
  validateQueue(queue);
  if (!record(result)) return queue;
  const game = queue.games.find(item => item.id === result.id);
  if (!game) return queue;
  const stage = nextStage(game, result);
  if (stage === game.stage) return queue;
  return {...queue, games: queue.games.map(item => item === game ? {...item, stage} : item)};
}
