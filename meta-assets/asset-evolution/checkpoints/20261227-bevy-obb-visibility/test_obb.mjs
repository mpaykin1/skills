import {bevyObbKeep,bevyObbCompact} from './bevy-obb.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const p=Float32Array.from([1,0,0,1,-1,0,0,1,0,1,0,1,0,-1,0,1,0,0,1,1,0,0,-1,1]);
let st=23478912;
function rnd(){st=(Math.imul(st,1664525)+1013904223)>>>0;return st/2**32;}
function oracle(b,i,planes){let o=i*12,min=Infinity,margin=Infinity;for(let k=0;k<24;k+=4){let max=-Infinity;for(let j=0;j<8;j++){let a=j&1?1:-1,c=j&2?1:-1,d=j&4?1:-1;let q=[0,1,2].map(x=>b[o+x]+a*b[o+3+x]+c*b[o+6+x]+d*b[o+9+x]);max=Math.max(max,planes[k]*q[0]+planes[k+1]*q[1]+planes[k+2]*q[2]+planes[k+3]);}min=Math.min(min,max);margin=Math.min(margin,max);}return min;}
const n=20000,b=new Float64Array(n*12),ids=Uint32Array.from({length:n},(_,i)=>i);
let rejected=0,falseReject=0,overkeep=0;
for(let i=0;i<n;i++){for(let j=0;j<12;j++)b[i*12+j]=(rnd()-.5)*(j<3?14:5);
let exact=oracle(b,i,p),keep=bevyObbKeep(b,i,p);if(!keep){rejected++;if(exact>=0)falseReject++}else if(exact<0)overkeep++;}
const out=bevyObbCompact(ids,b,p);assert.equal(out.length,n-rejected);assert.equal(falseReject,0);assert.equal(new Set(out).size,out.length);assert(out.every((x,i)=>i===0||out[i-1]<x));assert.equal(bevyObbKeep(new Float64Array([1.5,0,0,.5,0,0,0,.1,0,0,0,.1]),0,p),true);assert.equal(bevyObbKeep(new Float64Array([1.6,0,0,.5,0,0,0,.1,0,0,0,.1]),0,p),false);assert.equal(bevyObbKeep(new Float64Array([NaN,0,0,.5,0,0,0,.1,0,0,0,.1]),0,p),true);
let r={seed:23478912,randomAffineBoxes:n,rejected,falseReject,conservativeKept:overkeep,stableOrdering:true,tangency:true,outside:true,invalidFailsOpen:true};fs.writeFileSync('math-proof.json',JSON.stringify(r,null,2));console.log(r);
