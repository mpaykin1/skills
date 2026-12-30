// Host-only thin twig safety adaptation of the actual original limbField.
// Source spicule already imposes its LOD floor cell*.7. Enforce a conservative radius
// floor so a twig cannot vanish between the signed grid samples when original skin noise
// pushes the field. Preserve every center, source phase, fork and noise function.
import {limbField as original} from './src/core/implicit.js';
export function supportField(sk,opt){
 let rr=sk.limbs.flatMap(l=>l.nodes.map(n=>n.r)),hi=rr.reduce((n,x)=>Math.max(n,x),0),lo=rr.reduce((n,x)=>Math.min(n,x),Infinity),floor=Math.max(hi*.24,lo*1.9),changed=0,maxGrowth=0;
 let fat={...sk,limbs:sk.limbs.map(l=>({...l,nodes:l.nodes.map(n=>{let r=Math.max(n.r,floor);if(r>n.r){changed++;maxGrowth=Math.max(maxGrowth,r-n.r)}return {...n,r};})}))};
 let f=original(fat,opt);f.supportReport={nodes:rr.length,changed,floor,mx:hi,oldMin:lo,maxGrowth};f.near.supportReport=f.supportReport;return f;
}
