// True recessed angular casting mark on alternating existing source facets.
// Original local geometry and conservative hull, no external ornamental mesh.
const ENGRAVE_D=.022105263157894737,ENGRAVE_S=.72,ENGRAVE_RIDGE=.010,
 ENGRAVE_CY=1.61,ENGRAVE_H=.33,ENGRAVE_W=.30,ENGRAVE_SH=.115;
function engravePoint(i,u,y,d=0){
 const p=i*TAU/6,q=(i+1)*TAU/6,k=(p+q)/2;
 return [.35*((1-u)*Math.cos(p)+u*Math.cos(q))-d*Math.cos(k),y,.35*((1-u)*Math.sin(p)+u*Math.sin(q))-d*Math.sin(k)];
}
function engraveMouth(i,s=1,d=0){
 return [[0,ENGRAVE_H],[ENGRAVE_W,ENGRAVE_SH],[ENGRAVE_W,-ENGRAVE_SH],[0,-ENGRAVE_H],[-ENGRAVE_W,-ENGRAVE_SH],[-ENGRAVE_W,ENGRAVE_SH]].map(([x,y])=>engravePoint(i,.5+x*s,ENGRAVE_CY+y*s,d));
}
function appendEngraveActual(a,i){
 if(!(i%2))return;
 const c=[.18,.35,.37],M=engraveMouth(i),I=engraveMouth(i,ENGRAVE_S,ENGRAVE_D),ridge=engravePoint(i,.5,ENGRAVE_CY,ENGRAVE_RIDGE);
 function face(p,q,r){const u=q.map((x,k)=>x-p[k]),v=r.map((x,k)=>x-p[k]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],L=Math.hypot(...n);tri(a,p,q,r,n.map(x=>x/L),c);}
 for(let j=0;j<6;j++){const k=(j+1)%6;face(M[j],M[k],I[j]);face(M[k],I[k],I[j]);}
 for(let j=0;j<6;j++)face(I[j],I[(j+1)%6],ridge);
}
function appendEngravePhysicalSide(a,i,low){
 const n=[Math.cos((i+.5)*TAU/6),.2,Math.sin((i+.5)*TAU/6)],c=i%2?[.18,.35,.37]:[.10,.23,.3],lo=1.10,hi=2.12,H=2.5-PILLAR_BEVEL_H,L=engravePoint(i,0,lo),R=engravePoint(i,1,lo),C=engravePoint(i,.5,lo),UL=engravePoint(i,0,hi),UR=engravePoint(i,1,hi),UC=engravePoint(i,.5,hi),TL=engravePoint(i,0,H),TR=engravePoint(i,1,H);
 if(low.some(p=>p[1]>=lo))throw Error('engraving physical lower clearance');
 const plain=(p,q,r)=>tri(a,p,q,r,n,c);
 // Preserve every real original base rim endpoint, weld horizontal strips.
 plain(C,R,low[low.length-1]);for(let k=low.length-2;k>=0;k--)plain(C,low[k+1],low[k]);plain(C,low[0],L);
 plain(UC,UL,TL);plain(UC,TL,TR);plain(UC,TR,UR);
 const outer=[UC,UR,R,C,L,UL];
 if(i%2){
  const inner=engraveMouth(i);
  for(let k=0;k<6;k++){const j=(k+1)%6;plain(outer[k],outer[j],inner[k]);plain(outer[j],inner[j],inner[k]);}
  appendEngraveActual(a,i);
 }else{
  const mid=engravePoint(i,.5,ENGRAVE_CY);
  for(let k=0;k<6;k++)plain(outer[k],outer[(k+1)%6],mid);
 }
}
