const A=require('./aperture-bake.js'),assert=require('node:assert/strict');let seed=72131;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
let rayChecks=0,bvhChecks=0,negative=0,transmissionChecks=0,codecBytes=0;
for(let fixture=0;fixture<90;fixture++){
 let tris=[];for(let i=0;i<70;i++){let x=rnd()*10-5,y=rnd()*7-1,z=rnd()*10-5;tris.push(A.m14sTriangle([x,y,z],[x+rnd()*2+.01,y+rnd(),z+rnd()],[x+rnd(),y+rnd()*2+.01,z+rnd()*2+.01],'opaque',String(i),0,i));}
 let tree=A.m14sBVH(tris.slice());for(let j=0;j<90;j++){let o=[rnd()*16-8,rnd()*10-2,rnd()*16-8],raw=[rnd()*2-1,rnd()*2-1,rnd()*2-1],L=Math.hypot(...raw),d=raw.map(x=>x/L),max=18;let exact=tris.map(t=>({t,distance:A.m14sTriangleRay(o,d,t,max)})).filter(h=>h.distance!==null).sort((a,b)=>a.distance-b.distance);let got=A.m14sHits(tree,o,d,max);assert.equal(got.length,exact.length);for(let i=0;i<got.length;i++){assert.equal(got[i].t.id,exact[i].t.id);assert.ok(Math.abs(got[i].distance-exact[i].distance)<1e-9);rayChecks++}let nearest=A.m14sHits(tree,o,d,max,true);assert.equal(nearest.length,Math.min(1,exact.length));if(nearest.length)assert.equal(nearest[0].t.id,exact[0].t.id);bvhChecks++;
 }
}
let planes=(z,kind,id)=>[A.m14sTriangle([-1,-1,z],[1,-1,z],[1,1,z],kind,id,0,0),A.m14sTriangle([-1,-1,z],[1,1,z],[-1,1,z],kind,id,0,1)];
let glass=planes(1,'glass','W'),cloth=planes(.7,'cloth','C'),frame=planes(.5,'opaque','F'),o=[.1,-.2,0],d=[0,0,1];let q=A.m14sTransmission(A.m14sHits(A.m14sBVH(glass.slice()),o,d,2),'W');assert.equal(q.value,.72);transmissionChecks++;
q=A.m14sTransmission(A.m14sHits(A.m14sBVH([...glass,...cloth]),o,d,2),'W');assert.ok(Math.abs(q.value-.0576)<1e-12);transmissionChecks++;
q=A.m14sTransmission(A.m14sHits(A.m14sBVH([...glass,...cloth,...frame]),o,d,2),'W');assert.equal(q.value,0);assert.equal(q.blocked.id,'F');transmissionChecks++;
q=A.m14sTransmission(A.m14sHits(A.m14sBVH(glass.slice()),o,d,2),'other');assert.equal(q.value,0);transmissionChecks++;
let source={position:[0,3,0],normal:[0,0,1],strength:72,intensity:.75};let e=A.m14sEnergy(source,[0,0,3],[0,1,0],.72);assert.ok(e>0);assert.ok(A.m14sEnergy(source,[0,0,6],[0,1,0],.72)<e);assert.ok(Math.abs(A.m14sEnergy(source,[0,0,3],[0,1,0],.0576)/e-.08)<1e-9);assert.equal(A.m14sEnergy(source,[0,0,-3],[0,1,0],.72),0);assert.equal(A.m14sEnergy(source,[0,0,3],[0,-1,0],.72),0);transmissionChecks+=5;
for(let n=1;n<=200;n++){let x=new Uint8Array(n*11*4);for(let j=0;j<x.length;j++)if(rnd()>.74)x[j]=Math.floor(rnd()*256);let q=A.m14sPackRGBA(x),r=A.m14sUnpackRGBA(q.bytes,x.length/4);assert.ok(x.every((v,j)=>v===r[j]));codecBytes+=x.length}
function reject(f){assert.throws(f);negative++}reject(()=>A.m14sTriangle([NaN,0,0],[1,0,0],[0,1,0],'opaque','',0,0));reject(()=>A.m14sPackRGBA(new Uint8Array(3)));reject(()=>A.m14sUnpackRGBA(new Uint8Array([0]),4));reject(()=>A.m14sUnpackRGBA(new Uint8Array([0,0,0,0,0,0]),4));reject(()=>A.m14sUnpackRGBA(new Uint8Array([5,0,0,0,1,0,1,1,1,1]),4));reject(()=>A.m14sUnpackRGBA(new Uint8Array(0),0));reject(()=>A.m14sUnpackRGBA(new Uint8Array([0,0,0,0,2,0,1,1,1,1]),4));
console.log(JSON.stringify({rayChecks,bvhChecks,transmissionChecks,codecBytes,negative}));
