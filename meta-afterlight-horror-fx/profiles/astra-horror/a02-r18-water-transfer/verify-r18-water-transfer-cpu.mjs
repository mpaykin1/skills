// Source-only regression. Extract the exact R18 batching functions from entry-tail.mjs; no browser.
import * as T from '../abyss-recovery/triage/deps/node_modules/three/build/three.module.js';
import {mergeGeometries} from '../abyss-recovery/triage/deps/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
import {buildCityArchitecture} from './architecture-reference.mjs';
import {installCityFacadeRelief} from './city-facade-relief-r17.mjs';
import {applyLegacyMaterialSource} from './legacy-material-std08.mjs';
import {installArcadeMasonryLayers} from './arcade-masonry-layer.mjs';
import {installHangingCableSource} from './hanging-cable-source.mjs';
import {installRoofFabric,batchRoofFabric} from './roof-fabric.mjs';
import {buildWaterContact as hardened} from './sol-water-contact.mjs';
import {makeWaterReflectionSources} from './sol-water-reflection.mjs';
import {rng} from './surface-forge.mjs';
import crypto from 'node:crypto';import fs from 'node:fs';import assert from 'node:assert/strict';
const {buildWaterContact:baseline}=await import(process.env.SOL_WATER_ORIGINAL||'../sol418-water-review/sol-water-contact.mjs');
const scene=new T.Scene(),root=new T.Group(),m=()=>new T.MeshStandardMaterial({vertexColors:true}),V=(x,y,z)=>new T.Vector3(x,y,z);scene.add(root);
const art={stone:m(),plaster:m(),metal:m()},materials={stone:m(),plaster:m(),pipe:m(),grille:m(),barkwood:m()};
let pickRoots=[],staticBatch={before:0,after:0,groups:0};const cityBatchMeta=new WeakMap();
const ctx={addProp(o){pickRoots.push(o);return o},motionObjects:[],colliders:[],V,rng,box(){throw Error('unexpected box')}};
globalThis.location={search:''};
buildCityArchitecture(T,root,scene,art,materials,ctx);const relief=installCityFacadeRelief(T,root,art,materials,{enabled:true});root.updateMatrixWorld(true);
const legacy=applyLegacyMaterialSource(T,root,{seed:51081,size:24,inheritWorldWeather:false,wet:true});installArcadeMasonryLayers(T,root);installHangingCableSource(T,root,materials,{...ctx,legacy});
const rf=installRoofFabric(T,root,{legacy,addProp:ctx.addProp,enabled:true});root.updateMatrixWorld(true);
const sourceHash=()=>{let h=crypto.createHash('sha256'),meshes=0,triangles=0;root.traverse(o=>{if(!o.isMesh)return;meshes++;let g=o.geometry;triangles+=(g.index?.count??g.attributes.position.count)/3;h.update(o.name);h.update(JSON.stringify(o.matrixWorld.elements));for(const [n,a]of Object.entries(g.attributes)){h.update(n);h.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));}if(g.index)h.update(Buffer.from(g.index.array.buffer,g.index.array.byteOffset,g.index.array.byteLength));});return {meshes,triangles,sha256:h.digest('hex')};};
const srcBefore=sourceHash(),t0=performance.now(),old=baseline(T,root,.225),t1=performance.now(),next=hardened(T,root,.225),t2=performance.now(),srcAfter=sourceHash();
const od=old.texture.image.data,nd=next.texture.image.data;let byteDiff=0;for(let i=0;i<od.length;i++)if(od[i]!==nd[i])byteDiff++;
const summarize=f=>({candidateMeshes:f.receipt.candidateMeshes,bytes:f.receipt.bytes,slices:f.receipt.slices.map(({owners,...r})=>({...r,ownerCount:owners.length}))});
const entry=fs.readFileSync(new URL('./entry-tail.mjs',import.meta.url),'utf8'),batchCode=entry.slice(entry.indexOf('function mergeStaticRoot('),entry.indexOf('function cityOwner('));
const batchSourceSHA=crypto.createHash('sha256').update(batchCode).digest('hex');
// Exact owned source body, with explicit fixture globals, not a reimplementation.
const makeBatches=new Function('T','root','mergeGeometries','staticBatch','cityBatchMeta','pickRoots',batchCode+'\nreturn {mergeStaticRoot,batchDistantCity,pick:()=>pickRoots};');
const {mergeStaticRoot,batchDistantCity}=makeBatches(T,root,mergeGeometries,staticBatch,cityBatchMeta,pickRoots);
for(const o of pickRoots)if(!o.userData.roofFabric&&!o.name.startsWith('Hanging'))mergeStaticRoot(o);
const city=batchDistantCity(),roof=batchRoofFabric(T,mergeGeometries,root,rf,cityBatchMeta);roof.toggle(true);
const tram=new T.Group(),lamp=new T.PointLight(),glass=new Set(),emitters=[];const forms=makeWaterReflectionSources(T,root,cityBatchMeta,{tram,lamp,glass,emitters});
const role=o=>{for(let n=o;n&&n!==root;n=n.parent){if(n===tram)return'tram';if(n.userData?.roofFabric||/^(arcade pier|open stone arcade bay|cast iron canopy column|near floodgate right eroded stone pier|riveted steel roof truss|Canopy )/.test(n.name))return'arches';if(/^(terraced city house|hillside terrace|cypress silhouette|hilltop civic dome|distant waterfront masonry colonnade)/.test(n.name))return'city';}return null;};
function verify(label,disabled){
  forms.prepare();const probe=forms.probe(),registered=[];root.traverseVisible(o=>{if(!o.isMesh)return;const spans=cityBatchMeta.get(o);if(!spans&&!role(o))return;registered.push({o,spans,role:role(o),index:o.geometry.index,positions:o.geometry.attributes.position.count,visible:o.visible});});
  for(const n of disabled)forms.hideSource(n,false);
  const restore=forms.apply(false);let fails=[],checkedSpans=0,expectedRemoved=0,actualRemoved=0,direct=0;
  for(let v of registered){
    const {o,spans,index,positions}=v;
    if(spans){const count=(index?.count??positions);const keep=[];for(let s of spans){checkedSpans++;if(disabled.includes(role(s.owner)))continue;for(let i=s.start*3;i<s.end*3;i++)keep.push(index?index.getX(i):i);}
      const skip=spans.some(s=>disabled.includes(role(s.owner))),actual=o.geometry.index;
      if(skip){expectedRemoved+=(count-keep.length);actualRemoved+=(count-(actual?.count??positions));if(actual?.count!==keep.length||keep.some((x,i)=>actual.getX(i)!==x))fails.push(o.name);}
      else if(actual!==index)fails.push('unexpected mutation '+o.name);
    }else if(disabled.includes(v.role)){direct++;if(o.visible)fails.push('visible direct '+o.name);}else if(o.visible!==v.visible)fails.push('mutated direct '+o.name);
  }
  restore();for(const n of disabled)forms.hideSource(n,true);
  const restoreExact=registered.every(v=>v.o.geometry.index===v.index&&v.o.visible===v.visible);
  return{label,disabled,domains:probe.domains,mixed:probe.mixed,checkedSpans,expectedRemoved,actualRemoved,directDisabled:direct,restoreExact,fails,pass:restoreExact&&!fails.length&&expectedRemoved===actualRemoved};
}
const tests=[verify('actual normal R18 batches arches only',['arches']),verify('actual normal R18 batches city only',['city']),verify('actual mixed arches city',['arches','city'])];
roof.toggle(false);tests.push(verify('actual R18 roof source roots after unbatch',['arches']));roof.toggle(true);tests.push(verify('actual rebuilt R18 roof batch maps',['arches']));
const result={scope:'Authentic R18 city/arcade/cable/RF2 roof source geometry + exact batching functions; no native, no tram/clock/kiosk real furniture, no full-world collision/graphics acceptance.',sourceBefore:srcBefore,sourceAfter:srcAfter,sourceExact:JSON.stringify(srcBefore)===JSON.stringify(srcAfter),roofParts:rf.probe().parts,facade:relief.probe(),contacts:{old:summarize(old),hardened:summarize(next),byteDiff,cpuMs:[t1-t0,t2-t1]},batchSourceSHA,staticBatch,city,roof:roof.receipt,tests};
console.log(JSON.stringify(result,null,2));assert(result.sourceExact&&tests.every(t=>t.pass));
