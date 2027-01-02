import assert from 'node:assert/strict';
import {bakeRootSoil} from './root-soil-atlas.mjs';
const w=48,h=60,b=[-8,-10,16,20],red=Uint8Array.from({length:w*h},(_,i)=>(i*13)&255),roots=[[0,0,1],[.4,.2,1.1],[-6,7,.9],[6,-7,1.2]];
const a=bakeRootSoil(red,w,h,b,roots,2),c=bakeRootSoil(red,w,h,b,roots,4),r=bakeRootSoil(red,w,h,b,roots.slice().reverse(),2),n=bakeRootSoil(red,w,h,b,[],2);
assert.deepEqual(a.data,r.data);assert(a.stats.minRoot>20&&a.stats.affected>0);assert.equal(n.stats.affected,0);
for(let i=0;i<red.length;i++){assert.equal(a.data[i*2],red[i]);assert.equal(c.data[i*4],red[i]);assert.equal(a.data[i*2+1],c.data[i*4+1]);assert.equal(c.data[i*4+3],255)}
for(const [x,z,s] of roots)assert(a.sample(x,z)>20);
for(const bad of [[Infinity,0,1],[100,0,1],[0,0,0]])assert.throws(()=>bakeRootSoil(red,w,h,b,[bad],2));
console.log(JSON.stringify({texels:red.length,roots:roots.length,affected:a.stats.affected,exactRed:true,channelsEqual:true,orderExact:true,invalid:3}));
