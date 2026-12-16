import {solveRigTwoBone} from './rig-two-bone.mjs';
// Contact modifier for a direct three-joint limb. All points are world coordinates.
// Root movement, terrain sampling and animation phase remain host-owned.
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const inv=q=>[-q[0],-q[1],-q[2],q[3]],unit=q=>{const n=Math.hypot(...q);if(!(n>1e-10&&Number.isFinite(n)))throw Error('bad quaternion');return q.map(x=>x/n)};
const rotate=(q,v)=>mul(mul(q,[...v,0]),inv(q)).slice(0,3);
const clamp=x=>Math.max(0,Math.min(1,x)), smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export function contactPhase(phase,start,duration,fade=.08){let u=((phase-start)%1+1)%1;return u<duration?Math.min(smooth(u/fade),smooth((duration-u)/fade)):0;}
export function solveHoofContact(input,state,terrain,weight){
 const {root,mid,end,parentWorld,upperLocal,lowerLocal,footLocal,upperOffset,lowerOffset,soleOffset}=input;
 const footWorld=unit(mul(mul(mul(unit(parentWorld),unit(upperLocal)),unit(lowerLocal)),unit(footLocal)));
 const soleVector=rotate(footWorld,soleOffset),baseSole=add(end,soleVector);
 weight=clamp(weight);if(weight<=0){state.anchor=null;state.previous=null;}
 if(weight>0&&!state.anchor)state.anchor=[baseSole[0],terrain(baseSole[0],baseSole[2]),baseSole[2]];
 const desired=state.anchor?lerp(baseSole,state.anchor,weight):baseSole.slice();
 desired[1]=Math.max(desired[1],terrain(desired[0],desired[2]));
 if(!state.anchor&&Math.hypot(...sub(desired,baseSole))<1e-9)return {upperLocal,lowerLocal,footLocal,sole:baseSole,weight:0,residual:0};
 const target=sub(desired,soleVector);
 const result=solveRigTwoBone({root,target,pole:mid,upperOffset,lowerOffset,parentWorld,upperLocal,lowerLocal,previous:state.previous});
 state.previous=result;
 const foot=unit(mul(inv(unit(mul(mul(unit(parentWorld),result.upperLocal),result.lowerLocal))),footWorld));
 const sole=add(result.end,soleVector);
 return {...result,footLocal:foot,sole,weight,residual:Math.hypot(...sub(sole,state.anchor||desired))};
}
