// CPU-only geometric hypothesis check: exact source arch/piers + original masonry relief.
// Independent sub-pixel rays at the 8 native negative pixels. Not a change to frozen mask.
import * as T from '../abyss-recovery/triage/deps/node_modules/three/build/three.module.js';
import {buildCityArchitecture} from './architecture-reference.mjs';
import {installCityFacadeRelief} from './city-facade-relief-r17.mjs';
import {applyLegacyMaterialSource} from './legacy-material-std08.mjs';
import {installArcadeMasonryLayers} from './arcade-masonry-layer.mjs';
import {rng} from './surface-forge.mjs';
import fs from 'node:fs';
const f=JSON.parse(fs.readFileSync('frozen-art-contract-r16.json')),native=f.camera.landscape,scene=new T.Scene(),root=new T.Group(),m=()=>new T.MeshStandardMaterial({vertexColors:true}),V=(...a)=>new T.Vector3(...a);scene.add(root);
const art={stone:m(),plaster:m(),metal:m()},materials={stone:m(),plaster:m(),pipe:m(),grille:m(),barkwood:m()},ctx={addProp(o){return o},motionObjects:[],colliders:[],V,rng,box(){throw Error('unexpected box')}};
globalThis.location={search:''};
buildCityArchitecture(T,root,scene,art,materials,ctx);installCityFacadeRelief(T,root,art,materials,{enabled:true});
applyLegacyMaterialSource(T,root,{seed:51081,size:24,inheritWorldWeather:false,wet:true});installArcadeMasonryLayers(T,root);root.updateMatrixWorld(true);
const piers=root.children.filter(x=>/^arcade pier |^open stone arcade bay /.test(x.name)),meshes=[];
for(const r of piers)r.traverseVisible(o=>{if(o.isMesh&&!o.material.transparent){o.geometry.computeBoundingBox();meshes.push(o)}});
const camera=new T.PerspectiveCamera(native.fov,native.viewport[0]/native.viewport[1],.06,160);
camera.position.set(...native.position);const [yaw,pitch]=native.angles;camera.lookAt(camera.position.clone().add(V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))));camera.updateMatrixWorld(true);
const caster=new T.Raycaster(),level=.225,envelope=.01651,W=native.viewport[0],H=native.viewport[1];
const samples=[];
for(let x=324;x<=331;x++){
 const y=294,counts={waterCertain:0,stoneCertain:0,ambiguous:0,waterNominal:0},owners={},gaps=[];let center;
 for(let j=0;j<8;j++)for(let i=0;i<8;i++){
  const offset=[(i+.5)/8,(j+.5)/8];caster.setFromCamera(new T.Vector2((x+offset[0])/W*2-1,1-(y+offset[1])/H*2),camera);
  const ray=caster.ray,dist=(y)=>(y-ray.origin.y)/ray.direction.y,ts=dist(level),lo=Math.min(dist(level-envelope),dist(level+envelope)),hi=Math.max(dist(level-envelope),dist(level+envelope));
  // Actual visible closed architectural triangles. No fake bounding-box substitute.
  const hs=caster.intersectObjects(meshes,false),h=hs[0],td=h?.distance??Infinity,p=ray.at(ts,V()),category=td>hi?'waterCertain':td<lo?'stoneCertain':'ambiguous';
  counts[category]++;if(td>ts)counts.waterNominal++;let owner=h?.object;while(owner&&owner.parent!==root)owner=owner.parent;
  if(owner)owners[owner.name]=(owners[owner.name]||0)+1;if(Number.isFinite(td))gaps.push(td-ts);
  if(i===3&&j===3)center={point:p.toArray(),stone:h?{owner:owner?.name,object:h.object.name,point:h.point.toArray(),distance:td}:null,waterDistance:ts,low:lo,high:hi};
 }
 samples.push({pixel:[x,y],counts,owners,finiteGapMin:gaps.length?Math.min(...gaps):null,finiteGapMax:gaps.length?Math.max(...gaps):null,center});
}
console.log(JSON.stringify({scope:'Exact architectural source geometry and original masonry layers only. No complete ground/props/transparency or native MSAA resolve proof; no gate change. Classification uses actual ray/triangle intersections, 8x8 regular subpixel samples and conservative full water displacement interval.',camera:native,meshes:meshes.length,level,envelope,samples},null,2));
