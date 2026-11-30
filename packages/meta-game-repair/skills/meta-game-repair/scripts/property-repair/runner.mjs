import * as fc from 'fast-check';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// The adapter drives the actual authorized game. It supplies independent rules,
// not a synthetic substitute game or a model cloned from the buggy runtime.
export async function run(adapter, {seed, path, numRuns=40, maxActions=30}={}) {
  assert(Number.isSafeInteger(numRuns) && numRuns>0 && numRuns<=500);
  assert(Number.isSafeInteger(maxActions) && maxActions>0 && maxActions<=200);
  assert(seed===undefined || Number.isSafeInteger(seed));
  assert(path===undefined || (typeof path==='string' && seed!==undefined));
  for (const k of ['create','initialModel','stepModel','check']) assert.equal(typeof adapter[k], 'function', `adapter.${k}`);
  const actions=adapter.actions(fc);
  const prop=fc.asyncProperty(fc.array(actions,{minLength:1,maxLength:maxActions}), async (seq)=>{
    const game=await adapter.create(); // fresh browser context / game session per sequence
    try {
      for(const k of ['act','snapshot','close']) assert.equal(typeof game[k], 'function', `game.${k}`);
      let model=await adapter.initialModel();
      let before=await game.snapshot();
      await adapter.check({model,after:before,before:null,action:null});
      for(const action of seq){
        // stepModel must encode legal/no-op behavior independently of real game.
        model=await adapter.stepModel(model,action);
        await game.act(action);
        const after=await game.snapshot();
        await adapter.check({model,before,after,action});
        before=after;
      }
    } finally { await game.close(); }
  });
  const result=await fc.check(prop,{numRuns,...(seed===undefined?{}:{seed}),...(path===undefined?{}:{path})});
  return {failed:result.failed,interrupted:result.interrupted,seed:result.seed,path:result.counterexamplePath,sequence:result.counterexample?.[0]??null,runs:result.numRuns,shrinks:result.numShrinks,error:result.errorInstance?.message??null};
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const [file,opts='{}']=process.argv.slice(2);
  if(!file) throw new Error('Usage: node runner.mjs /absolute/authorized/adapter.mjs \'{"seed":123}\'');
  const adapter=(await import(pathToFileURL(resolve(file)).href)).default;
  const result=await run(adapter,JSON.parse(opts));
  console.log(JSON.stringify(result));
  if(result.failed||result.interrupted) process.exitCode=1;
}
