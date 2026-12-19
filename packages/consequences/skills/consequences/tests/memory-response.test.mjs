import test from 'node:test';import assert from 'node:assert/strict';
import {memoryBranch,phrase,memoryLocation} from '../runtime/memory-response.mjs';
const capture=(route,response)=>{const actual=[];const notes=phrase({note:(_,o)=>actual.push(o)},route,response);return {actual,notes}};
test('a kept or released unmodified cube is not automatically a new song or a second reward',()=>{
 assert.equal(memoryBranch({events:[{action:'keep_memory'},{action:'comfort'}],conditions:{memory_preserved:true},objects:{comfort_flower:{}}}),null);
 assert.equal(memoryBranch({events:[{action:'release_memory'}]}),null);
 assert.equal(memoryBranch({events:[{action:'warm_bloom'}]}),'warm');assert.equal(memoryBranch({abilities:{shore_duet:true}}),'shore');
});
test('same lonely opening, two identifiable scores, two more real voice envelopes only after the material reply',()=>{
 const a=capture('warm',false),b=capture('shore',false);
 assert.deepEqual(a.notes.slice(0,3),[0,3,0]);assert.deepEqual(b.notes.slice(0,3),[0,3,0]);assert.notDeepEqual(a.notes,b.notes);
 for(const [key,r] of [['warm',a],['shore',b]]){const after=capture(key,true);
  assert.deepEqual(after.actual.slice(0,r.actual.length),r.actual);assert.equal(after.actual.length,r.actual.length+2);
  assert(after.actual.slice(r.actual.length).every(x=>x.dur>0&&x.vol>0&&x.at>r.actual.at(-1).at));}
 assert.equal(memoryLocation('warm_memory'),'flower');assert.equal(memoryLocation('pond_reply'),'pond');
});
