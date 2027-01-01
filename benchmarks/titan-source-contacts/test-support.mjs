import assert from 'node:assert/strict';
import {localSupportShift as f} from './support-extrema.mjs';
let n=0;
for(let i=-200;i<=200;i++){let y=i*.0001,a=[y+.01,y,y+.03];let s=f(a,true,.045);assert.equal(y+s,0);assert.equal(Math.min(...a.map(v=>v+s)),0);n+=2;
 let q=f(a,false,.045);assert(Math.min(...a.map(v=>v+q))>=0);if(y>=0)assert.equal(q,0);n++;
}
for(const args of [[[],true,.045],[[NaN],true,.045],[[Infinity],true,.045],[[.05],true,.045],[[0],1,.045],[[0],true,-1]]){assert.throws(()=>f(...args));n++}
console.log(JSON.stringify({checks:n,scope:'generic numeric guard; actual skinned dense source geometry and native tests separate'}));
