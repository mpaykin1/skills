import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {buildFineGrass,bindFineMacro} from './fine-grass.mjs';
const T=createRequire(import.meta.url)(process.env.THREE_MODULE);
const roots=Array.from({length:16},(_,j)=>{let a=j*2.39996323+.21*Math.sin(j*1.31),r=.045+.092*(.5+.5*Math.sin(j*2.17+.3));return [Math.cos(a)*r,Math.sin(a)*r]});
const prior={userData:{roots}},p=buildFineGrass(T,prior),q=buildFineGrass(T,prior);
assert.equal(p.index.count/3,128);assert.equal(p.attributes.position.count,192);
for(const key of ['position','uv','agRoot','normal'])assert.deepEqual(p.attributes[key].array,q.attributes[key].array);
assert.deepEqual(p.index.array,q.index.array);
const v=p.attributes.position,root=p.attributes.agRoot;
let nr=0,minArea=Infinity;
for(let j=0;j<v.count;j++)if(p.attributes.uv.getY(j)===0){assert.equal(v.getX(j),root.getX(j));assert.equal(v.getY(j),0);assert.equal(v.getZ(j),root.getY(j));nr++}
assert.equal(nr,32);
const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
for(let j=0;j<p.index.count;j+=3){
 a.fromBufferAttribute(v,p.index.getX(j));b.fromBufferAttribute(v,p.index.getX(j+1));c.fromBufferAttribute(v,p.index.getX(j+2));minArea=Math.min(minArea,b.sub(a).cross(c.sub(a)).length()/2)
}
assert(minArea>0);
const make=()=>Array.from({length:4},()=>new T.InstancedBufferAttribute(new Float32Array(8),4));
const h1=make(),h2=make(),g1=bindFineMacro(T,p,h1),g2=bindFineMacro(T,p,h2);
for(const k of Object.keys(p.attributes)){assert.equal(g1.attributes[k],p.attributes[k]);assert.equal(g2.attributes[k],p.attributes[k])}assert.equal(g1.index,g2.index);
for(let k=0;k<4;k++){assert.equal(g1.getAttribute('agHeight'+k),h1[k]);assert.notEqual(g1.getAttribute('agHeight'+k),g2.getAttribute('agHeight'+k))}
assert.throws(()=>bindFineMacro(T,p,[]));assert.throws(()=>bindFineMacro(T,p,[...make().slice(0,3),new T.BufferAttribute(new Float32Array(8),4)]));
console.log(JSON.stringify({vertices:v.count,triangles:p.index.count/3,rootOccurrences:nr,minArea,staticBuffersShared:true,mutableBuffersIndependent:true,malformedRejected:2}));
