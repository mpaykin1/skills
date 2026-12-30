import fs from 'node:fs';import {parseHandGLB,evaluate,cpuSkin} from './hand-skin-core.mjs';import {installDigitRig,skinRuntime} from './source-digit-rig.mjs';import {HINTS} from './hints.mjs';
let results=[];
for(let side=0;side<2;side++){
 let name=['Robo-Hand-2K','SciFi-Hand-Glove-2K'][side],a=parseHandGLB(fs.readFileSync('../time-engine-gauntlet/requested-sketchfab/runtime-candidates/'+name+'.glb')),base=evaluate(a),src=a.primitives.map(q=>cpuSkin(q,base)),r=installDigitRig(a),pose=r.pose(side,1),map=new Map(),pairs=0,maxSeam=0,weights=0,invalidWeights=0,restBad=0,byDigit=Array.from({length:5},()=>[]);
 for(let k=0;k<a.primitives.length;k++){
  let q=a.primitives[k],P=src[k],v=skinRuntime(q,pose),rest=skinRuntime(q,r.pose(side,0)),hint=new Int8Array(q.count),o=0;
  for(let [n,h] of HINTS[side][k]){hint.fill(h,o,o+n);o+=n;}
  for(let i=0;i<q.count;i++){
   let a0=i*3,pos=[P[a0],P[a0+1],P[a0+2]],d=[v[a0]-pos[0],v[a0+1]-pos[1],v[a0+2]-pos[2]],key=pos.map(x=>Math.round(x/(r.scale*1e-6))).join(',');
   if(rest[a0]!==pos[0]||rest[a0+1]!==pos[1]||rest[a0+2]!==pos[2])restBad++;
   if(q.runtimeSourceSkin){let at=i*4,sum=0;for(let j=0;j<4;j++){sum+=q.W[at+j];if(q.J[at+j]>15)invalidWeights++;}if(sum!==65535)invalidWeights++;weights++;}
   if(map.has(key)){let q0=map.get(key);maxSeam=Math.max(maxSeam,Math.hypot(d[0]-q0[0],d[1]-q0[1],d[2]-q0[2])/r.scale);pairs++}else map.set(key,d);
   if(hint[i]>=0)byDigit[hint[i]].push([pos.map(x=>x/r.scale),Array.from(v.subarray(a0,a0+3),x=>x/r.scale)]);
  }
 }
 results.push({name,weights,invalidWeights,restBad,weldSeamPairs:pairs,maxSeamDisplacementDiffNormalized:maxSeam,byDigit:byDigit.map(q=>q.length)});fs.writeFileSync('digit-coordinates-'+side+'.json',JSON.stringify(byDigit));
}
fs.writeFileSync('seam-audit.json',JSON.stringify(results,null,2));console.log(results);
