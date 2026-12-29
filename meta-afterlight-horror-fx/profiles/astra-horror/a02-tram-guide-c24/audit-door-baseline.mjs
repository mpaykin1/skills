import {pathToFileURL} from 'node:url';
const T=await import(pathToFileURL(process.env.THREE_MODULE).href);
import fs from 'node:fs';import crypto from 'node:crypto';import {refineTramSource,makeTramMaterials,R4_POSE} from './tram-module.mjs';import {installTramWeatheredEnamel} from './tram-weathered-enamel.mjs';
globalThis.THREE=T;globalThis.window=globalThis;globalThis.location={search:''};globalThis.document={createElement(){return {width:0,height:0,getContext(){return new Proxy({createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}}},{get(o,k){return k in o?o[k]:(()=>{})}})}}}};
eval(fs.readFileSync('art-kit.source.js','utf8'));
export function build(){
 const root=new T.Group(),art=METAWorldKit.library(),tram=METAWorldKit.railcar(root,art,{x:6.10,z:-6.6,length:8.6,windows:5,seed:19});tram.position.set(...R4_POSE.position);tram.rotation.set(...R4_POSE.rotation);tram.scale.setScalar(R4_POSE.scale);
 const M=makeTramMaterials(T,128);refineTramSource(T,tram,art,M,{seed:19,length:8.6,windows:5,roof:'round',contextPose:R4_POSE});const enamel=installTramWeatheredEnamel(T,tram,M,{enabled:true,seed:19,length:8.6,windows:5});
 root.updateMatrixWorld(true);return {T,root,tram,M,enamel};
}
export function localBounds(o,inv){o.geometry.computeBoundingBox();let a=o.geometry.attributes.position,v=new T.Vector3(),box=new T.Box3().makeEmpty(),m=inv.clone().multiply(o.matrixWorld);for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(m);box.expandByPoint(v);}return box}
export function digest(tram,skip=null){let inv=tram.matrixWorld.clone().invert(),h=crypto.createHash('sha256'),mesh=0,tri=0;tram.traverse(o=>{if(o.parent===skip||o===skip||!o.isMesh)return;h.update(o.name+JSON.stringify(o.matrixWorld.elements)+String(o.visible));for(const k of Object.keys(o.geometry.attributes).sort()){const a=o.geometry.attributes[k].array;h.update(k);h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength))}if(o.geometry.index){let a=o.geometry.index.array;h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength));}if(o.instanceMatrix)h.update(Buffer.from(o.instanceMatrix.array.buffer));if(o.instanceColor)h.update(Buffer.from(o.instanceColor.array.buffer));mesh++;tri+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3});return{sha:h.digest('hex'),mesh,tri,pose:[tram.position.toArray(),tram.quaternion.toArray(),tram.scale.toArray()]}}
if(process.argv[1]?.endsWith('audit-door-baseline.mjs')){
 let {tram,M}=build(),inv=tram.matrixWorld.clone().invert(),rows=[];tram.traverse(o=>{if(!o.isMesh)return;if(!o.visible)return;let b=localBounds(o,inv);rows.push({name:o.name,parent:o.parent.name,min:b.min.toArray(),max:b.max.toArray(),indexCount:o.geometry.index?.count,vertices:o.geometry.attributes.position.count});});
 console.log(JSON.stringify({digest:digest(tram),doorOpenings:tram.userData.std03.doorOpenings,near:rows.filter(x=>/door |doorway|threshold|guide |sliding |side load|belt beam|sill/.test(x.name)),all:rows},null,2));
}
