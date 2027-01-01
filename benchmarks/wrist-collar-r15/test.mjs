import assert from'node:assert/strict';import {wristPose,independentAngles}from'./wrist-field.mjs';
let samples=0,maxJ=0,maxOrth=0,minDet=Infinity;const d=[.6,.8,0],pivot=[.5,.25,0],N=[0,0,1],eps=1e-6;
for(let k=0;k<53;k++)for(let j=0;j<33;j++)for(let axis of ['x','z']){
 const P=[.1+k*.011,.02+j*.014,.12],ang=independentAngles(j/32)[k%4],x=wristPose(P,N,pivot,d,.15,.8,axis,ang);
 for(let m=0;m<3;m++){let a=P.slice(),b=P.slice();a[m]+=eps;b[m]-=eps;const U=wristPose(a,N,pivot,d,.15,.8,axis,ang).position,V=wristPose(b,N,pivot,d,.15,.8,axis,ang).position;for(let i=0;i<3;i++)maxJ=Math.max(maxJ,Math.abs((U[i]-V[i])/(2*eps)-x.J[i*3+m]));}
 for(let i=0;i<2;i++)maxOrth=Math.max(maxOrth,Math.abs(x.normal[0]*x.J[i]+x.normal[1]*x.J[i+3]+x.normal[2]*x.J[i+6]));minDet=Math.min(minDet,x.det);if(x.w===0)assert.deepEqual(x.position,P);samples++;
}
assert(maxJ<1e-5&&maxOrth<1e-10);for(let i=0;i<4;i++)assert(Math.abs(independentAngles(0)[i]-independentAngles(1)[i])<1e-12)
let reject=0;for(const t of [-.1,1.1,NaN,Infinity]){assert.throws(()=>independentAngles(t));reject++}assert.throws(()=>wristPose([0,0,0],N,pivot,d,0,1,'y',3));reject++;
console.log(JSON.stringify({samples,maxJ,maxOrth,minDet,rejected:reject,periodic:true}));
