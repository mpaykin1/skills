import { twoBone } from './two-bone-ik.mjs';

// Local quaternion adapter for the existing Godot-derived position kernel.
// Independent host implementation, not a port of Godot Skeleton3D.
// Quaternion convention [x,y,z,w]; uniform positive world scale; local offsets
// are the original rig's child translations. The caller owns the physics root.
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const scale=(a,k)=>a.map(x=>x*k);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const len=a=>Math.hypot(...a);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const finite=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);
function unit(a){const d=len(a);if(!(d>1e-12&&Number.isFinite(d)))throw Error('Degenerate rig direction');return scale(a,1/d);}
const inv=q=>[-q[0],-q[1],-q[2],q[3]];
const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
const rotate=(q,v)=>mul(mul(q,[...v,0]),inv(q)).slice(0,3);
const hemisphere=(q,ref)=>dot(q,ref)<0?scale(q,-1):q;
function swing(a,b,hint){
 const u=unit(a),v=unit(b),c=cross(u,v),s=len(c),d=Math.max(-1,Math.min(1,dot(u,v)));
 if(s>1e-10){const h=Math.atan2(s,d)*.5;return [...scale(c,Math.sin(h)/s),Math.cos(h)];}
 if(d>=0)return [0,0,0,1];
 let axis=cross(u,hint);if(len(axis)<1e-10)axis=cross(u,Math.abs(u[0])<.8?[1,0,0]:[0,1,0]);
 return [...unit(axis),0];
}
export function solveRigTwoBone({root,target,pole,upperOffset,lowerOffset,parentWorld=[0,0,0,1],upperLocal=[0,0,0,1],lowerLocal=[0,0,0,1],worldScale=1,previous=null}){
 if(![root,target,pole,upperOffset,lowerOffset].every(a=>finite(a,3))||![parentWorld,upperLocal,lowerLocal].every(a=>finite(a,4))||!(worldScale>0&&Number.isFinite(worldScale)))throw Error('Invalid rig inputs');
 const parent=unit(parentWorld),baseUpper=unit(upperLocal),baseLower=unit(lowerLocal),u=scale(upperOffset,worldScale),l=scale(lowerOffset,worldScale);
 const L=len(u),M=len(l);if(!(L>1e-10&&M>1e-10&&Number.isFinite(L+M)))throw Error('Invalid bone lengths');
 const prior=previous&&finite(previous.root,3)&&finite(previous.mid,3)&&finite(previous.end,3)?{mid:add(previous.mid,sub(root,previous.root)),end:add(previous.end,sub(root,previous.root))}:null;
 const desired=twoBone(root,target,pole,L,M,prior);
 const baseW=unit(mul(parent,baseUpper));
 const upperW=unit(mul(swing(rotate(baseW,u),sub(desired.mid,root),sub(pole,root)),baseW));
 const mid=add(root,rotate(upperW,u));
 const lowerW0=unit(mul(upperW,baseLower));
 const lowerW=unit(mul(swing(rotate(lowerW0,l),sub(desired.end,mid),sub(pole,mid)),lowerW0));
 const upper=hemisphere(unit(mul(inv(parent),upperW)),previous&&finite(previous.upperLocal,4)?previous.upperLocal:baseUpper);
 const lower=hemisphere(unit(mul(inv(upperW),lowerW)),previous&&finite(previous.lowerLocal,4)?previous.lowerLocal:baseLower);
 // Forward kinematics from the returned local quaternions, not from desired positions.
 const fkUpper=unit(mul(parent,upper)),fkLower=unit(mul(fkUpper,lower));
 const fkMid=add(root,rotate(fkUpper,u)),end=add(fkMid,rotate(fkLower,l));
 return {root:root.slice(),mid:fkMid,end,upperLocal:upper,lowerLocal:lower,targetError:len(sub(end,target)),solverError:len(sub(end,desired.end))};
}
