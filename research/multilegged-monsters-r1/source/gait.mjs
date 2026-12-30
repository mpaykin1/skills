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
