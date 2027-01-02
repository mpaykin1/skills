import {createCircuit} from './circuit.mjs';import assert from 'node:assert/strict';
const ids=[1,2,3],p=[[.3,.74,1,.54],[1,.52,.31,.8,.5],[.65,1,.6]],o=[0,1,5];const q=createCircuit(ids,p,o);let n=0;
for(let i=-2000;i<=2000;i++){const t=i/40;const v=Array.from(q.at(t));for(let j=0;j<ids.length;j++){
 assert(v[j]>=Math.fround(Math.min(...p[j]))&&v[j]<=Math.fround(Math.max(...p[j])));assert(Object.is(v[j],q.select(ids[j],t)));const time2=t+p[j].length/4;assert(Math.abs(q.select(ids[j],time2)-v[j])<1e-6);n++}
 assert(q.select(77,t)===1);q.set(false);assert(Array.from(q.at(t)).every(x=>x===1));q.set(true);assert.deepEqual(Array.from(q.at(t)),v);
}
assert.throws(()=>q.at(NaN));assert.throws(()=>createCircuit([1,1],[[0,1],[0,1]],[0,1]));assert.throws(()=>createCircuit([1],[[1,2]],[0]));console.log(JSON.stringify({tested:n,invalidRejects:3,scope:'bounded deterministic CPU power factor and OFF return'}))
