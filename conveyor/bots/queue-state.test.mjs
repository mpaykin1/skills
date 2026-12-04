import test from 'node:test';
import assert from 'node:assert/strict';
import {STAGES, validateQueue, nextStage, applyResult} from './queue-state.mjs';
const game = stage => ({id:'demo',stage});
const result = (stage,status,extra={}) => ({id:'demo',stage,status,...extra});
const queue = (...games) => ({schema:'conveyor/1',stages:[...STAGES],games});
test('reject malformed queue, traversal, duplicate IDs and unknown stages', () => {
  for (const invalid of [null,{},queue(game('bogus')),queue({id:'../demo',stage:'look'}),queue(game('look'),game('qa')),{...queue(),stages:[]}])
    assert.throws(() => validateQueue(invalid), TypeError);
  assert.equal(validateQueue(queue()).games.length,0);
});
test('only explicit outcomes of current automated stage advance', () => {
  for (const [stage,status,target] of [['inbox','PASS','look'],['ascii','PASS','look'],['look','PASS','levels'],['look','FAIL','rework'],['qa','PASS','done'],['qa','FAIL','improve']])
    assert.equal(nextStage(game(stage),result(stage,status)),target);
  for (const stage of STAGES) {
    for (const status of ['BLOCKED','ERROR','UNKNOWN',undefined])
      assert.equal(nextStage(game(stage),result(stage,status)),stage);
    assert.equal(nextStage(game(stage),result(stage,'PASS',{id:'wrong'})),stage);
    assert.equal(nextStage(game(stage),result('wrong','PASS')),stage);
  }
  assert.equal(nextStage(game('done'),result('done','PASS')),'done');
  assert.equal(nextStage(game('inbox'),result('inbox','FAIL')),'inbox');
});
test('manual work requires confirmation and distinct valid digests', () => {
  const proof={confirmed:true,inputSha256:'a'.repeat(64),outputSha256:'b'.repeat(64)};
  for (const [stage,target] of [['rework','ascii'],['levels','improve'],['improve','qa']]) {
    assert.equal(nextStage(game(stage),result(stage,'PASS')),stage);
    assert.equal(nextStage(game(stage),result(stage,'PASS',{...proof,confirmed:false})),stage);
    assert.equal(nextStage(game(stage),result(stage,'PASS',{...proof,outputSha256:proof.inputSha256})),stage);
    assert.equal(nextStage(game(stage),result(stage,'PASS',{...proof,outputSha256:42})),stage);
    assert.equal(nextStage(game(stage),result(stage,'PASS',proof)),target);
  }
});
test('update one game immutably; stale result is a no-op', () => {
  const initial=queue(game('look'),{id:'other',stage:'look'});
  const updated=applyResult(initial,result('look','PASS'));
  assert.equal(initial.games[0].stage,'look');
  assert.equal(updated.games[0].stage,'levels');
  assert.strictEqual(updated.games[1],initial.games[1]);
  assert.strictEqual(applyResult(updated,result('look','PASS')),updated);
});
