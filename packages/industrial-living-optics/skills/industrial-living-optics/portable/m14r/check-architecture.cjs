const assert=require('node:assert/strict');const {m14rIndexArrays}=require('./architecture-index.js');const {m14pPackArrays}=require(process.argv[2]||'../m14p/exact-index.js');
let state=0x83818272;function rand(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state}
const keys=['position','normal','uv'],sizes=[3,3,2];let checks=0,fixtures=0,negatives=0,forcedCollision=0,totalCollisions=0;
function seq(a){return keys.map(k=>new Uint32Array(a[k].buffer,a[k].byteOffset,a[k].length))}
function equal(q,src){let a=seq(src),b=seq(q.arrays),count=src.position.length/3;for(let i=0;i<count;i++)for(let k=0;k<3;k++)for(let j=0;j<sizes[k];j++){assert.equal(a[k][i*sizes[k]+j],b[k][q.index[i]*sizes[k]+j]);checks++}}
for(let n=0;n<540;n++){
 let count=(n%77+3)*3,pool=Math.max(1,Math.floor(count*(.12+.75*((n%23)/22)))),a={};for(let k=0;k<3;k++){let v=new Float32Array(pool*sizes[k]);for(let j=0;j<v.length;j++)v[j]=(rand()|0)*1e-7;v[0]=-0;if(v.length>1)v[1]=0;a[keys[k]]=v;}
 let ids=Array.from({length:count},(_,i)=>i<pool?i:rand()%pool),src={};for(let k=0;k<3;k++){let t=new Float32Array(count*sizes[k]);for(let i=0;i<count;i++)for(let j=0;j<sizes[k];j++)t[i*sizes[k]+j]=a[keys[k]][ids[i]*sizes[k]+j];src[keys[k]]=t;}
 let q=m14rIndexArrays(src,n<12?0:0xffffffff);equal(q,src);fixtures++;totalCollisions+=q.collisions;if(n<12)forcedCollision+=q.collisions;
 try{let p=m14pPackArrays(src);assert.equal(q.saved,p.saved);assert.deepEqual([...q.index],[...p.ix]);for(let k of keys)assert.deepEqual([...new Uint32Array(q.arrays[k].buffer)],[...new Uint32Array(p.arrays[k].buffer)]);}catch(e){if(!String(e.message).includes('no verified buffer reduction'))throw e;assert.ok(q.saved<=0)}
}
// Same positions but different normals/UV/signed zero are distinct; equal triples can be reused.
let s={position:new Float32Array([0,0,0,-0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]),normal:new Float32Array([1,0,0,1,0,0,0,1,0,1,0,0,1,0,0,1,0,0]),uv:new Float32Array([0,0,0,0,0,0,1,0,0,0,0,0])};
let q=m14rIndexArrays(s,0);equal(q,s);assert.deepEqual([...q.index],[0,1,2,3,0,0]);fixtures++;forcedCollision+=q.collisions;
function reject(f){assert.throws(f);negatives++}
reject(()=>m14rIndexArrays(null));reject(()=>m14rIndexArrays({...s,color:new Float32Array(18)}));reject(()=>m14rIndexArrays({...s,position:new Float32Array(2)}));reject(()=>m14rIndexArrays({...s,uv:new Float64Array(12)}));let bad={...s,normal:s.normal.slice()};bad.normal[0]=NaN;reject(()=>m14rIndexArrays(bad));bad={...s,uv:s.uv.slice()};bad.uv[0]=Infinity;reject(()=>m14rIndexArrays(bad));reject(()=>m14rIndexArrays(s,-1));reject(()=>m14rIndexArrays(s,1.2));
// Uint16 upper bound: last first-seen vertex remains representable; no-benefit data is observable and not converted by the host.
let boundary={position:new Float32Array(65535*3),normal:new Float32Array(65535*3),uv:new Float32Array(65535*2)};for(let i=0;i<65535;i++)boundary.position[i*3]=i;let top=m14rIndexArrays(boundary);equal(top,boundary);assert.equal(top.unique,65535);assert.equal(top.index[65534],65534);assert.ok(top.saved<0);fixtures++;
reject(()=>m14rIndexArrays({position:new Float32Array(65538*3),normal:new Float32Array(65538*3),uv:new Float32Array(65538*2)}));
assert.ok(forcedCollision>0);
console.log(JSON.stringify({fixtures,checks,negatives,forcedCollision,totalCollisions,signedZeroSeams:true,exactFirstSeenOrder:true}));
