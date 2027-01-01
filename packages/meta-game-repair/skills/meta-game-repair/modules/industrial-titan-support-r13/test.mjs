import {supportCouple} from './support-translation.mjs';
let checks=0,maxError=0;
for(let i=0;i<=50;i++){const t=i/50*2*Math.PI,offset=[-.03*Math.cos(t),-.0066*Math.sin(t)**2,.0072*Math.sin(t)];
 for(let k=0;k<=20;k++){
  let u=k/20,w=u*u*(3-2*u),dw=6*u*(1-u)/.205,p=[.13,u*.205,.05],n=[.3,.4,.5],jac=[1,.015,-.03,1];
  let r=supportCouple({position:p,normal:n,jac,weight:w,derivative:dw,offset});
  const tangents=[[n[1],-n[0],0],[n[2],0,-n[0]]];
  for(let v of tangents){let x=r.jac.map((_,j)=>j).filter(j=>j%3===0).map(j=>r.jac[j]*v[0]+r.jac[j+1]*v[1]+r.jac[j+2]*v[2]),e=Math.abs(x.reduce((s,q,j)=>s+q*r.normal[j],0));maxError=Math.max(maxError,e);if(e>1e-12)throw Error('normal not orthogonal');checks++}
  if(k===0&&r.world[1]!==0)throw Error('ground not fixed');
  if(k===20&&r.local.some((v,j)=>v!==Math.fround(p[j])))throw Error('upper rest local changed');
 }
}
let rejects=0;for(let x of [{weight:-1},{weight:2},{derivative:NaN},{normal:[0,0,0]},{jac:[0,0,0,0]},{offset:[0,Infinity,0]}])try{supportCouple({position:[0,0,0],normal:[0,1,0],jac:[1,0,0,1],weight:0,derivative:0,offset:[0,0,0],...x});throw Error('accepted')}catch(e){if(e.message==='accepted')throw e;rejects++}
console.log(JSON.stringify({checks,maxError,rejects,scope:'generic synthetic normal/contact proof, not full gait'}));
