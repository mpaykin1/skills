const fs=require('fs'),path=require('path'),assert=require('assert/strict'),T=require(process.env.THREE_MODULE||'three');
const f=new Function(fs.readFileSync(path.join(__dirname,'sharing.js'),'utf8')+';return {isolateSkyAttribute,sourceAttributeShell}')();
let cases=0,ptr=0,rejects=0;
for(let N=2;N<33;N++){
 const g=new T.BoxGeometry(1,.7,.5),mat=new T.MeshStandardMaterial();g.computeBoundingBox();g.computeBoundingSphere();g.addGroup(0,6,0);g.setDrawRange(0,24);const mesh=Array.from({length:N},()=>new T.Mesh(g,mat));
 let objects=mesh.map((o,i)=>[String(i),o]);assert.equal(f.isolateSkyAttribute(objects,T.BufferGeometry),N-1);
 assert.equal(new Set(mesh.map(x=>x.geometry)).size,N);
 for(let i=0;i<N;i++){
  let q=mesh[i].geometry;assert.equal(q.index,g.index);assert.deepEqual(q.groups,g.groups);assert.deepEqual(q.drawRange,g.drawRange);assert.equal(q.boundingSphere,g.boundingSphere);
  for(const k of ['position','normal','uv']){assert.equal(q.attributes[k],g.attributes[k]);ptr++}
  q.setAttribute('aMarineSky',new T.BufferAttribute(new Uint8Array(q.attributes.position.count*2).fill(i),2,true))
 }
 for(let i=0;i<N;i++)assert(mesh[i].geometry.attributes.aMarineSky.array.every(x=>x===i));
 assert.equal(new Set(mesh.map(x=>x.geometry.attributes.aMarineSky)).size,N);cases++;
}
for(const q of [null,{},new T.BufferGeometry()]){assert.throws(()=>f.sourceAttributeShell(T.BufferGeometry,q));rejects++}
console.log(JSON.stringify({cases,immutablePointerChecks:ptr,rejects,scope:'real Three generic fixture; coordinated lifetime required'}));
