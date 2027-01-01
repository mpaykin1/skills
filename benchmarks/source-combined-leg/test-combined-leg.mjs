import assert from 'node:assert/strict';
import {collar,combinedLeg} from './combined-leg.mjs';
const pivot=[0,0,.12],lo=.06,hi=.165;
function W(y){const [w,dw]=collar(y,lo,hi);let t=Math.max(0,Math.min(1,(y-.1)/.25));return [w,dw,4*t*(1-t),t>0&&t<1?4*(1-2*t)/.25:0]}
const pts=[[0,0,.12],[0,0,-.1],[.02,.085,.01],[.01,.13,.04],[.005,.164,.02],[.03,.23,.05]].map(p=>{const [w,dw,kw,kdw]=W(p[1]);return {p,n:[0,0,1],w,dw,kw,kdw}});
const original=JSON.stringify(pts);let floorMax=0,detMin=1,orthogonality=0,checks=0;
for(let a=0;a<=4;a+=.25)for(const k of [-.005,0,.005]){
 const r=combinedLeg(pts,pivot,a,k);floorMax=Math.max(floorMax,Math.abs(r.floor));detMin=Math.min(detMin,r.minDet);
 const q=pts[3],eps=1e-6,c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180);
 function map(p){const [,y,z]=p,[w,,kw]=W(y);return [p[0],y+w*((c-1)*(y-pivot[1])-s*(z-pivot[2])+r.dy),z+w*(s*(y-pivot[1])+(c-1)*(z-pivot[2]))+kw*k]}
 const y0=map([q.p[0],q.p[1]-eps,q.p[2]]),y1=map([q.p[0],q.p[1]+eps,q.p[2]]),t=y1.map((v,i)=>(v-y0[i])/(2*eps)),n=r.samples[3].n;
 orthogonality=Math.max(orthogonality,Math.abs(t.reduce((v,x,i)=>v+x*n[i],0)));assert.deepEqual(combinedLeg(pts,pivot,a,k),r);checks++;
}
assert.equal(JSON.stringify(pts),original);assert(floorMax<1e-7&&detMin>.7&&orthogonality<1e-7);
for(const f of [()=>combinedLeg([],pivot,0),()=>combinedLeg(pts,pivot,5),()=>combinedLeg(pts,pivot,1,.006),()=>combinedLeg([{...pts[0],w:0,kw:0}],pivot,1),()=>combinedLeg([{...pts[0],n:[0,0,0]}],pivot,1),()=>collar(0,1,0)])assert.throws(f);
console.log(JSON.stringify({checks,sourceUnchanged:true,floorMax,detMin,orthogonality,rejected:6,scope:'synthetic tangent and support; actual owner mesh and renderer tested separately'}));
