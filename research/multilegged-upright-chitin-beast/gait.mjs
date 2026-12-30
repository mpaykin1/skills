// Original independent analytic two-link gait. World-relative stance is invariant.
export const profiles={4:{rows:[.32,-.35],scales:[1.38,1.53],widths:[.145,.135],feet:[.23,.235],phases:[[0,.5],[.75,.25]],walkDuty:.76},6:{rows:[.31,0,-.32],scales:[1.42,1.70,1.51],widths:[.15,.16,.13],feet:[.43,.49,.43],phases:[[0,.5],[.5,0],[0,.5]],walkDuty:.65}};
export function footPath(t,phase,duty,stride,lift){
 const q=((t+phase)%1+1)%1;
 if(q<duty)return {z:stride*(duty*.5-q),y:0,stance:true,q};
 const w=(q-duty)/(1-duty),u=w*w*(3-2*w);
 // Endpoint velocities match stance, zero vertical velocity at contact.
 const z=stride*(-duty*.5+duty*u-(1-duty)*w*(1-w)*(1-2*w));
 return {z,y:lift*16*w*w*(1-w)*(1-w),stance:false,q};
}
export function solveIK(hip,foot,a,b,pole){
 const v=foot.map((x,i)=>x-hip[i]),dist=Math.hypot(...v);
 if(!(dist>Math.abs(a-b)+1e-6&&dist<a+b-1e-6))throw Error('unreachable foot '+dist+' '+a+' '+b);
 const d=v.map(x=>x/dist),dot=pole.reduce((s,x,i)=>s+x*d[i],0),raw=pole.map((x,i)=>x-dot*d[i]),m=Math.hypot(...raw);
 const p=raw.map(x=>x/m),along=(a*a-b*b+dist*dist)/(2*dist),height=Math.sqrt(Math.max(0,a*a-along*along));
 return hip.map((x,i)=>x+d[i]*along+p[i]*height);
}
// Author independent anatomical variation profiles (all share real source parts).
export const variants={
 base:{head:1.35,w:1,len:1.08,leg:1,feet:1,height:.57,plate:1,speed:1},
 head:{head:1.55,w:1.15,len:1.17,leg:1.06,feet:1.15,height:.57,plate:1.19,speed:.86},
 tank:{head:1.22,w:1.24,len:1.14,leg:1.10,feet:1.15,height:.34,plate:1.38,speed:.72},
 stalker:{head:1.04,w:.83,len:1.18,leg:1.23,feet:1.20,height:.46,plate:.87,speed:1.20},
 spined:{head:1.19,w:1.07,len:1.19,leg:1.12,feet:1.13,height:.398,plate:1.20,speed:.95},
};
export function mobProfile(count,key){
 const base=profiles[count],v=variants[key];if(!base||!v)throw Error('bad variant');
 return {...base,rows:base.rows.map(x=>x*v.len),widths:base.widths.map(x=>x*v.w),scales:base.scales.map(x=>x*v.leg),feet:base.feet.map(x=>x*v.feet),v,key};
}
const smooth=(a,b,x)=>{let t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const pulse=(a,b,c,d,x)=>smooth(a,b,x)*(1-smooth(c,d,x));
export function attackBody(q,v){
 q=((q%1)+1)%1;
 const load=pulse(.06,.25,.32,.42,q),strike=pulse(.32,.48,.58,.78,q),recover=pulse(.62,.74,.84,.98,q);
 return {y:v.height-.065*load+.02*strike-.02*recover,z:-.040*load+.085*strike,pitch:-.04*load+.075*strike,headPitch:.035+.14*strike-.05*load,weight:.022*strike,impact:q>=.46&&q<.56};
}
export function attackFoot(q,row,s,count){
 q=((q%1)+1)%1;const front=row===0;
 // Four-legged strike lifts only one foreleg; six-legged strike uses a staggered pair.
 // Legs in support retain the same world-relative anchor throughout.
 if(!front||count===4&&s===0)return {z:0,y:0,x:0,stance:true};
 const offset=s===0?.055:0;
 const z=pulse(.26+offset,.46+offset,.56+offset,.78+offset,q);
 const y=pulse(.26+offset,.43+offset,.50+offset,.78+offset,q);
 return {z:.115*z,y:.115*y,x:-.035*z,stance:y===0};
}
