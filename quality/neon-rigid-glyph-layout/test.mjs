import assert from 'node:assert/strict';
import {rigidGlyph} from './rigid-glyph.mjs';
let n=0,max=0;
const dist=(a,i,j)=>Math.hypot(a[i]-a[j],a[i+1]-a[j+1],a[i+2]-a[j+2]);
for(let k=0;k<24;k++){const phi=k*Math.PI/12,r=[Math.cos(phi),0,Math.sin(phi)],p=[16*Math.cos(phi),4,16*Math.sin(phi)],a=new Float32Array([...p,p[0]+r[0]*.5,p[1],p[2]+r[2]*.5,p[0]+r[0]*.3,p[1]+.7,p[2]+r[2]*.3]);for(let i=-24;i<=24;i++){const old=Array.from(a),b=rigidGlyph(a,p,r,i*.01,i*.004,-i*.001);assert.deepEqual(Array.from(a),old);for(const [j,m] of [[0,3],[3,6],[0,6]]){let d=Math.abs(dist(a,j,m)-dist(b,j,m));assert(d<.00001);max=Math.max(max,d)} n++}}
for(const x of [()=>rigidGlyph(new Float32Array(4),[0,0,0],[1,0,0],0),()=>rigidGlyph(new Float32Array(3),[0,0,0],[1,1,0],0),()=>rigidGlyph(new Float32Array([NaN,0,0]),[0,0,0],[1,0,0],0)])assert.throws(x);
console.log(JSON.stringify({cases:n,maxEdgeError:max,rejects:3,scope:'synthetic rigid geometry only; actual project BVH and native camera independently'}))
