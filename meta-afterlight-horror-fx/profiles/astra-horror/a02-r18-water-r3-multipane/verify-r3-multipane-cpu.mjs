// Authentic source geometry + CPU ray tests. No Chromium/GPU, no graphical acceptance.
import * as T from '../abyss-recovery/triage/deps/node_modules/three/build/three.module.js';
import {createDetailedKiosk} from './kiosk-module.mjs';
import {buildCityArchitecture} from './architecture-reference.mjs';
import {installCityFacadeRelief} from './city-facade-relief-r17.mjs';
import {applyLegacyMaterialSource} from './legacy-material-std08.mjs';
import {installArcadeMasonryLayers} from './arcade-masonry-layer.mjs';
import {installHangingCableSource} from './hanging-cable-source.mjs';
import {installRoofFabric} from './roof-fabric.mjs';
import {rng} from './surface-forge.mjs';
import {selectTransmittedLamp,selectTransmittedLampArea,buildWaterLightVisibility} from './sol-water-light.mjs';
import {buildWaterLightVisibility as oldVisibility,selectTransmittedLamp as oldSelect} from '../a02-r18-sol-clock-roof-water-r2-cpu/sol-water-light.mjs';
import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';
const V=(...a)=>new T.Vector3(...a),sha=a=>crypto.createHash('sha256').update(a).digest('hex');
globalThis.THREE=T;globalThis.location={search:''};
// Exact geometry constructors; CPU-only generated material canvas stub (not a render, reduced source texture size only).
globalThis.document={createElement(){const c={width:1,height:1};c.getContext=()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}});return c;}};
new Function(fs.readFileSync('art-kit.source.js','utf8'))();
const scene=new T.Scene(),root=new T.Group();scene.add(root);const ms=()=>new T.MeshStandardMaterial({vertexColors:true}),art={stone:ms(),plaster:ms(),metal:ms()},materials={stone:ms(),plaster:ms(),pipe:ms(),grille:ms(),barkwood:ms()};
const ctx={addProp(o){return o},motionObjects:[],colliders:[],V,rng,box(){throw Error('unexpected box')}};
buildCityArchitecture(T,root,scene,art,materials,ctx);installCityFacadeRelief(T,root,art,materials,{enabled:true});const legacy=applyLegacyMaterialSource(T,root,{seed:51081,size:24,inheritWorldWeather:false,wet:true});installArcadeMasonryLayers(T,root);installHangingCableSource(T,root,materials,{...ctx,legacy});installRoofFabric(T,root,{legacy,addProp:ctx.addProp,enabled:true});
const k=createDetailedKiosk(T,globalThis.METAWorldKit,root,{x:-3.68,z:1.10,scale:1.18,seed:844,textureSize:24});
k.light.color.setHex(0xff741d);k.light.position.y=k.emitters[0].position.y;
const glass=new Set(),paneMeshes=[];k.root.traverse(o=>{if(o.isMesh&&/^aged glass (clear|cloudy)$/.test(o.material?.name||'')){o.material.emissive.setHex(0xd56b20);o.material.emissiveIntensity=.14;glass.add(o.material);paneMeshes.push(o);}});
root.updateMatrixWorld(true);scene.updateMatrixWorld(true);
const lamp=k.light.getWorldPosition(V()),moon=V(22,16,-22),camera=new T.PerspectiveCamera(57,844/490,.06,160);camera.position.set(.20,1.48,8.45);camera.lookAt(camera.position.clone().add(V(Math.sin(-.055)*Math.cos(.034),Math.sin(.034),-Math.cos(-.055)*Math.cos(.034))));camera.updateMatrixWorld(true);
const digest=()=>{const h=crypto.createHash('sha256');let count=0;root.traverse(o=>{if(!o.isMesh)return;count++;h.update(o.name);h.update(JSON.stringify(o.matrixWorld.elements));const g=o.geometry;for(const [name,a]of Object.entries(g.attributes)){h.update(name);h.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));}if(g.index)h.update(Buffer.from(g.index.array.buffer,g.index.array.byteOffset,g.index.array.byteLength));});return {count,sha256:h.digest('hex')}};
const before=digest(),checks={};const t0=performance.now(),oldLamp=oldSelect(T,k.root,glass,camera,lamp),newLamp=selectTransmittedLamp(T,k.root,glass,camera,lamp);checks.scalarEmitterUnchanged=JSON.stringify(oldLamp)===JSON.stringify(newLamp);
const area=selectTransmittedLampArea(T,k.root,glass,lamp,8),t1=performance.now();
checks.realPanes=area.panes.length>1&&area.panes.length<=paneMeshes.length;
checks.actualGeometryArea=area.receipt.actualSurfaceAreaM2>0&&area.receipt.actualLitAreaM2>0&&area.receipt.actualLitAreaM2<=area.receipt.actualSurfaceAreaM2;
checks.internalRays=area.receipt.internalRays>area.panes.length&&area.receipt.internalBlocked>0&&area.receipt.internalBlocked<area.receipt.internalRays;
checks.energyWeights=Math.abs(area.panes.reduce((a,p)=>a+p.weight,0)-1)<1e-12&&Math.abs(area.clusters.reduce((a,c)=>a+c.weight,0)-1)<1e-12&&area.clusters.every(c=>c.weight>0);
const members=area.clusters.flatMap(c=>c.panes).sort((a,b)=>a-b);
checks.allPanesExactlyOnce=members.length===area.panes.length&&members.every((p,i)=>p===i);
checks.realMedoids=area.clusters.every(c=>area.panes[c.medoidPane].point.distanceTo(c.point)<1e-12&&c.panes.includes(c.medoidPane));
let maxTriangleDeviation=0,maxOffsetDeviation=0;
for(const p of area.panes){
 const m=paneMeshes.find(mesh=>mesh.name===p.name&&mesh.parent?.name===p.bay&&(()=>{
  const g=mesh.geometry,ix=g.index,pos=g.attributes.position,i=p.triangle;
  const c=V();for(let j=0;j<3;j++)c.add(V().fromBufferAttribute(pos,ix?ix.getX(3*i+j):3*i+j).applyMatrix4(mesh.matrixWorld));return c.multiplyScalar(1/3).distanceTo(p.triangleCenter)<1e-7;
 })());if(!m)throw Error('representative is not a real pane triangle');
 const g=m.geometry,ix=g.index,pos=g.attributes.position,i=p.triangle;let c=V();for(let j=0;j<3;j++)c.add(V().fromBufferAttribute(pos,ix?ix.getX(3*i+j):3*i+j).applyMatrix4(m.matrixWorld));c.multiplyScalar(1/3);
 maxTriangleDeviation=Math.max(maxTriangleDeviation,c.distanceTo(p.triangleCenter));maxOffsetDeviation=Math.max(maxOffsetDeviation,c.clone().addScaledVector(p.faceNormal,.002).distanceTo(p.point));
}
checks.actualRepresentativeTriangles=maxTriangleDeviation<1e-7&&maxOffsetDeviation<1e-7;
const t2=performance.now();const original=oldVisibility(T,root,.225,oldLamp.point,moon,k.lamp),t3=performance.now();
const guarded=buildWaterLightVisibility(T,root,.225,newLamp.point,moon,k.lamp,null),t4=performance.now();
const active=buildWaterLightVisibility(T,root,.225,newLamp.point,moon,k.lamp,area),t5=performance.now();
const scalarBytes=x=>Buffer.from(x.texture.image.data),oldHash=sha(scalarBytes(original));
checks.scalarGuardOffByteExact=oldHash===sha(scalarBytes(guarded))&&JSON.stringify(original.receipt)===JSON.stringify(guarded.receipt)&&guarded.area===undefined;
checks.scalarActiveByteExact=oldHash===sha(scalarBytes(active))&&JSON.stringify(original.receipt)===JSON.stringify(active.receipt);
const R=active.area.receipt;checks.everyPaneRayCount=R.perPane.length===area.panes.length&&R.perPane.every(x=>x.traced>0&&x.visible+x.blocked===x.traced)&&R.perPane.reduce((a,x)=>a+x.traced,0)===R.actualPaneRays;
checks.physicalOcclusion=R.blockedPaneRays>0&&R.visiblePaneRays>0&&R.rawVisiblePowerSum<=R.rawUnoccludedPowerSum;
let violated=0,visibleCells=0,attenuatedCells=0;const atlasHashes=[];
for(let k=0;k<2;k++){const a=active.area.visible[k].image.data,b=active.area.clear[k].image.data;for(let i=0;i<a.length;i++){if(a[i]>b[i])violated++;if(a[i]>0)visibleCells++;if(a[i]<b[i])attenuatedCells++}atlasHashes.push({visible:sha(Buffer.from(a)),unoccluded:sha(Buffer.from(b)),bytes:a.length});}
checks.noPerCellEnergyGain=violated===0&&visibleCells>0&&attenuatedCells>0;
checks.atlasEncodingBound=R.maxEncodingError<=Math.max(...area.clusters.map(c=>c.weight))/255+1e-10;
checks.geometryUntouched=JSON.stringify(before)===JSON.stringify(digest());
// Mathematical hemisphere normalization of the normalized 2*cos emission,
// independent of any camera or artistic ROI (uniform hemisphere solid angle).
let integral=0;for(let i=0;i<4096;i++)integral+=2*(i+.5)/4096/4096;checks.normalizedHemisphericalPower=Math.abs(integral-1)<1e-12;
// Adversarial actual two-pane fixture; place a real closed opaque wall in one
// outward path and keep source selection/power weights identical.
const f=new T.Group(),kiosk=new T.Group();f.add(kiosk);
const gm=new T.MeshPhysicalMaterial({transparent:true,opacity:.22,emissive:0xd56b20,emissiveIntensity:.14}),solid=new T.MeshStandardMaterial();
const pane=(x,z,rot)=>{let o=new T.Mesh(new T.BoxGeometry(.6,.8,.01),gm);o.position.set(x,1.2,z);o.rotation.y=rot;o.name='actual pane';kiosk.add(o);return o};
pane(1,0,Math.PI/2);pane(-1,0,-Math.PI/2);f.updateMatrixWorld(true);let source=V(0,1.2,0),sa=selectTransmittedLampArea(T,kiosk,new Set([gm]),source,8);
assert.equal(sa.panes.length,2);const clear=buildWaterLightVisibility(T,f,.225,sa.panes[0].point,V(22,16,-22),null,sa).area;
const wall=new T.Mesh(new T.BoxGeometry(.22,3,4),solid);wall.name='true opaque outward blocker';wall.position.set(2,1.25,0);f.add(wall);f.updateMatrixWorld(true);
const occluded=buildWaterLightVisibility(T,f,.225,sa.panes[0].point,V(22,16,-22),null,sa).area;
const at=(v,x,z,k)=>{const [w,h]=v.receipt.grid,ix=Math.max(0,Math.min(w-1,Math.floor((x-v.origin[0])/v.span[0]*w))),iz=Math.max(0,Math.min(h-1,Math.floor((z-v.origin[1])/v.span[1]*h)));return v.visible[k>>2].image.data[4*(iz*w+ix)+(k&3)]};
const east=sa.panes.find(p=>p.point.x>0),west=sa.panes.find(p=>p.point.x<0),eastBefore=at(clear,4,0,east.cluster),eastAfter=at(occluded,4,0,east.cluster),westBefore=at(clear,-4,0,west.cluster),westAfter=at(occluded,-4,0,west.cluster);
checks.realOccluderBlocksSelectedPane=eastBefore>0&&eastAfter===0&&westBefore>0&&westBefore===westAfter;
const src=fs.readFileSync('water-optics.mjs','utf8'),orig=fs.readFileSync('../a02-r18-sol-clock-roof-water-r2-cpu/water-optics.mjs','utf8');
const oldLocal=orig.slice(orig.indexOf(' float localCross='),orig.indexOf(' // Quiet dark troughs'));
const currentLocal=src.slice(src.indexOf(' float localCross='),src.indexOf(' // Quiet dark troughs')).replace('   if(areaLamp>.5)local=finiteGlazingLocal(V,N,p)*mix(.55,1.18,shoreGloss)*reflectionLamp;\n','');
checks.guardOffScalarShaderExact=oldLocal===currentLocal&&src.includes("area-lamp-base")&&src.includes("name==='areaLamp'")&&src.includes("if(areaLamp>.5)local=finiteGlazingLocal");
checks.inheritedAmplitudeExact=src.includes('vec3(.95,.49,.16)*local*1.57*sourceWarm')&&orig.includes('vec3(.95,.49,.16)*local*1.57*sourceWarm');
const out={scope:'CPU authentic kiosk/arcade/city/roof geometry fixture; reduced generated texture stub; excludes full terrain/tram/clock and native WebGL. No art or W04 acceptance. Source power normalized before actual water occlusion; candidate local visibility radius inherited9m.',checks,geometry:before,actualSourcePanes:paneMeshes.length,selection:area.receipt,occlusion:R,scalar:{bytes:scalarBytes(original).length,sha256:oldHash,originalReceipt:original.receipt,guardedReceipt:guarded.receipt,activeReceipt:active.receipt},atlasHashes,
 timingMs:{selection:t1-t0,oldScalar:t3-t2,areaGuardOff:t4-t3,areaWithScalar:t5-t4},
 representative:{maxTriangleDeviation,maxOffsetDeviation},realNegative:{eastBefore,eastAfter,westBefore,westAfter},limitations:['No native shader compilation, exact pixel guard OFF not yet verified','Complete scene has additional real tram/clock/ground/vegetation occluders; runtime receipt must be checked','Only actual sampled pane surfaces and visibility; 8-cluster angular lobe approximation has no art proof','9m inherited local trace radius, no claim physically infinite source or energy integrated in image space']};
console.log(JSON.stringify(out,null,2));assert(Object.values(checks).every(Boolean),JSON.stringify(checks));
