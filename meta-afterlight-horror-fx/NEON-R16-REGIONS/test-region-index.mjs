import assert from 'node:assert/strict';
import {makeRegionIndex} from './region-index.mjs';
import {performance} from 'node:perf_hooks';
function frustum(ins,m){const q=[];for(let a=0;a<8;a++){const x=(a&1)?ins.hi[0]:ins.lo[0],y=(a&2)?ins.hi[1]:ins.lo[1],z=(a&4)?ins.hi[2]:ins.lo[2];q.push([m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14],m[3]*x+m[7]*y+m[11]*z+m[15]]);}for(let k=0;k<3;k++){if(q.every(v=>v[k]<-v[3])||q.every(v=>v[k]>v[3]))return false}return true;}
const rand=(()=>{let x=1984;return()=>((x=Math.imul(x,1664525)+1013904223|0)>>>0)/4294967296})();
const items=Array.from({length:1000},(_,i)=>{let x=rand()*240-120,z=rand()*240-120,y=rand()*3,r=rand()*8;return{x,z,variant:i%10,lo:[x-r,y,z-r],hi:[x+r,y+r*2,z+r]}});
const q=makeRegionIndex(items);let total=0,old=0;
for(let i=0;i<1000;i++){let cx=rand()*260-130,cz=rand()*260-130,a=rand()*6.283,dx=20+rand()*30,dz=20+rand()*30;const c=Math.cos(a),s=Math.sin(a),m=[c/dx,0,-s/dz,0,0,1/10,0,0,s/dx,0,c/dz,0,-(cx*c+cz*s)/dx,0,(cx*s-cz*c)/dz,1];const expected=q.select(m,frustum,false),actual=q.select(m,frustum);assert.deepEqual(actual.ids,expected.ids);assert.deepEqual([...actual.byVariant], [...expected.byVariant]);total+=actual.total;old+=expected.total;}
assert.throws(()=>makeRegionIndex([{x:0,z:0,lo:[1,0,0],hi:[0,1,1]}]));assert.throws(()=>makeRegionIndex(items,63,16));assert.throws(()=>makeRegionIndex([{x:NaN,z:0,lo:[0,0,0],hi:[0,1,1]}]));console.log(JSON.stringify({cases:1000,items:items.length,regions:q.regions,cells:q.cells,old,new:total,reduction:1-total/old,negative:3}));
