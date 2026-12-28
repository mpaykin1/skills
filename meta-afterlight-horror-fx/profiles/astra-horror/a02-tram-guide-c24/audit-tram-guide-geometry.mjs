import {build,localBounds,digest} from './audit-door-baseline.mjs';import {installTramGuideC24} from './tram-guide-c24.mjs';
import {auditAsset,compactAsset,visibleTree} from './asset-integration.mjs';
const {mergeGeometries}=await import((await import('node:url')).pathToFileURL(process.env.THREE_BUFFER_UTILS).href);
import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';
const {T,tram,M,enamel}=build();let sourceMeshes=[];tram.traverse(o=>{if(o.isMesh)sourceMeshes.push(o)});
const sha=arr=>crypto.createHash('sha256').update(Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength)).digest('hex');
function geometryDigest(o){return JSON.stringify({name:o.name,m:o.matrixWorld.elements,attrs:Object.fromEntries(Object.entries(o.geometry.attributes).map(([k,a])=>[k,sha(a.array)])),index:o.geometry.index?sha(o.geometry.index.array):null,instance:o.instanceMatrix?sha(o.instanceMatrix.array):null,instanceColor:o.instanceColor?sha(o.instanceColor.array):null});}
const beforeItems=sourceMeshes.map(o=>[o,geometryDigest(o),o.material]);const oldMaterials=Object.values(M).filter(v=>v?.isMaterial).map(m=>[m,m.map,m.normalMap,m.roughnessMap,m.metalnessMap,m.onBeforeCompile,m.customProgramCacheKey]);const before=digest(tram),base=auditAsset(T,tram,'tram');
assert(installTramGuideC24(T,tram,M,{enabled:false}).enabled===false);assert(digest(tram).sha===before.sha);
const c=installTramGuideC24(T,tram,M,{enabled:true});const after=auditAsset(T,tram,'tram');
const sourceExact=beforeItems.every(([o,d,m])=>geometryDigest(o)===d&&o.material===m),materialsExact=oldMaterials.every(([m,a,n,r,z,f,k])=>m.map===a&&m.normalMap===n&&m.roughnessMap===r&&m.metalnessMap===z&&m.onBeforeCompile===f&&m.customProgramCacheKey===k);
const oldHidden=c.old.map(o=>({name:o.name,parent:o.parent.name,visible:o.visible}));
const contactExact=JSON.stringify(base.contacts)===JSON.stringify(after.contacts),poseExact=JSON.stringify(base.root)===JSON.stringify(after.root);
const originalClear=base.doorRays.map(r=>r.clear),afterClear=after.doorRays.map(r=>r.clear),originalWin=base.windowRays.map(r=>r.clear),afterWin=after.windowRays.map(r=>r.clear);
assert(sourceExact&&materialsExact&&contactExact&&poseExact);
assert(JSON.stringify(originalClear)===JSON.stringify(afterClear)&&JSON.stringify(originalWin)===JSON.stringify(afterWin));
const inv=tram.matrixWorld.clone().invert(),parts=c.group.children,sceneBroad=new T.Box3().makeEmpty();for(const o of parts)sceneBroad.union(localBounds(o,inv));
sceneBroad.expandByScalar(.002);const map=[],coords=[];let offset=0;
function record(o,m,id,flag,instance=-1){
 const a=o.geometry.attributes.position,I=o.geometry.index?.array,n=I?.length??a.count,v=new T.Vector3(),b=new T.Box3().makeEmpty();for(let k=0;k<a.count;k++)b.expandByPoint(v.fromBufferAttribute(a,k).applyMatrix4(m));
 if(!flag&&!b.intersectsBox(sceneBroad))return;
 let ts=new Float64Array(n*3);for(let k=0;k<n;k++)v.fromBufferAttribute(a,I?.[k]??k).applyMatrix4(m).toArray(ts,k*3);
 coords.push(Buffer.from(ts.buffer));map.push({id,name:o.name,parent:o.parent.name,part:flag,instance,start:offset,triangles:n/3,min:b.min.toArray(),max:b.max.toArray()});offset+=n/3;
}
for(let j=0;j<sourceMeshes.length;j++){
 const o=sourceMeshes[j];if(!visibleTree(o))continue;
 const M=inv.clone().multiply(o.matrixWorld);
 if(o.isInstancedMesh){for(let k=0;k<o.count;k++){let im=new T.Matrix4();o.getMatrixAt(k,im);record(o,M.clone().multiply(im),'old-'+j+'-'+k,false,k)}}else record(o,M,'old-'+j,false);
}
for(let k=0;k<parts.length;k++)record(parts[k],inv.clone().multiply(parts[k].matrixWorld),'new-'+k,true);
const mounts=c.attachments.map(({pad,receiver})=>({pad:'new-'+parts.indexOf(pad),receiver:'old-'+sourceMeshes.indexOf(receiver)}));
const stiffeners=sourceMeshes.map((o,i)=>[o,'old-'+i]).filter(([o])=>o.parent===c.old[1].parent&&o.name==='door leaf vertical stiffener').map(x=>x[1]);
fs.writeFileSync('actual-candidate-triangles.f64',Buffer.concat(coords));fs.writeFileSync('actual-candidate-part-index.json',JSON.stringify({map,mounts,stiffeners,section:c.probe().section},null,2));
const on={...c.probe(),sourceMeshesExact:sourceExact,oldMaterialPointersAndShadersExact:materialsExact,sourceContactsExact:contactExact,sourcePoseExact:poseExact,oldHidden,oldDoorRayClear:originalClear.filter(Boolean).length,newDoorRayClear:afterClear.filter(Boolean).length,doorRayResultsExact:JSON.stringify(originalClear)===JSON.stringify(afterClear),windowRayResultsExact:JSON.stringify(originalWin)===JSON.stringify(afterWin),beforeBounds:base.bounds,afterBounds:after.bounds,trianglesBefore:base.visibleTriangles,trianglesAfter:after.visibleTriangles};
c.restore();const restore=digest(tram);assert(before.sha===restore.sha);const on2=installTramGuideC24(T,tram,M,{enabled:true}),rerun=digest(tram);assert(on2.probe().newParts===c.probe().newParts);
const comp=new Set(tram.children.filter(x=>x.isGroup));let bat=compactAsset(T,mergeGeometries,tram,comp,true);
const post=auditAsset(T,tram,'tram'),sameDoorAfterBatch=JSON.stringify(post.doorRays.map(r=>r.clear))===JSON.stringify(afterClear),sameWinAfterBatch=JSON.stringify(post.windowRays.map(r=>r.clear))===JSON.stringify(afterWin);assert(sameDoorAfterBatch&&sameWinAfterBatch);
const result={scope:'actual retained R18 tram source module and old material maps. CPU before/after/off and exact Atlas compaction. No full source mesh collision or native art claim.',on,offExact:before.sha===restore.sha,batch:bat,postBatchDoorRayExact:sameDoorAfterBatch,postBatchWindowRayExact:sameWinAfterBatch};
fs.writeFileSync('actual-candidate-cpu-receipt.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
