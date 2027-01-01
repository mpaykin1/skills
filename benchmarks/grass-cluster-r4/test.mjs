import assert from 'node:assert/strict';import {createRequire} from 'node:module';import {buildGrassClusterHQ,sourceRootHeights,clusterDisplacement,clusterEnvelopeCorners} from './cluster.mjs';
const req=createRequire(import.meta.url),T=req(process.env.THREE_MODULE||'three'),g=buildGrassClusterHQ(T),p=g.attributes.position,u=g.attributes.uv,rr=g.attributes.agRoot;
assert.equal(p.count,160);assert.equal(g.index.count,384);const source=(x,z)=>1+.12*x-.075*z;
let enveloped=0,roots=0,other=0,min=Infinity,max=0;const tmp=new T.Object3D(),v=new T.Vector3();
for(let i=0;i<84;i++){
 tmp.position.set((i%7)-3,0,(i%12)-5);tmp.position.y=source(tmp.position.x,tmp.position.z);tmp.rotation.y=i*.271;tmp.scale.setScalar(.78+(i%11)*.037);tmp.updateMatrix();
 const heights=sourceRootHeights(T,g,tmp.matrix,source),d=tmp.position.dot(new T.Vector3(.173,.91,.217));
 for(const t of [0,1.25,4,7,15])for(let j=0;j<p.count;j++){const a=clusterDisplacement([p.getX(j),p.getY(j),p.getZ(j)],[u.getX(j),u.getY(j)],[rr.getX(j),rr.getY(j)],heights,t,d);const box=clusterEnvelopeCorners([p.getX(j),p.getY(j),p.getZ(j)],[u.getX(j),u.getY(j)],[rr.getX(j),rr.getY(j)],heights,d);for(let k=0;k<3;k++)assert(a[k]>=Math.min(...box.map(z=>z[k]))-1e-9&&a[k]<=Math.max(...box.map(z=>z[k]))+1e-9);enveloped++;v.fromArray(a).applyMatrix4(tmp.matrix);const err=v.y-source(v.x,v.z);if(u.getY(j)===0){roots++;max=Math.max(max,Math.abs(err));assert(Math.abs(err)<1e-7)}else{other++;min=Math.min(min,err);assert(err>0)}}
}
assert.throws(()=>sourceRootHeights(T,g,new T.Matrix4().makeScale(0,0,0),source));assert.throws(()=>sourceRootHeights(T,g,tmp.matrix,()=>NaN));assert.throws(()=>clusterDisplacement([0,0,0],[0,0],[0,0],[],0,0));
console.log(JSON.stringify({enveloped,rootSamples:roots,nonRootSamples:other,maxRootError:max,minNonroot:min,malformed:3,vertices:p.count,triangles:g.index.count/3}));
