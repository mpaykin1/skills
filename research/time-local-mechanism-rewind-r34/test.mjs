import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {localRewindGuard,composeOwnedRecords} from './rewind-guard.mjs';
const {TemporalEngine}=await import(process.env.META_TEMPORAL_CORE?pathToFileURL(resolve(process.env.META_TEMPORAL_CORE)):new URL('../../meta-assets/projects/meta-time-manipulation-engine/core/meta-time-core.mjs',import.meta.url));
let tick=0,world=0,occupied=false,actions=[];
const engine=new TemporalEngine({stepHz:30,capacity:16,limitBytes:4096,
 capture:id=>new Uint32Array([id==='local'?tick:world]),
 restore:(id,_,b)=>{const n=new DataView(b.buffer,b.byteOffset,b.byteLength).getUint32(0,true);if(id==='local')tick=n;else world=n},
 validate:id=>id==='world'||!occupied||tick===9,
 simulate:id=>{if(id==='local')tick++;else world++}});
engine.registerZone('local',{objects:['abstract-mechanism'],rate:1});engine.registerZone('world',{objects:['other-domain'],rate:1});
const guard=localRewindGuard({engine,zone:'local',occupied:()=>occupied,onRate:(r,v)=>actions.push([r,v])});
const step=n=>{for(let i=0;i<n;i++){const rows=engine.step();guard.afterStep(rows.find(q=>q.id==='local'));}};
step(9);assert.equal(tick,9);assert.equal(world,9);guard.command(0);occupied=true;const b=engine.snapshot('local');
assert.equal(guard.command(-1).accepted,false);assert.equal(guard.command(1).accepted,false);assert.equal(engine.seek('local',8),false);assert.deepEqual(engine.snapshot('local'),b);step(1);assert.equal(tick,9);assert.equal(world,10);occupied=false;
guard.command(-1);step(4);assert.equal(tick,5);assert.equal(world,14);guard.command(1);step(1);assert.equal(engine.history('local').branch,1);assert.equal(tick,6);
guard.command(-1);step(20);assert.equal(tick,engine.history('local').oldestTick);assert.equal(engine.history('local').rate,0);guard.command(-1);step(2);assert.equal(tick,0);assert.equal(world,37);
assert.throws(()=>guard.command(99));assert.throws(()=>guard.afterStep({id:'other',ok:true}));
const owned=new Set(['local-a']),observe=t=>[{owner:'world-a',id:'w',phase:t},{owner:'local-a',id:'a',phase:t}];
const before=composeOwnedRecords({world:observe(10),local:observe(2),owned});assert.deepEqual(before,[{owner:'world-a',id:'w',phase:10},{owner:'local-a',id:'a',phase:2}]);
const after=composeOwnedRecords({world:observe(10),local:observe(5),owned});assert.deepEqual(after[0],before[0]);assert.deepEqual(composeOwnedRecords({world:observe(10),local:observe(2),owned}),before);
assert.throws(()=>composeOwnedRecords({world:observe(10),local:[...observe(2),{owner:'local-a',id:'a'}],owned}));
console.log(JSON.stringify({status:'GENERIC_SYNTHETIC_PASS',scopes:2,transactionRollbackExact:true,occupiedNegativePositiveRejected:true,worldProgress:world,branch:1,retainedOriginExact:true,duplicateReject:true,sourceOwnerPartition:true,scope:'synthetic fixture with existing actual temporal core; not owner geometry/native proof'}));
