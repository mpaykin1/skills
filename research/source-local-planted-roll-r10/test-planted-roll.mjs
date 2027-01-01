import assert from 'node:assert/strict';
import {collar,plantedRoll} from './planted-roll.mjs';
const pivot=[0,0,.12],lo=.06,hi=.165;
const pts=[[0,0,.12],[0,0,-.1],[.02,.085,.01],[.01,.13,.04],[.005,.164,.02]].map(p=>{const [w,dw]=collar(p[1],lo,hi);return {p,n:[0,1,0],w,dw}});
const original=JSON.stringify(pts);let floorMax=0,detMin=1,orthogonality=0;
for(let a=0;a<=4;a+=.25){
 const r=plantedRoll(pts,pivot,a);floorMax=Math.max(floorMax,Math.abs(r.floor));detMin=Math.min(detMin,r.minDet);
 const q=pts[2],eps=1e-5,c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180);
 function map(p){const [,y,z]=p,[w]=collar(y,lo,hi);return [p[0],y+w*((c-1)*(y-pivot[1])-s*(z-pivot[2])+r.dy),z+w*(s*(y-pivot[1])+(c-1)*(z-pivot[2]))]}
 const z0=map([q.p[0],q.p[1],q.p[2]-eps]),z1=map([q.p[0],q.p[1],q.p[2]+eps]),t=z1.map((v,i)=>(v-z0[i])/(2*eps)),n=r.samples[2].n;
 orthogonality=Math.max(orthogonality,Math.abs(t.reduce((v,x,i)=>v+x*n[i],0)));
 assert.deepEqual(plantedRoll(pts,pivot,a),r);
}
assert.equal(JSON.stringify(pts),original);assert(floorMax<1e-7&&detMin>.7&&orthogonality<1e-7);
for(const bad of [()=>plantedRoll([],pivot,0),()=>plantedRoll(pts,pivot,5),()=>plantedRoll([{...pts[0],w:0}],pivot,1),()=>plantedRoll([{...pts[0],n:[0,0,0]}],pivot,1),()=>collar(0,1,0)])assert.throws(bad);
console.log(JSON.stringify({phases:17,sourceUnchanged:true,floorMax,detMin,orthogonality,maxDegrees:4,rejected:5}));
