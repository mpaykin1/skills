// Source architecture only. Real R16/PR414 module geometry, no camera, no GPU, not a substitute for the native full scene.
import * as T from '../abyss-recovery/triage/deps/node_modules/three/build/three.module.js';
import {buildCityArchitecture} from './architecture-reference.mjs';
import {applyLegacyMaterialSource} from './legacy-material-std08.mjs';
import {installArcadeMasonryLayers} from './arcade-masonry-layer.mjs';
import {installHangingCableSource} from './hanging-cable-source.mjs';
import {rng} from './surface-forge.mjs';
const {buildWaterContact:baseline}=await import(process.env.SOL_WATER_ORIGINAL||'../sol418-water-review/sol-water-contact.mjs');
import {buildWaterContact as hardened} from './sol-water-contact.mjs';
import crypto from 'node:crypto';
const scene=new T.Scene(),root=new T.Group(),m=()=>new T.MeshStandardMaterial({vertexColors:true});scene.add(root);
const art={stone:m(),plaster:m(),metal:m()},materials={stone:m(),plaster:m(),pipe:m(),grille:m(),barkwood:m()},ctx={addProp(){},motionObjects:[],colliders:[],V:(x,y,z)=>new T.Vector3(x,y,z),rng,box(){throw Error('unexpected box')}};
buildCityArchitecture(T,root,scene,art,materials,ctx);root.updateMatrixWorld(true);
const legacy=applyLegacyMaterialSource(T,root,{seed:51081,size:32,inheritWorldWeather:false,wet:true});installArcadeMasonryLayers(T,root);installHangingCableSource(T,root,materials,{...ctx,legacy});
function digest(){let t=crypto.createHash('sha256'),meshes=0,triangles=0;root.updateMatrixWorld(true);root.traverse(o=>{if(!o.isMesh)return;meshes++;const g=o.geometry;triangles+=(g.index?.count??g.attributes.position.count)/3;t.update(o.name);t.update(JSON.stringify(o.matrixWorld.elements));for(let [k,a]of Object.entries(g.attributes)){t.update(k);t.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))}if(g.index)t.update(Buffer.from(g.index.array.buffer,g.index.array.byteOffset,g.index.array.byteLength))});return {meshes,triangles,sha256:t.digest('hex')};}
const before=digest(),start=performance.now(),old=baseline(T,root,.225),middle=performance.now(),candidate=hardened(T,root,.225),end=performance.now(),after=digest();
const p=old.texture.image.data,q=candidate.texture.image.data,W=candidate.receipt.width,H=candidate.receipt.height;
const changed=[];for(let c=0;c<3;c++){let add=0,remove=0,delta=0,examples=[];for(let i=0;i<W*H;i++){const a=p[i*4+c],b=q[i*4+c];if(a!==b)delta++;if((a<128)===(b<128))continue;if(a<128)remove++;else add++;if(examples.length<16){const x=candidate.origin[0]+((i%W)+.5)/12,z=candidate.origin[1]+(Math.floor(i/W)+.5)/12;examples.push({x,z,old:a,new:b});}}changed.push({section:c,newDry:add,newOpen:remove,byteChanges:delta,examples});}
const summarize=field=>({candidateMeshes:field.receipt.candidateMeshes,atlasBytes:field.receipt.bytes,slices:field.receipt.slices.map(({owners,...other})=>({...other,owners:owners.length,ownersHash:crypto.createHash('sha256').update(JSON.stringify(owners)).digest('hex')}))});
const result={scope:'Actual arch/city/cable R16 source geometry, no full scene furniture/transmission/lighting/vegetation/native. Occupancy compares sign bytes; changed regions require integration native validation.',before,after,exactSource:JSON.stringify(before)===JSON.stringify(after),old:summarize(old),next:summarize(candidate),changed,cpuMs:{old:middle-start,new:end-middle},pointSamples:[[-3.68,1.1],[-4.1,3.5],[6.1,-6.6],[-.10,1],[.2,-22],[2.8,3.2]].map(([x,z])=>({x,z,old:old.sample(x,z),new:candidate.sample(x,z)}))};
console.log(JSON.stringify(result,null,2));if(!result.exactSource)process.exitCode=1;
