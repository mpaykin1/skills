import {scalar} from "./scalar-jacobian.mjs";
import assert from "node:assert/strict";
function old(A,P,N,pivot,w,grad){
 const r=P.map((k,i)=>k-pivot[i]),delta=[A[0]*r[0]+A[1]*r[1]+A[2]*r[2],A[3]*r[0]+A[4]*r[1]+A[5]*r[2],A[6]*r[0]+A[7]*r[1]+A[8]*r[2]];
 const p=[P[0]+w*delta[0],P[1]+w*delta[1],P[2]+w*delta[2]];
 const J=A.map((k,i)=>(i%4===0?1:0)+w*k+delta[Math.floor(i/3)]*grad[i%3]);
 const [a,b,c,d,e,f,h,i,k]=J,co=[e*k-f*i,f*h-d*k,d*i-e*h,c*i-b*k,a*k-c*h,b*h-a*i,b*f-c*e,c*d-a*f,a*e-b*d],det=a*co[0]+b*co[1]+c*co[2];
 if(!(det>.65))throw Error("wrist Jacobian");
 const [nx,ny,nz]=N,X=co[0]*nx+co[1]*ny+co[2]*nz,Y=co[3]*nx+co[4]*ny+co[5]*nz,Z=co[6]*nx+co[7]*ny+co[8]*nz,len=Math.hypot(X,Y,Z);if(!(len>0))throw Error("wrist normal");
 return{p,n:[X/len,Y/len,Z/len],det,maxMove:w*Math.hypot(...delta)}
}
let seed=17113;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296},vec=()=>Array.from({length:3},()=>rand()*2-1);let ok=0,reject=0;
for(let j=0;j<10000;j++){
 const angle=(rand()-.5)*.18,c=Math.cos(angle),s=Math.sin(angle),R=j%2?[1,0,0,0,c,-s,0,s,c]:[c,-s,0,s,c,0,0,0,1],A=R.map((x,i)=>x-(i%4===0?1:0)),P=vec(),N=vec(),pivot=vec(),w=rand(),grad=vec();let x,y,e0,e1;
 try{x=old(A,P,N,pivot,w,grad)}catch(e){e0=e.message}
 try{y=scalar(A,P,N,pivot,w,grad)}catch(e){e1=e.message}
 assert.equal(e0,e1);if(e0)reject++;else{assert.deepStrictEqual(x,y);ok++}
}
assert.throws(()=>scalar([-2,0,0,0,0,0,0,0,0],[1,1,1],[1,0,0],[0,0,0],1,[0,0,0]));
console.log(JSON.stringify({cases:10000,exact:ok,equalReject:reject,explicitReject:1,scope:"original scalar arithmetic/Jacobian only"}))
