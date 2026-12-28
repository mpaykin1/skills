'use strict';
// Independent geometric witness; three-mesh-bvh 0.8.3 supplies only broad/narrow hit Boolean.
// Never interpret its coplanar (0,0,0) line placeholders as actual contact coordinates.
const {Vector3}=require('three');
const verts=t=>[t.a,t.b,t.c];
const diff=(a,b)=>a.clone().sub(b);
const maxEdge=v=>Math.max(v[0].distanceTo(v[1]),v[1].distanceTo(v[2]),v[2].distanceTo(v[0]));
function distinct(ps,eps){const out=[];for(const p of ps)if(!out.some(q=>q.distanceToSquared(p)<=eps*eps))out.push(p);return out;}
function cross2(a,b,p,axis,origin){const uv=axis===0?[1,2]:axis===1?[0,2]:[0,1];const x=k=>k.getComponent(uv[0])-origin.getComponent(uv[0]),y=k=>k.getComponent(uv[1])-origin.getComponent(uv[1]);return (x(b)-x(a))*(y(p)-y(a))-(y(b)-y(a))*(x(p)-x(a));}
function clipCoplanar(A,B,n,eps){
 const axis=[Math.abs(n.x),Math.abs(n.y),Math.abs(n.z)].indexOf(Math.max(Math.abs(n.x),Math.abs(n.y),Math.abs(n.z))),origin=A[0],signed=cross2(B[0],B[1],B[2],axis,origin);
 if(Math.abs(signed)<=eps*eps)return {kind:'unresolved',reason:'projected-degenerate',coplanar:true,points:[]};
 const orient=Math.sign(signed);let poly=A.map(p=>p.clone());
 for(let i=0;i<3&&poly.length;i++){
  const a=B[i],b=B[(i+1)%3],tol=eps*Math.max(eps,a.distanceTo(b)),next=[];
  const side=p=>orient*cross2(a,b,p,axis,origin);
  for(let j=0;j<poly.length;j++){
   const p=poly[j],q=poly[(j+1)%poly.length],dp=side(p),dq=side(q),inside=dp>=-tol,nextInside=dq>=-tol;
   if(inside)next.push(p.clone());
   if(inside!==nextInside){
    const denom=dp-dq;
    if(Math.abs(denom)>Number.EPSILON*Math.max(1,Math.abs(dp),Math.abs(dq)))next.push(p.clone().lerp(q,Math.max(0,Math.min(1,dp/denom))));
    else return {kind:'unresolved',reason:'clip-near-degenerate',coplanar:true,points:[]};
   }
  }
  poly=distinct(next,eps);
 }
 if(!poly.length)return {kind:'none',reason:'coplanar-separated',coplanar:true,points:[]};
 let area=0;for(let j=1;j<poly.length-1;j++)area+=diff(poly[j],poly[0]).cross(diff(poly[j+1],poly[0])).length()*.5;
 const kind=poly.length===1?'point':area<=eps*eps?'segment':'polygon';
 return {kind,coplanar:true,points:poly,area};
}
function triangleContactWitness(t1,t2){
 const A=verts(t1),B=verts(t2),edge=Math.max(maxEdge(A),maxEdge(B),1e-6),eps=1e-8*Math.max(1,edge);
 if([...A,...B].some(p=>![p.x,p.y,p.z].every(Number.isFinite)))return {kind:'unresolved',reason:'nonfinite',coplanar:false,points:[]};
 const na=diff(A[1],A[0]).cross(diff(A[2],A[0])),nb=diff(B[1],B[0]).cross(diff(B[2],B[0]));
 if(na.length()<=1e-12*edge*edge||nb.length()<=1e-12*edge*edge)return {kind:'unresolved',reason:'degenerate-source-triangle',coplanar:false,points:[]};
 na.normalize();nb.normalize();
 const da=A.map(p=>diff(p,B[0]).dot(nb)),db=B.map(p=>diff(p,A[0]).dot(na));
 const separated=d=>d.every(x=>x>eps)||d.every(x=>x< -eps);
 if(separated(da)||separated(db))return {kind:'none',reason:'plane-separated',coplanar:false,points:[]};
 if([...da,...db].every(x=>Math.abs(x)<=eps))return clipCoplanar(A,B,na,eps);
 const dir=na.clone().cross(nb);if(dir.lengthSq()<1e-20)return {kind:'unresolved',reason:'near-parallel-not-confirmed-coplanar',coplanar:false,points:[]};dir.normalize();
 function section(V,D){
  const out=[];
  for(let i=0;i<3;i++){
   const j=(i+1)%3,a=D[i],b=D[j];
   if(Math.abs(a)<=eps)out.push(V[i].clone());
   if((a>eps&&b< -eps)||(a< -eps&&b>eps))out.push(V[i].clone().lerp(V[j],a/(a-b)));
  }
  return distinct(out,eps);
 }
 const S=section(A,da),U=section(B,db);
 if(!S.length||!U.length)return {kind:'unresolved',reason:'inconsistent-plane-section',coplanar:false,points:[]};
 const origin=A[0],proj=p=>diff(p,origin).dot(dir);
 function interval(ps){let q=ps.map(p=>({p,k:proj(p)})).sort((a,b)=>a.k-b.k);return [q[0],q[q.length-1]];}
 const [al,ah]=interval(S),[bl,bh]=interval(U);const lo=Math.max(al.k,bl.k),hi=Math.min(ah.k,bh.k);
 if(lo>hi+eps)return {kind:'none',reason:'line-interval-separated',coplanar:false,points:[]};
 function at(t){if(ah.k-al.k<=eps)return al.p.clone();return al.p.clone().lerp(ah.p,Math.max(0,Math.min(1,(t-al.k)/(ah.k-al.k))));}
 const ps=hi-lo<=eps?[at((lo+hi)*.5)]:[at(lo),at(hi)];
 // Require actual point(s) on BOTH independently calculated source planes; uncertainty fail closed.
 if(ps.some(p=>Math.abs(diff(p,A[0]).dot(na))>eps*2||Math.abs(diff(p,B[0]).dot(nb))>eps*2))return {kind:'unresolved',reason:'witness-off-plane',coplanar:false,points:[]};
 return {kind:ps.length===1?'point':'segment',coplanar:false,points:ps};
}
function withinAnyJoint(witness,joints){return !['none','unresolved'].includes(witness.kind)&&witness.points.length>0&&joints.some(({p,r})=>Number.isFinite(r)&&r>=0&&witness.points.every(v=>v.distanceTo(p)<=r));}
module.exports={triangleContactWitness,withinAnyJoint};
