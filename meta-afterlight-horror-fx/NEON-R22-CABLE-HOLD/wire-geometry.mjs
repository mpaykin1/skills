import {sweep,section} from './blood-sweep.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),q=x=>Math.round(x*1e5)/1e5;
export function catenary(span,sag){
 if(!(span>0&&sag>0&&Number.isFinite(span)&&Number.isFinite(sag)))throw Error('invalid catenary');
 let lo=span/100,hi=span*1e3;for(let k=0;k<64;k++){let a=(lo+hi)/2;if(a*(Math.cosh(span/(2*a))-1)>sag)lo=a;else hi=a}
 return (lo+hi)/2;
}
export function wireFrame(p){
 let n=p.zoneNormal,r=[n[2],0,-n[0]],rl=Math.hypot(...r);r=r.map(x=>x/rl);
 let o=p.hit.position.map((v,k)=>v+n[k]*p.standoff),tilt=p.mode===3?-.13:p.mode===7?.1:0,cp=Math.cos(tilt),sp=Math.sin(tilt);
 let s=clamp(p.extent/(p.vertical?1.19*p.count:1.05*p.count),.105,1.75),W=(p.vertical?.82:p.count*1.05)*s/2+.11,H=(p.vertical?p.count*1.19:1.15)*s/2+.14;
 return {n,r,o,cp,sp,W,H};
}
export function proposal(p,attempt=0){
 let {W,H}=wireFrame(p),mode=(p.id+attempt)%4,side=p.id%2?1:-1,knots=[],n=8,rad=.0145+.001*(p.id%4),y=-H-.015,z=.028;
 if(mode===0||mode===3){
  let x0=-W*(mode===0?.74:.27),x1=W*(mode===0?.51:.78),span=x1-x0,sag=Math.min(.19,H*.20+.017)*(mode===0?1:.82),a=catenary(span,sag),mid=(x0+x1)/2;
  for(let i=0;i<=n;i++){let t=i/n,x=x0+span*t,Y=y+a*(Math.cosh((x-mid)/a)-Math.cosh(span/(2*a))),Z=z+.016*Math.sin(Math.PI*t);knots.push([q(x),q(Y),q(Z),q(rad*(1+.06*Math.sin(t*9+p.id)))])}
 }else{
  let x0=side*W*(mode===1?.56:.29),len=Math.min(.29,H*.22+.028),bend=side*Math.min(.11,W*.17);
  for(let i=0;i<=n;i++){let t=i/n,x=x0+bend*(.25*t+Math.sin(t*Math.PI*.9)*.75)+(mode===2?side*.026*Math.sin(t*5)*t:0),Y=y-len*(.76*t+.24*t*t),Z=z+.023*Math.sin(t*Math.PI*.7);
   let radius=rad*(t<.72?1:1-(t-.72)/.28*.58);knots.push([q(x),q(Y),q(Z),q(radius)]);}
 }
 // Source rail center and frame remain exactly the prior sign. Compact local knots.
 return {id:p.id,district:p.district,word:p.word,hit:p.hit,zoneNormal:p.zoneNormal,standoff:p.standoff,mode:p.mode,extent:p.extent,count:p.count,vertical:p.vertical,recipe:mode,knots,amp:.011+(p.id%3)*.0015};
}
export function makeWire(p){
 let frame=wireFrame(p),knots=p.knots.map(([x,y,z,r])=>section([x,y,z],r,r*.92)),g=sweep(knots,[0,0,1],8,1),W=frame,ringN=g.frames.length,sides=g.sides,P=[],M=[],C=[];
 for(let i=0;i<g.positions.length;i++){
  let [x,y,z]=g.positions[i],a=x*W.cp-y*W.sp,b=x*W.sp+y*W.cp;
  P.push(...W.o.map((v,k)=>v+W.r[k]*a+(k===1?b:0)+W.n[k]*z));
  let t=i>=g.positions.length-2?(i===g.positions.length-2?0:1):Math.floor(i/sides)/(ringN-1);
  let loop=p.recipe===0||p.recipe===3,w=loop?Math.sin(Math.PI*t)**2:t*t,amp=p.amp*w;
  if(t===0||loop&&t===1)amp=0;M.push(...W.n.map(v=>v*amp));
  let palette=[[.23,.18,.12],[.18,.19,.19],[.22,.16,.13],[.29,.22,.15]][p.recipe],c=palette.map(v=>v*(.88+.18*Math.sin(t*15+p.id*.9)));
  if(!loop&&t>.72){let u=clamp((t-.72)/.18,0,1),copper=[.64,.36,.16];c=c.map((v,k)=>v*(1-u)+copper[k]*u)}
  C.push(...c);
 }
 return {P:Float32Array.from(P),I:Uint32Array.from(g.indices),M:Float32Array.from(M),C:Float32Array.from(C),sides,ringN};
}
export function poseWire(g,id,t,extreme=null){let p=new Float32Array(g.P.length),a=extreme===null?Math.sin(t*.9+id*.73):extreme;for(let i=0;i<p.length;i++)p[i]=g.P[i]+g.M[i]*a;return p;}
