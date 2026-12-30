// Original independent analytic two-link gait. World-relative stance is invariant.
export const profiles={4:{rows:[.22,-.24],scales:[1.42,1.62],widths:[.16,.14],feet:[.40,.44],phases:[[0,.5],[.75,.25]],walkDuty:.76},6:{rows:[.31,0,-.32],scales:[1.42,1.70,1.51],widths:[.15,.16,.13],feet:[.43,.49,.43],phases:[[0,.5],[.5,0],[0,.5]],walkDuty:.65}};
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
 base:{head:1,w:1,len:1,leg:1,feet:1,height:.365,plate:1,speed:1},
 head:{head:1.65,w:1.02,len:1.04,leg:1,feet:1.02,height:.365,plate:1,speed:.92},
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
 return {y:v.height-.060*load+.026*strike-.019*recover,z:-.045*load+.115*strike,pitch:-.10*load+.14*strike,headPitch:.11+.34*strike-.17*load,weight:.022*strike,impact:q>=.46&&q<.56};
}
export function attackFoot(q,row,s,count){
 q=((q%1)+1)%1;const front=row===0;
 // Four-legged strike lifts only one foreleg; six-legged strike uses a staggered pair.
 // Legs in support retain the same world-relative anchor throughout.
 if(!front||count===4&&s===0)return {z:0,y:0,x:0,stance:true};
 const offset=s===0?.055:0;
 const z=pulse(.26+offset,.46+offset,.56+offset,.78+offset,q);
 const y=pulse(.26+offset,.43+offset,.50+offset,.78+offset,q);
 return {z:.165*z,y:.145*y,x:-.075*z,stance:y===0};
}

// Original authored creature jump state: anticipation, takeoff impulse, ballistic flight,
// independent leg tuck, exact touchdown, landing compression and recovery.
export const jumpTiming={duration:1.65,liftOff:.32,land:.78,rise:.65,travel:1.0,crouch:.17,landing:.20};
export function jumpState(cycle){
 const c=jumpTiming,q=((cycle%1)+1)%1,eps=1e-9;
 const flight=q>c.liftOff+eps&&q<c.land-eps;
 const u=q<=c.liftOff+eps?0:q>=c.land-eps?1:(q-c.liftOff)/(c.land-c.liftOff);
 const tuck=flight?Math.sin(Math.PI*u):0;
 const rise=flight?4*c.rise*u*(1-u):0;
 let compress=0;
 if(q<=c.liftOff+eps)compress=c.crouch*Math.sin(Math.PI*Math.min(1,q/c.liftOff))**2;
 else if(q>=c.land-eps){const k=Math.max(0,(q-c.land)/(1-c.land));compress=c.landing*Math.sin(Math.PI*k)*Math.exp(-.45*k)}
 const rootZ=(Math.floor(cycle)+u)*c.travel;
 return {q,u,phase:q<=c.liftOff+eps?'anticipation':flight?'flight':'landing',flight,tuck,rise,compress,rootZ}
}
