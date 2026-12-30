// Independent industrial titan crawler profiles, calibrated from source (x lateral, y up, +z front).
export const profiles={4:{rows:[.365,-.365],scales:[2.20,2.32],widths:[.188,.181],feet:[.421,.456],phases:[[0,.5],[.75,.25]],walkDuty:.78},6:{rows:[.54,0,-.54],scales:[2.28,2.48,2.32],widths:[.185,.194,.177],feet:[.427,.489,.429],phases:[[0,.5],[.5,0],[0,.5]],walkDuty:.68}};
export const restRaw={[-1]:[[-.126,.215,.053],[-.118,.138,-.009],[-.147,.057,.018]],[1]:[[.122,.216,.074],[.106,.142,.035],[.119,.061,.026]]};
export const variants={base:{height:.293,speed:.82,w:1,len:1,leg:1,feet:1,head:1},siege:{height:.276,speed:.66,w:1.12,len:1.08,leg:1.04,feet:1.08,head:1.28},scout:{height:.325,speed:1.10,w:.94,len:1.06,leg:1.10,feet:1.05,head:.94}};
export function mobProfile(count,key){const p=profiles[count],v=variants[key];if(!p||!v)throw Error('bad profile');return {...p,rows:p.rows.map(x=>x*v.len),widths:p.widths.map(x=>x*v.w),scales:p.scales.map(x=>x*v.leg),feet:p.feet.map(x=>x*v.feet),v,key};}
export function footPath(t,phase,duty,stride,lift){const q=((t+phase)%1+1)%1;if(q<duty)return {z:stride*(duty*.5-q),y:0,stance:true,q};const w=(q-duty)/(1-duty),u=w*w*(3-2*w);return {z:stride*(-duty*.5+duty*u-(1-duty)*w*(1-w)*(1-2*w)),y:lift*16*w*w*(1-w)*(1-w),stance:false,q};}
export function solveIK(hip,foot,a,b,pole){const v=foot.map((x,i)=>x-hip[i]),dist=Math.hypot(...v);if(!(dist>Math.abs(a-b)+1e-6&&dist<a+b-1e-6))throw Error('unreachable titan foot '+dist+' '+a+' '+b);const d=v.map(x=>x/dist),dot=pole.reduce((s,x,i)=>s+x*d[i],0),raw=pole.map((x,i)=>x-dot*d[i]),m=Math.hypot(...raw),p=raw.map(x=>x/m),along=(a*a-b*b+dist*dist)/(2*dist),h=Math.sqrt(Math.max(0,a*a-along*along));return hip.map((x,i)=>x+d[i]*along+p[i]*h);}
const smooth=(a,b,x)=>{let t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}, pulse=(a,b,c,d,x)=>smooth(a,b,x)*(1-smooth(c,d,x));
// Industrial stomp: boot raised, carried forward, planted at a fixed extended anchor, then lifted and recovered.
export function attackBody(q,v){q=((q%1)+1)%1;const load=pulse(.03,.19,.24,.35,q),thrust=pulse(.24,.46,.60,.80,q),returning=pulse(.64,.77,.87,.99,q);return {y:v.height-.030*load-.008*thrust+.015*returning+(v.w>1.1?.022*Math.max(load,thrust):0),z:-.031*load+.085*thrust,pitch:-.045*load+.075*thrust,headPitch:.06+.15*thrust-.08*load,weight:.015*thrust,impact:q>=.48&&q<.58};}
export function attackFoot(q,row,s,count){q=((q%1)+1)%1;if(row!==0||(count===4&&s===0))return {z:0,y:0,x:0,stance:true};const offset=s===0?.035:0;q-=offset;let z=0,y=0;
 if(q>=.22&&q<.48){let w=Math.max(0,Math.min(1,(q-.22)/.26));z=.145*smooth(0,1,w);y=.113*16*w*w*(1-w)*(1-w);}
 else if(q>=.48&&q<.61){z=.145;y=0;}
 else if(q>=.61&&q<.91){let w=(q-.61)/.30;z=.145*(1-smooth(0,1,w));y=.065*16*w*w*(1-w)*(1-w);}
 return {z,y,x:-.025*(z/.145),stance:y===0};}
