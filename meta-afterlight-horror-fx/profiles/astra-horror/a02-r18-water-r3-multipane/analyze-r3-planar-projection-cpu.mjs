// Actual original source geometry projected through exact Three r160 reflected camera and oblique near clip.
// CPU diagnostic only; no framebuffer synthesis or production edit.
import * as T from '../abyss-recovery/triage/deps/node_modules/three/build/three.module.js';
import {createDetailedKiosk} from './kiosk-module.mjs';
import {createDetailedClock} from './clock-module.mjs';
import {installForgedClock} from './clock-forged-relief.mjs';
import {buildCityArchitecture} from './architecture-reference.mjs';
import {installCityFacadeRelief} from './city-facade-relief-r17.mjs';
import {applyLegacyMaterialSource} from './legacy-material-std08.mjs';
import {installArcadeMasonryLayers} from './arcade-masonry-layer.mjs';
import {installHangingCableSource} from './hanging-cable-source.mjs';
import {installRoofFabric} from './roof-fabric.mjs';
import {rng} from './surface-forge.mjs';
import fs from 'node:fs';import assert from 'node:assert/strict';
const V=(...a)=>new T.Vector3(...a),scene=new T.Scene(),root=new T.Group();scene.add(root);
globalThis.THREE=T;globalThis.location={search:''};globalThis.document={createElement(){const canvas={width:1,height:1};canvas.getContext=()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}});return canvas;}};
new Function(fs.readFileSync('art-kit.source.js','utf8'))();
const ms=()=>new T.MeshStandardMaterial({vertexColors:true}),art={stone:ms(),plaster:ms(),metal:ms()},materials={stone:ms(),plaster:ms(),pipe:ms(),grille:ms(),barkwood:ms()};
const ctx={addProp(o){return o},motionObjects:[],colliders:[],V,rng,box(){throw Error('unexpected box')}};
buildCityArchitecture(T,root,scene,art,materials,ctx);installCityFacadeRelief(T,root,art,materials,{enabled:true});const legacy=applyLegacyMaterialSource(T,root,{seed:51081,size:24,inheritWorldWeather:false,wet:true});installArcadeMasonryLayers(T,root);installHangingCableSource(T,root,materials,{...ctx,legacy});installRoofFabric(T,root,{legacy,addProp:ctx.addProp,enabled:true});
const kiosk=createDetailedKiosk(T,globalThis.METAWorldKit,root,{x:-3.68,z:1.10,scale:1.18,seed:844,textureSize:24});
const native=JSON.parse(fs.readFileSync('../a02-r18-sol-clock-roof-water-r2-cpu/proof-r2-matched-sources/native-proof.json'));
const clock=createDetailedClock(T,globalThis.METAWorldKit,root,{seed:281,x:-2.73,y:0,z:4.87,scale:1.055,tilt:[-1.02,.84,-.39],damage:.53,textureSize:64});
const ft=installForgedClock(T,clock.root);const clockPose=native.state.clockTerrain.rootPose;clock.root.position.set(...clockPose.position);clock.root.rotation.set(...clockPose.rotation);clock.root.scale.set(...clockPose.scale);
root.updateMatrixWorld(true);scene.updateMatrixWorld(true);
const ct=JSON.parse(fs.readFileSync('frozen-art-contract-r16.json')).camera.landscape;
const camera=new T.PerspectiveCamera(ct.fov,ct.viewport[0]/ct.viewport[1],.06,160);camera.position.set(...ct.position);const [yaw,pitch]=ct.angles;camera.lookAt(camera.position.clone().add(V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))));camera.updateMatrixWorld(true);
// Same source algorithm as Three Reflector.js (actual public virtual camera).
const planePoint=V(0,.225,-28),normal=V(0,1,0),virtual=new T.PerspectiveCamera(),view=planePoint.clone().sub(camera.position).reflect(normal).negate().add(planePoint);
const rot=new T.Matrix4().extractRotation(camera.matrixWorld),lookAt=V(0,0,-1).applyMatrix4(rot).add(camera.position),target=planePoint.clone().sub(lookAt).reflect(normal).negate().add(planePoint);
virtual.position.copy(view);virtual.up.set(0,1,0).applyMatrix4(rot).reflect(normal);virtual.lookAt(target);virtual.far=camera.far;virtual.updateMatrixWorld(true);
const standard=camera.projectionMatrix.clone();virtual.projectionMatrix.copy(standard);
const reflectedPlane=new T.Plane().setFromNormalAndCoplanarPoint(normal,planePoint).applyMatrix4(virtual.matrixWorldInverse),clip=new T.Vector4(reflectedPlane.normal.x,reflectedPlane.normal.y,reflectedPlane.normal.z,reflectedPlane.constant);
const P=virtual.projectionMatrix,el=P.elements,q=new T.Vector4((Math.sign(clip.x)+el[8])/el[0],(Math.sign(clip.y)+el[9])/el[5],-1,(1+el[10])/el[14]);clip.multiplyScalar(2/clip.dot(q));el[2]=clip.x;el[6]=clip.y;el[10]=clip.z+1-.004;el[14]=clip.w;
const inverse=P.clone().invert();
const project=(pt)=>{const z=pt.clone().applyMatrix4(virtual.matrixWorldInverse),c=new T.Vector4(z.x,z.y,z.z,1).applyMatrix4(P),ndc=c.clone().divideScalar(c.w);return{uv:[ndc.x*.5+.5,ndc.y*.5+.5],rawDepth:ndc.z*.5+.5,axial:-z.z,clip:ndc.z>=-1&&ndc.z<=1&&c.w>0,visibleFrustum:Math.abs(ndc.x)<=1&&Math.abs(ndc.y)<=1&&ndc.z>=-1&&ndc.z<=1&&c.w>0};};
const recover=(uv,d)=>{const p=new T.Vector4(uv[0]*2-1,uv[1]*2-1,d*2-1,1).applyMatrix4(inverse);return-p.z/p.w};
const oldDepth=d=>camera.near*camera.far/(camera.far-(camera.far-camera.near)*d);
const err=[],samples=[];
const paneMeshes=[];kiosk.root.traverse(o=>{if(o.isMesh&&/^aged glass (clear|cloudy)$/.test(o.material?.name||''))paneMeshes.push(o)});
const blockers=[];root.traverseVisible(o=>{if(o.isMesh&&!o.userData.flexible&&!o.material?.transparent&&!o.material?.isMeshBasicMaterial&&!o.material?.isShaderMaterial&&!Array.isArray(o.material)){
 o.geometry.computeBoundingBox();const box=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
 // Actual nearby and distant projected candidates; no deletion of source geometry.
 if(box.max.y>=.20)blockers.push({o,box});
}});
const ray=new T.Raycaster(),tmp=V(),hits=[];
function hitAt(dir,maxDist=160){
 ray.set(virtual.position,dir);ray.near=.001;ray.far=maxDist;let best=null;
 for(const {o,box}of blockers){
  const b=ray.ray.intersectBox(box,tmp);if(!b&&!box.containsPoint(ray.ray.origin))continue;if(b&&b.distanceTo(ray.ray.origin)>Math.min(ray.far,best?.distance??Infinity))continue;
  hits.length=0;o.raycast(ray,hits);for(const h of hits){if(h.distance>=maxDist||(best&&h.distance>=best.distance))continue;const p=project(h.point);if(!p.clip)continue;best={...h,projection:p};}
 }
 return best;
}
const objectLabel=o=>{let q=o;while(q?.parent&&q.parent!==root)q=q.parent;return{mesh:o.name,owner:q?.name??''}};
const triangles=[];let blocked=0,clear=0,clipped=0;
for(let id=0;id<paneMeshes.length;id++){
 const m=paneMeshes[id],g=m.geometry,ix=g.index,ps=g.attributes.position,N=(ix?.count??ps.count)/3;
 // Retain actual outward emitting surface, not duplicate backplane or edges.
 const radial=m.getWorldPosition(V()).sub(kiosk.root.getWorldPosition(V()));radial.y=0;radial.normalize();
 for(let k=0;k<N;k++){
  const pts=[0,1,2].map(j=>V().fromBufferAttribute(ps,ix?ix.getX(3*k+j):3*k+j).applyMatrix4(m.matrixWorld));
  const n=pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0]));const area=n.length()*.5;if(area<1e-8)continue;n.normalize();if(n.dot(radial)<.8)continue;
  const c=pts[0].clone().add(pts[1]).add(pts[2]).multiplyScalar(1/3),pv=project(c),verts=pts.map(project);
  if(!pv.clip){clipped++;continue;}
  const d=c.clone().sub(virtual.position),dist=d.length();const obstruction=hitAt(d.normalize(),dist-.002),isClear=!obstruction;
  if(isClear)clear++;else blocked++;
  const old=oldDepth(pv.rawDepth),exact=recover(pv.uv,pv.rawDepth);err.push({oldRelative:Math.abs(old-pv.axial)/pv.axial,exactRelative:Math.abs(exact-pv.axial)/pv.axial});
  const background=hitAt(c.clone().sub(virtual.position).normalize());
  triangles.push({pane:id,mesh:m.name,bay:m.parent.name,triangle:k,area,center:c.toArray(),centroidUV:pv.uv,projectedUV:verts.map(p=>p.uv),clipVertices:verts.map(p=>p.clip),centroidClear:isClear,obstruction:obstruction?objectLabel(obstruction.object):null,
    actualPaneAxial:pv.axial,oldPaneDepth:old,metricPaneDepth:exact,rawDepth:pv.rawDepth,firstOpaque:background?{...objectLabel(background.object),axial:background.projection.axial,raw:background.projection.rawDepth,old:oldDepth(background.projection.rawDepth),metric:recover(background.projection.uv,background.projection.rawDepth)}:null});
 }
}
// Probe positions across actual projected pane triangle centers with a compact set
// of offsets derived from inherited physical footprint, across 1 to 3 mirror texels.
// This is a CPU sampled hypothesis, not actual native readback.
function rayFor(uv){let p=new T.Vector4(uv[0]*2-1,uv[1]*2-1,.5,1).applyMatrix4(inverse);let v=V(p.x/p.w,p.y/p.w,p.z/p.w);return v.applyMatrix4(virtual.matrixWorld).sub(virtual.position).normalize();}
const smooth=(a,b,x)=>{let t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const gate=(a,b)=>1-.91*smooth(.025,.19,Math.abs(a-b)/Math.max(.1,a));
const probes=[];const select=triangles.filter(t=>t.centroidClear&&t.firstOpaque&&t.centroidUV.every(x=>x>=0&&x<=1));
for(const c of select.filter((_,i)=>i%3===0)){
 const uv=c.centroidUV,mid=hitAt(rayFor(uv)),d0=mid?.projection;
 if(!d0)continue;const z0=oldDepth(d0.rawDepth),m0=recover(d0.uv,d0.rawDepth);
 for(const k of [1,2,3])for(const [dx,dy]of [[.32,1.1],[-.41,-1],[-.14,1.8],[.15,-1.65]]){
  const u=[uv[0]+dx*k/576,uv[1]+dy*k/576];if(u.some(x=>x<0||x>1))continue;const h=hitAt(rayFor(u)),d1=h?.projection;if(!d1)continue;
  const z1=oldDepth(d1.rawDepth),m1=recover(d1.uv,d1.rawDepth);
  probes.push({pane:c.pane,offsetTexelScale:k,uv:u,center:objectLabel(mid.object),tap:objectLabel(h.object),sameMesh:mid.object===h.object,actualMetricRelative:Math.abs(m1-m0)/Math.max(.1,m0),oldProxyRelative:Math.abs(z1-z0)/Math.max(.1,z0),oldGate:gate(z0,z1),metricGate:gate(m0,m1)});
 }
}
const max=(a,k)=>Math.max(...a.map(x=>x[k])),median=(a,k)=>{const s=a.map(x=>x[k]).sort((a,b)=>a-b);return s[Math.floor(s.length/2)]};
assert(max(err,'exactRelative')<1e-10);
const out={scope:'CPU exact source kiosk/clock forged at reported native root pose/arcades/city/roof; no full tram/ground/vegetation/late material or actual GPU depth buffer. Geometric upper-bound and sampled opaque triangle rays only.',actualPaneMeshes:paneMeshes.length,clockPose,clockForgedBase:ft.baseMeshes,opaqueBlockers:blockers.length,virtualCamera:{position:virtual.position.toArray(),projection:el,inverse:inverse.elements,standardProjection:standard.elements,waterPlane:[0,.225,0]},triangles,summary:{outwardTriangularFaces:triangles.length,centroidClear:clear,centroidBlocked:blocked,clipped,oldDepthMedianRelativeError:median(err,'oldRelative'),oldDepthMaxRelativeError:max(err,'oldRelative'),metricDepthMaxRelativeError:max(err,'exactRelative')},probes};
console.log(JSON.stringify(out));
