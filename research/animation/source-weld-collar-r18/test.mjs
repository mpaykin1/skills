import assert from 'node:assert/strict';import{fnvBytes,roundEven,coefficientDelta,mapWelds,transportNormal,mergeUploadRanges}from './collar.mjs';
const a=new Float32Array([2,0,1,0,0,0,2,0,1,1,1,0,0,0,0]);
let m=mapWelds(a,[0,2],3,fnvBytes(a));assert.deepEqual(Array.from(m.local),[1,0,1,-1,0]);assert.deepEqual(Array.from(m.rep),[1,0]);
for(const [v,e]of [[.5,0],[1.5,2],[2.5,2],[-.5,0],[-1.5,-2],[-2.5,-2]])assert.equal(roundEven(v),e);
let n=0,max=0;
for(let i=0;i<=64;i++){
 const z=i/64;for(let k=-16;k<=16;k++){let d=coefficientDelta(k,-k,1e-6,1e-7,z,true);assert.equal(d*1048576,Math.trunc(d*1048576));assert(Math.abs(d-(z*k*1e-6-z*z*k*1e-7))<=.5/1048576+1e-15);n++}
}
for(let i=-64;i<=64;i++){
 const t=.002*i,c=Math.cos(t),s=Math.sin(t);
 for(const v of [[1,0,0],[0,1,0],[0,0,1],[.4,.3,.5]]){
  const exp=[c*v[0]-s*v[1],s*v[0]+c*v[1],v[2]],l=Math.hypot(...exp),q=transportNormal([1,0,0],[c,s,0],v);const e=Math.max(...q.map((x,i)=>Math.abs(x-exp[i]/l)));max=Math.max(max,e);assert(e<1e-13);n++
 }
}
assert.throws(()=>mapWelds(a,[0,2],4,fnvBytes(a)));assert.throws(()=>mapWelds(a,[0,2],3,0));assert.throws(()=>mapWelds(a,[2,0],3,fnvBytes(a)));assert.throws(()=>coefficientDelta(0,0,1,1,1.1));assert.throws(()=>transportNormal([0,0,0],[1,0,0],[0,1,0]));assert.throws(()=>transportNormal([1,0,0],[-1,0,0],[0,1,0]));
assert.deepEqual(mergeUploadRanges([{start:20,count:30},{start:100,count:15}],[{start:0,count:30},{start:115,count:5}]),[{start:0,count:50},{start:100,count:20}]);assert.throws(()=>mergeUploadRanges([{start:1,count:0}],[]));n++;
console.log(JSON.stringify({checks:n,normalMaxError:max,malformedRejected:7}));
