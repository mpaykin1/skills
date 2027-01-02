import assert from 'node:assert/strict';
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const lights=[{p:[-2,3,1],c:[.78,.72,1.55]},{p:[2,3,-4],c:[.84,.68,1.65]}].map(l=>({...l,d:l.p.map(v=>v/Math.hypot(...l.p))}));
let checks=0,max=0,min=1,back=0;
for(let j=0;j<24;j++)for(let k=0;k<25;k++)for(const t of [0,.14,.25,.66,.86,1]){
 const phi=j*Math.PI/12,theta=k*Math.PI/24,n=[Math.sin(theta)*Math.cos(phi),Math.cos(theta),Math.sin(theta)*Math.sin(phi)];let tr=[0,0,0];for(const l of lights){const nd=Math.max(0,-n.reduce((v,x,i)=>v+x*l.d[i],0)),factor=nd*nd*smooth(.14,.86,t)*.43;for(let i=0;i<3;i++)tr[i]+=l.c[i]*factor}
 tr=tr.map((x,i)=>Math.min(.62,x)*[.83,1,.68][i]/Math.PI)
 assert(tr.every(v=>v>=0&&Number.isFinite(v)&&v<=.62/Math.PI));if(t<=.14)assert(tr.every(v=>v===0));if(tr.some(v=>v>0))back++;max=Math.max(max,...tr);min=Math.min(min,...tr);checks++;
}
console.log(JSON.stringify({scope:'analytic bounded diffuse transmission factor on synthetic directions two synthetic lights; actual shader verification separately native',checks,max,min,backFacingSamples:back,rootExactZero:true},null,2))
