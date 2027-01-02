import assert from 'node:assert/strict';
import {verifyDisjoint,mergePendingRanges} from './shared-action.mjs';
let cases=0;for(let n=2;n<140;n++){const own=Array.from({length:n},(_,i)=>i*4);const read=own.map(x=>x+1);const write=own.map(x=>x+2);assert.deepEqual(verifyDisjoint(own,read,write),{support:n,armReads:n*2,overlap:0});assert.throws(()=>verifyDisjoint(own,[read[0],own[n-1]]));cases+=2}
let count=0;for(let i=0;i<33;i++)for(let j=0;j<31;j++)for(let k=1;k<9;k++){
 const prev=[{start:i,count:k},{start:45,count:5}],fresh=[{start:j,count:3},{start:48,count:8}];const expected=new Uint8Array(80);for(const a of [...prev,...fresh])expected.fill(1,a.start,a.start+a.count);
 const merged=mergePendingRanges(prev,fresh,80),result=new Uint8Array(80);let end=-1;for(const a of merged){assert(a.start>end);end=a.start+a.count;result.fill(1,a.start,end)}assert.deepEqual(result,expected);count++;
}
const restore=[{start:100,count:40}],ordinary=[{start:0,count:10}];assert.deepEqual(mergePendingRanges(restore,ordinary,150),[{start:0,count:10},{start:100,count:40}]);
assert.throws(()=>mergePendingRanges([], [{start:7,count:10}],12));assert.throws(()=>mergePendingRanges([{start:-1,count:1}],[],10));assert.throws(()=>verifyDisjoint([1,1],[]));console.log(JSON.stringify({indexCases:cases,rangeCases:count,invalid:3,explicitTransition:1}));
