import {mergeGeometries} from '../abyss-recovery/triage/deps/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
import * as T from '../abyss-recovery/triage/deps/node_modules/three/build/three.module.js';
import {buildCityArchitecture} from './architecture-reference.mjs';
import {applyLegacyMaterialSource} from './legacy-material-std08.mjs';
import {rng} from './surface-forge.mjs';
import {installArcadeMasonryLayers} from './arcade-masonry-layer.mjs';
import {installHangingCableSource} from './hanging-cable-source.mjs';
import fs from 'node:fs';import crypto from 'node:crypto';
const scene=new T.Scene(),root=new T.Group();scene.add(root);const m=()=>new T.MeshStandardMaterial({vertexColors:true}),art={stone:m(),plaster:m(),metal:m()},materials={stone:m(),plaster:m(),pipe:m(),grille:m(),barkwood:m()};const rngCalls=[];const traced=s=>{let f=rng(s),q={seed:s,count:0};rngCalls.push(q);return()=>{q.count++;return f()}};const ctx={addProp(){},colliders:[],motionObjects:[],rng:traced,box(){throw Error('unexpected box')},V:(x,y,z)=>new T.Vector3(x,y,z)};
const stats=buildCityArchitecture(T,root,scene,art,materials,ctx);root.updateMatrixWorld(true);const legacy=applyLegacyMaterialSource(T,root,{seed:51081,size:32,inheritWorldWeather:false,wet:true});const masonry=installArcadeMasonryLayers(T,root);
const hash=(filter=()=>true)=>{let h=crypto.createHash('sha256'),n=0,v=0,t=0,bytes=0;root.updateMatrixWorld(true);root.traverse(o=>{if(!o.isMesh||!filter(o))return;n++;let g=o.geometry;v+=g.attributes.position.count;t+=(g.index?.count??g.attributes.position.count)/3;h.update(o.name);h.update(JSON.stringify(o.matrixWorld.elements));for(let [k,a]of Object.entries(g.attributes)){h.update(k);h.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));bytes+=a.array.byteLength}if(g.index){h.update(Buffer.from(g.index.array.buffer,g.index.array.byteOffset,g.index.array.byteLength));bytes+=g.index.array.byteLength;}});return {count:n,vertices:v,triangles:t,bytes,hash:h.digest('hex')}};
const original=o=>{for(let q=o;q&&q!==root;q=q.parent)if(q.name.startsWith('Overhead cable'))return false;return true};

const {installRoofFabric}=await import(process.env.REJECTED_RF==='1'?'./rejected-roof-v1/roof-fabric.mjs':'./roof-fabric.mjs');
const cables=installHangingCableSource(T,root,materials,{...ctx,legacy});
const originalSet=new Set();root.traverse(o=>{if(o.isMesh)originalSet.add(o)});
const before=hash(),beforeRng=JSON.stringify(rngCalls),qc=installRoofFabric(T,root,{...ctx,legacy,enabled:true}),after=hash(o=>originalSet.has(o));

const cam=new T.PerspectiveCamera(57,844/490,.06,160);cam.position.set(.2,1.48,8.45);cam.lookAt(cam.position.clone().add(new T.Vector3(Math.sin(-.055)*Math.cos(.034),Math.sin(.034),-Math.cos(-.055)*Math.cos(.034))));cam.updateMatrixWorld(true);
const items=qc.parts, dict=items.map(o=>[o.parent.name,o.name]);const ray=new T.Raycaster();const boxes=items.map(o=>new T.Box3().setFromObject(o,true));const counts={};const out=[];
for(let y=0;y<150;y++)for(let x=220;x<763;x++){ray.setFromCamera(new T.Vector2((x+.5)/844*2-1,1-(y+.5)/490*2),cam);let hit=-1,first=1e9;for(let i=0;i<items.length;i++){if(!ray.ray.intersectsBox(boxes[i]))continue;let h=ray.intersectObject(items[i],false)[0];if(h&&h.distance<first){hit=i;first=h.distance;}}
out.push(hit);}
fs.writeFileSync(process.env.REJECTED_RF==='1'?'rejected-roof-v1/traced-coverage.json':'rf-traced-coverage.json',JSON.stringify({width:543,height:150,x:220,y:0,dict,rows:out}));
