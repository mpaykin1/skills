import {build,digest,localBounds} from './audit-door-baseline.mjs';import {installTramGuideC24} from './tram-guide-c24.mjs';import {installTramInteriorMountC25} from './tram-interior-mounts-c25.mjs';
import {auditAsset,compactAsset,visibleTree} from './asset-integration.mjs';const {mergeGeometries}=await import((await import('node:url')).pathToFileURL(process.env.THREE_BUFFER_UTILS).href);
import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';
const {T,tram,M,enamel}=build(),c24=installTramGuideC24(T,tram,M,{enabled:true});tram.updateMatrixWorld(true);const old=[];tram.traverse(o=>{if(o.isMesh)old.push(o)});
const sha=a=>crypto.createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
function mark(o){return JSON.stringify({name:o.name,m:o.matrixWorld.elements,visible:o.visible,attributes:Object.fromEntries(Object.entries(o.geometry.attributes).map(([k,a])=>[k,sha(a.array)])),index:o.geometry.index?sha(o.geometry.index.array):null,instance:o.instanceMatrix?sha(o.instanceMatrix.array):null,instanceColor:o.instanceColor?sha(o.instanceColor.array):null});}
const saved=old.map(o=>[o,mark(o),o.material]),oldMaps=Object.values(M).filter(m=>m?.isMaterial).map(m=>[m,m.map,m.normalMap,m.roughnessMap,m.metalnessMap,m.onBeforeCompile,m.customProgramCacheKey]);const c24Before=c24.probe(),before=digest(tram),base=auditAsset(T,tram,'tram');
assert(!installTramInteriorMountC25(T,tram,M,{enabled:false}).enabled);assert(before.sha===digest(tram).sha);
const c25=installTramInteriorMountC25(T,tram,M,{enabled:true});const after=auditAsset(T,tram,'tram'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const sourceExact=saved.every(([o,d,m])=>mark(o)===d&&o.material===m),mapExact=oldMaps.every(([m,a,n,r,z,f,k])=>m.map===a&&m.normalMap===n&&m.roughnessMap===r&&m.metalnessMap===z&&m.onBeforeCompile===f&&m.customProgramCacheKey===k);
const c24Exact=same(c24Before,c24.probe()),poseExact=same(base.root,after.root),contactsExact=same(base.contacts,after.contacts),doorExact=same(base.doorRays,after.doorRays),windowExact=same(base.windowRays,after.windowRays);
assert(sourceExact&&mapExact&&c24Exact&&poseExact&&contactsExact&&doorExact&&windowExact);
const inv=tram.matrixWorld.clone().invert(),bb=c25.parts.map(o=>localBounds(o,inv).expandByScalar(.002)),rows=[],raw=[],positionRaw=[];let off=0;
function record(o,m,id,newPart=false,instance=-1){
 const p=o.geometry.attributes.position,I=o.geometry.index?.array,n=I?.length??p.count,v=new T.Vector3(),b=new T.Box3().makeEmpty();for(let i=0;i<p.count;i++)b.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(m));
 if(!newPart&&!bb.some(q=>q.intersectsBox(b)))return;
 let coords=new Float64Array(n*3);for(let j=0;j<n;j++)v.fromBufferAttribute(p,I?.[j]??j).applyMatrix4(m).toArray(coords,j*3);raw.push(Buffer.from(coords.buffer));
 rows.push({id,name:o.name,source:newPart?'new':'old',instance,start:off,triangles:n/3,min:b.min.toArray(),max:b.max.toArray()});off+=n/3;
 if(newPart){let a=new Float64Array(p.count*3);for(let i=0;i<p.count;i++)v.fromBufferAttribute(p,i).applyMatrix4(m).toArray(a,i*3);positionRaw.push(Buffer.from(a.buffer));}
}
for(let k=0;k<old.length;k++){const o=old[k];if(!visibleTree(o))continue;const matrix=inv.clone().multiply(o.matrixWorld);if(o.isInstancedMesh){for(let j=0;j<o.count;j++){let im=new T.Matrix4();o.getMatrixAt(j,im);record(o,matrix.clone().multiply(im),'old-'+k+'-'+j,false,j)}}else record(o,matrix,'old-'+k)}
for(let k=0;k<c25.parts.length;k++)record(c25.parts[k],inv.clone().multiply(c25.parts[k].matrixWorld),'new-'+k,true);
const contacts=c25.records.map((r,k)=>({part:'new-'+k,bracket:'old-'+old.indexOf(r.sourceBracket),beam:'old-'+old.indexOf(r.sourceBeam),rail:'old-'+old.indexOf(r.sourceRail),normal:r.sourcePlaneNormal,center:r.originalOuterCenter,rim:r.sourceRim,face:r.sourceBeamFace,side:r.side}));
fs.writeFileSync('actual-c25-triangles.f64',Buffer.concat(raw));fs.writeFileSync('actual-c25-new-vertices.f64',Buffer.concat(positionRaw));fs.writeFileSync('actual-c25-part-map.json',JSON.stringify({rows,contacts},null,2));
const on={sourceExact,sourceMaterialAndMapsExact:mapExact,C24PreservedExact:c24Exact,poseExact,sourceWheelContactsExact:contactsExact,doorRaysExact:doorExact,windowRaysExact:windowExact,sourceMeshCount:old.length,beforeTriangles:base.visibleTriangles,afterTriangles:after.visibleTriangles,sourceBoundsExact:same(base.bounds,after.bounds),geometry:c25.probe()};
c25.restore();assert(before.sha===digest(tram).sha);const afterRestore=digest(tram);
const c25b=installTramInteriorMountC25(T,tram,M,{enabled:true});assert(same(c25.probe(),c25b.probe()));const bat=compactAsset(T,mergeGeometries,tram,new Set(tram.children.filter(o=>o.isGroup)),true);
const post=auditAsset(T,tram,'tram'),batchDoorRayExact=same(post.doorRays.map(r=>r.clear),after.doorRays.map(r=>r.clear)),batchWindowRayExact=same(post.windowRays.map(r=>r.clear),after.windowRays.map(r=>r.clear));
assert(batchDoorRayExact&&batchWindowRayExact);
const proof={scope:'actual retained tram C24 ON and C25 local interior mounts, CPU proof only; no native art, iPhone or full engineering claim',beforeDigest:before.sha,restoreDigest:afterRestore.sha,exactRestore:before.sha===afterRestore.sha,on,batch:bat,batchDoorRayExact,batchWindowRayExact};
fs.writeFileSync('actual-c25-cpu-proof.json',JSON.stringify(proof,null,2));console.log('CPU',sourceExact,mapExact,c24Exact,poseExact,doorExact,windowExact,proof.exactRestore,bat.compaction);
