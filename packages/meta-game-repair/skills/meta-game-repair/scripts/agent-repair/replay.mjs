import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const [file,trace]=process.argv.slice(2);assert(file&&trace,'adapter and trace JSON required');
const adapter=(await import(pathToFileURL(resolve(file)).href)).default;
const source=JSON.parse(await readFile(trace,'utf8'));const sequence=Array.isArray(source)?source:source.sequence;
assert(Array.isArray(sequence)&&sequence.length<=1000,'invalid sequence');
const game=await adapter.create();
try{
 let model=await adapter.initialModel(),before=await game.snapshot();
 await adapter.check({model,before:null,after:before,action:null});
 for(const action of sequence){model=await adapter.stepModel(model,action);await game.act(action);const after=await game.snapshot();await adapter.check({model,before,after,action});before=after;}
 const v=await adapter.explore({snapshot:before,model});
 assert.equal(typeof v.goal,'boolean');assert.equal(typeof v.oracle,'boolean');
 console.log(JSON.stringify({status:v.goal&&v.oracle?'goal_reached':'goal_not_confirmed',steps:sequence.length}));
 if(!v.goal||!v.oracle)process.exitCode=1;
}finally{await game.close();}
