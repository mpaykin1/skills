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


const candidates=Array.from(originalSet).concat(qc.parts); const boxes=candidates.map(o=>new T.Box3().setFromObject(o,true));const V=(...a)=>new T.Vector3(...a);
function cast(eye,at,aspect=844/490){const cam=new T.PerspectiveCamera(57,aspect,.06,160);cam.position.copy(V(...eye));cam.lookAt(V(...at));cam.updateMatrixWorld(true);
const local=candidates.filter((o,i)=>boxes[i].distanceToPoint(cam.position)<1.6);let entries={},pixels=52*30,ray=new T.Raycaster();ray.near=.06;ray.far=2.1;for(let y=0;y<30;y++)for(let x=0;x<52;x++){ray.setFromCamera(new T.Vector2((x+.5)/52*2-1,1-(y+.5)/30*2),cam);const hit=ray.intersectObjects(local,false)[0];let key=hit?hit.object.name:'unobstructed local sightline';entries[key]=(entries[key]||0)+1;}return {eye,at,local:local.length,pix:pixels,areas:entries};}
const rows=[],splice=[7.151,9.014,-2.95],fast=[6.89,6.22,-.225];
for(let side of [-1,1])for(let dx of [-.20,.08,-.43])for(let dy of [-.1,.10]){let E=[fast[0]+dx,fast[1]+dy,fast[2]+side*.70];rows.push({family:'fastener',...cast(E,fast)});}
for(let dx of [-.62,-.86])for(let dy of [-.19,.07,.21])for(let dz of [-.28,.06,.26]){let E=[splice[0]+dx,splice[1]+dy,splice[2]+dz];rows.push({family:'splice',...cast(E,splice)});}
const roleCount=(r,k)=>r.areas[k]||0;for(let r of rows){if(r.family==='fastener')r.score=Math.min(roleCount(r,'Bolted keeper hex nut')/38,1)+Math.min(roleCount(r,'Forged scalloped knee clevis')/300,1)+Math.min(roleCount(r,'Cast swept haunch with two flange lips')/180,1)+.3*Math.min(roleCount(r,'Full bearing pin')/20,1)+.3*Math.min(roleCount(r,'unobstructed local sightline')/400,1);else r.score=Math.min(roleCount(r,'Diamond junction splice plate')/55,1)+Math.min(roleCount(r,'Short repair weld bead')/6,1)+Math.min(roleCount(r,'Upset eaves rivet')/9,1)+.4*Math.min(roleCount(r,'unobstructed local sightline')/370,1)+.2*Math.min(roleCount(r,'Rolled longitudinal border girder')/150,1);}
fs.writeFileSync('rf-macro-visibility.json',JSON.stringify({type:'Diagnostic camera selection, never changes game lighting/camera/accepted frame; support real camera poses by source triangle sightline. Counts are coarse near-zone solid samples, not a color proof.',rows},null,2));for(let family of ['fastener','splice'])console.log(family,rows.filter(r=>r.family===family).sort((a,b)=>b.score-a.score).slice(0,2));
