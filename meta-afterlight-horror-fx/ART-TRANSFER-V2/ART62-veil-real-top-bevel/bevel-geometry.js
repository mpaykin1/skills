// Actual radial/axial inset slope adapted to source hex from the cast flange profile.
const PILLAR_BEVEL_H=.091,PILLAR_BEVEL_R=.035;
function sourceBottomPillarGeometry(){
 const a=[],ring=Array.from({length:6},(_,i)=>[.35*Math.cos(i*TAU/6),0,.35*Math.sin(i*TAU/6)]);
 for(let i=0;i<6;i++)tri(a,[0,0,0],ring[i],ring[(i+1)%6],[0,-1,0],i%2?[.18,.35,.37]:[.10,.23,.3]);
 return a;
}
function appendPillarBevel(a){
 const Y=2.5-PILLAR_BEVEL_H,R=.35-PILLAR_BEVEL_R,outer=[],inner=[];
 for(let i=0;i<6;i++){
  const t=i*TAU/6;outer.push([Math.cos(t)*.35,Y,Math.sin(t)*.35]);inner.push([Math.cos(t)*R,2.5,Math.sin(t)*R]);
 }
 // Genuine inward frustum; calculate exact flat face normals from 3D edges.
 for(let i=0;i<6;i++){
  const j=(i+1)%6,p=outer[i],q=inner[i],r=outer[j],u=q.map((v,k)=>v-p[k]),v=r.map((w,k)=>w-p[k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],m=Math.hypot(...n),c=i%2?[.18,.35,.37]:[.10,.23,.3];
  for(let k=0;k<3;k++)n[k]/=m;
  tri(a,p,q,r,n,c);tri(a,q,inner[j],r,n,c);
 }
 for(let i=0;i<6;i++)tri(a,[0,2.5,0],inner[(i+1)%6],inner[i],[0,1,0],i%2?[.18,.35,.37]:[.10,.23,.3]);
}
// Actual closed physical boundary of the unsupported source fallback.
// Its original bottom is not fabricated into a terrain contact.
function bevelFallbackPhysicalGeometry(){
 const a=[],low=[],high=[];
 for(let i=0;i<6;i++){const t=i*TAU/6,x=Math.cos(t)*.35,z=Math.sin(t)*.35;low.push([x,0,z]);high.push([x,2.5-PILLAR_BEVEL_H,z])}
 for(let i=0;i<6;i++){const j=(i+1)%6,p=i*TAU/6,q=(i+1)*TAU/6,c=i%2?[.18,.35,.37]:[.10,.23,.3],n=[Math.cos((p+q)/2),.2,Math.sin((p+q)/2)];tri(a,low[i],high[i],low[j],n,c);tri(a,high[i],high[j],low[j],n,c)}
 appendPillarBevel(a);return a.concat(sourceBottomPillarGeometry());
}
