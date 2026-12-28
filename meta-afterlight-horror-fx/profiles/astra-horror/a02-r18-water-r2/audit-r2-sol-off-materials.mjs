// CPU-only actual retained receiver functions and exact R17/R2 batching bodies; no native claim.
import * as T from '../abyss-recovery/triage/deps/node_modules/three/build/three.module.js';
import {mergeGeometries} from '../abyss-recovery/triage/deps/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),r17=fs.readFileSync('../a02-city-depth-r17/entry-tail.mjs','utf8'),r2=fs.readFileSync('entry-tail.mjs','utf8'),src=fs.readFileSync('sol-vegetation.mjs','utf8');
function between(s,a,b){const start=s.indexOf(a),stop=s.indexOf(b,start+1);if(start<0||stop<0)throw Error('missing exact source');return s.slice(start,stop)}
const batchBody=between(r17,'function mergeStaticRoot(','function cityOwner('),newBatch=between(r2,'function mergeStaticRoot(','function cityOwner(');
const exactBatch=batchBody===newBatch;assert(exactBatch,'batch bodies unexpectedly changed');
const receiverBody=between(src,'  function coat(object, mode) {','  let detail;');
const root=new T.Group(),vegetation=new T.Group(),legacy=[new T.Group(),new T.Group()];root.add(vegetation,...legacy);vegetation.visible=false;
const stoneOwner=new T.Group(),otherOwner=new T.Group();stoneOwner.name='actual arcade pier fixture';otherOwner.name='unselected arch';root.add(stoneOwner,otherOwner);
const orig=new T.MeshStandardMaterial({color:0x867854,roughness:.64,metalness:.18}),wood=new T.MeshStandardMaterial({color:0x51452d,roughness:.7});
let oldMap=new T.DataTexture(new Uint8Array([3,4,5,255]),1,1),oldNormal=new T.DataTexture(new Uint8Array([128,128,255,255]),1,1),oldRough=new T.DataTexture(new Uint8Array([220,220,220,255]),1,1);
Object.assign(orig,{map:oldMap,normalMap:oldNormal,roughnessMap:oldRough});Object.assign(wood,{map:oldMap,normalMap:oldNormal,roughnessMap:oldRough});
orig.onBeforeCompile=s=>{s.originalReceiverMarker=true};orig.customProgramCacheKey=()=>'original source';
const geom=mergeGeometries([new T.BoxGeometry(1,1,1),new T.BoxGeometry(1,1,1).translate(3,0,0)]),mixed=new T.Mesh(geom,orig);root.add(mixed);
const timber=new T.Mesh(new T.BoxGeometry(),wood),paving=new T.Mesh(new T.BoxGeometry(),orig);root.add(timber,paving);
const stoneOwners=new Set([stoneOwner]),woodMaterials=new Set([wood]),pavingMeshes=new Set([paving]),cityBatchMeta=new WeakMap([[mixed,[{start:0,end:12,owner:stoneOwner},{start:12,end:24,owner:otherOwner}]]]);
const receivers=new Map(),variants=new Map(),contactControls=Object.fromEntries(['rust','water','soil'].map(k=>[k,{value:1}])),soil={texture:new T.Data3DTexture(new Uint8Array([0]),1,1,1),min:new T.Vector3(),span:new T.Vector3(1,1,1)},inspectOffset={value:new T.Vector3()},sources=[],level=.225;
const originalMaterial=mesh=>receivers.get(mesh)?.original??mesh.material;
const factory=new Function('T','root','vegetation','legacy','receivers','variants','woodMaterials','stoneOwners','pavingMeshes','contactControls','soil','inspectOffset','sources','level',receiverBody+'\nreturn {coat,bindReceivers,set,syncMaterials};');
const controller=factory(T,root,vegetation,legacy,receivers,variants,woodMaterials,stoneOwners,pavingMeshes,contactControls,soil,inspectOffset,sources,level);
const checked=[mixed,timber,paving],before=checked.map(o=>({o,material:o.material,index:o.geometry.index,attributes:Object.fromEntries(Object.entries(o.geometry.attributes).map(([k,a])=>[k,sha(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))]))}));
controller.bindReceivers(cityBatchMeta);controller.set(false);
const mask=mixed.geometry.attributes.solContact,oldIndex=geom.index;
const selected=new Set(Array.from(oldIndex.array).slice(0,36));const maskOK=mask&&Array.from(mask.array).every((v,i)=>v===(selected.has(i)?1:0));
const beforeMapsExact=checked.every(o=>o.material===originalMaterial(o))&&legacy.every(o=>o.visible)&&!vegetation.visible;
const next={map:new T.DataTexture(new Uint8Array([30,40,50,255]),1,1),normalMap:new T.DataTexture(new Uint8Array([129,127,255,255]),1,1),roughnessMap:new T.DataTexture(new Uint8Array([180,180,180,255]),1,1)};
const oldMaps=[oldMap,oldNormal,oldRough];
// Exact source finalization logic, with the fixture root and identical material references.
root.traverse(o=>{const m=originalMaterial(o);if(!m||Array.isArray(m))return;let changed=false;for(const [prop,idx] of [['map',0],['normalMap',1],['roughnessMap',2]])if(m[prop]===oldMaps[idx]&&oldMaps[idx]){m[prop]=next[prop];changed=true;}if(changed)m.needsUpdate=true;});
controller.syncMaterials();const finalMapPointers=checked.every(o=>['map','normalMap','roughnessMap'].every(k=>o.material[k]===next[k]));const variantsExact=[...receivers.values()].every(({original,coating})=>original!==coating&&coating.map===original.map&&coating.normalMap===original.normalMap&&coating.roughnessMap===original.roughnessMap);
controller.set(true);const allCoats=checked.every(o=>o.material===receivers.get(o).coating);controller.set(false);
const geometryUntouched=before.every(({o,index,attributes})=>o.geometry.index===index&&Object.entries(attributes).every(([k,h])=>{const a=o.geometry.attributes[k];return sha(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))===h;}));
const pointersRestored=before.every(v=>v.o.material===v.material&&['map','normalMap','roughnessMap'].every(k=>v.o.material[k]===next[k]));
const sourceCallbackUnchanged=orig.customProgramCacheKey()==='original source';
const checks={exactR17AndR2BatchBodies:exactBatch,selectedVerticesOnlyMask:maskOK,offOriginalMaterialPointers:beforeMapsExact,mapFinalizationPointers:finalMapPointers,variantMapSync:variantsExact,enabledUsesCoats:allCoats,disabledRestoresExactSources:pointersRestored,originalGeometryAttributesExact:geometryUntouched,originalCallbackUnchanged:sourceCallbackUnchanged};
const result={scope:'Extract exact authored SoL receiver and batching functions in actual Three r160 CPU fixture; no shader compilation or full scene render.',batchSourceSHA:sha(batchBody),receiverSourceSHA:sha(receiverBody),actualReceiverCount:receivers.size,maskSelectedVertices:selected.size,maskTotalVertices:mask?.count,checks,limit:'Disabled SOL source leaves an extra unused solContact vertex attribute on mixed batches; original attributes/material references unchanged in fixture. Final visible material inventories/shadow/renderer startup remain a matched native check.'};
console.log(JSON.stringify(result,null,2));assert(Object.values(checks).every(Boolean));
