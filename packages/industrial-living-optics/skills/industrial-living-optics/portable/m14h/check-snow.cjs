const assert=require('assert'),{m14hHash,m14hBank}=require('./snowbank.js');
let count=0,minArea=Infinity,maxDrift=0,unique=new Set;
function sub(a,b){return a.map((v,i)=>v-b[i])}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
for(let i=0;i<1000;i++){let r=[.15+.5*m14hHash(i,1),.12+.6*m14hHash(i,2),.10+.22*m14hHash(i,3)],a=m14hHash(i,4)*6.283185,ground=(x,z)=>.07*Math.sin(x*1.2+z)*Math.cos(z*.9);let p=m14hBank(i,3,-61,...r,a,ground),q=m14hBank(i,3,-61,...r,a,ground);assert.deepEqual(p,q);unique.add(JSON.stringify(p.points));let e=new Map(),vol=0;
 for(let j=0;j<p.ix.length;j+=3){let ix=p.ix.slice(j,j+3),u=ix.map(k=>p.points[k]),c=cross(sub(u[1],u[0]),sub(u[2],u[0])),area=Math.hypot(...c)*.5;assert(area>1e-7);minArea=Math.min(minArea,area);count++;let cr=cross(u[1],u[2]);vol+=u[0].reduce((s,v,k)=>s+v*cr[k],0)/6;
 for(let j=0;j<3;j++){let a=ix[j],b=ix[(j+1)%3],k=Math.min(a,b)+':'+Math.max(a,b),v=e.get(k)||[0,0];v[0]++;v[1]+=a<b?1:-1;e.set(k,v);}}
 assert(vol>0);for(let v of e.values()){assert.deepEqual(v,[2,0]);count++}for(let j=0;j<p.points.length;j++){let v=p.points[j],h=v[1]-ground(v[0],v[2]);if(j<12)assert(Math.abs(h+.026)<1e-12);if(j>=12&&j<36)assert(h>0);assert(p.colors[j].every(v=>v>=.5&&v<=1));count+=2}}
assert.equal(unique.size,1000);
let negatives=0;for(let vals of [[NaN,0,0,1,1,1,0,()=>0],[1,0,0,0,1,1,0,()=>0],[1,0,0,1,-1,1,0,()=>0],[1,0,0,1,1,0,0,()=>0],[1,0,0,1,1,1,Infinity,()=>0],[1,0,0,1,1,1,0,()=>NaN],[1,0,0,1,1,1,0,0]]){assert.throws(()=>m14hBank(...vals));negatives++}
console.log(JSON.stringify({variants:1000,unique:unique.size,checks:count,negatives,minArea,triangles:72,closedOrientedEdges:true}));
