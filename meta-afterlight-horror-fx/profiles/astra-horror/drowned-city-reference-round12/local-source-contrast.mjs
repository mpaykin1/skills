// Original warm local optical contrast, actual source geometry rays and independent bounded controls.
// R10 source architecture / fog / water are not modified by this module.
export function installLocalSourceContrast(T,root,scene,camera,{kiosk,kioskBuild,kioskTransmittedGlow,baseWarm=.14,warmOpticalGain=.075}){
 root.updateMatrixWorld(true);scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),ray=new T.Raycaster(),R=new T.Ray(),cam=camera.position.clone(),lamp=kioskBuild.light.getWorldPosition(V()),emitterSet=new Set(kioskBuild.emitters),warmReceivers=[],warmBlocked=[];
 const bbox=root.children.map(o=>({o,b:new T.Box3().setFromObject(o)})).filter(q=>!q.b.isEmpty());
 const visible=o=>{for(let a=o;a;a=a.parent)if(a.visible===false)return false;return true};
 const opaque=o=>o.isMesh&&visible(o)&&!o.userData.flexible&&!o.material?.transparent&&!emitterSet.has(o);
 const intersect=(origin,direction,dist,filter=opaque)=>{ray.set(origin,direction);ray.near=.002;ray.far=dist;R.set(origin,direction);const objs=bbox.filter(q=>R.intersectsBox(q.b)).map(q=>q.o);return ray.intersectObjects(objs,true).find(q=>filter(q.object))||null;};
 const named=(q)=>q?{name:q.object.name,owner:q.object.parent?.name||'',distance:q.distance,point:q.point.toArray(),triangleVertices:q.faceIndex!==undefined&&!q.object.isInstancedMesh?meshTri(q.object,q.faceIndex*3).map(x=>x.toArray()):null}:null;
 // Existing actual flame to existing glazing. Only reachable, hero-visible panes get extra local
 // transmitted-scatter strength; no screen tint, no new textures or geometry.
 const meshTri=(o,i)=>{let g=o.geometry,p=g.attributes.position,ix=g.index;return [0,1,2].map(j=>V().fromBufferAttribute(p,ix?ix.getX(i+j):i+j).applyMatrix4(o.matrixWorld));};
 const triInfo=(o,i)=>{const p=meshTri(o,i),a=p[0].clone().add(p[1]).add(p[2]).multiplyScalar(1/3),n=p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])),area=n.length()*.5;n.normalize();return{p,a,n,area}};
 const screen=a=>{const q=a.clone().project(camera);return [(q.x+1)*.5,(1-q.y)*.5,q.z];};
 const inBox=(q,b)=>q[0]>=b[0]&&q[0]<=b[2]&&q[1]>=b[1]&&q[1]<=b[3]&&q[2]>=-1&&q[2]<=1;
 const warmBox=[.16,.41,.35,.59];
 const warmMats=[];
 let warmTested=0;
 kiosk.traverse(o=>{
  if(!o.isMesh||!/^aged glass (clear|cloudy)$/.test(o.material?.name||'')||!o.geometry?.attributes.position)return;
  const g=o.geometry,N=g.index?.count||g.attributes.position.count,tests=[];
  for(let i=0;i<N;i+=3){let q=triInfo(o,i);if(q.area<.001)continue;let uv=screen(q.a);if(!inBox(uv,warmBox))continue;tests.push({...q,uv,i});}
  tests.sort((a,b)=>b.area-a.area);
  let selected=null;
  for(const q of tests.slice(0,18)){warmTested++;
   const src=q.a.clone().sub(lamp),dist=src.length();if(dist<.08||dist>kioskBuild.light.distance+.10)continue;
   const nd=src.clone().normalize(),blocked=intersect(lamp,nd,dist-.008);if(blocked){if(warmBlocked.length<18)warmBlocked.push({mesh:o.name,triangle:q.i/3,point:q.a.toArray(),distance:dist,rayOrigin:lamp.toArray(),rayDirection:nd.toArray(),rayLimit:dist-.008,blocker:named(blocked)});continue;}
   const vd=q.a.clone().sub(cam),vlen=vd.length(),seen=intersect(cam,vd.clone().normalize(),vlen-.008);
   if(seen)continue;
   const facing=Math.abs(q.n.dot(nd));if(facing<.08)continue;
   const illum=28/(4*Math.PI*dist*dist),incr=warmOpticalGain*Math.min(1.0,Math.max(.28,illum*facing*.60));
   selected={mesh:o.name,triangle:q.i/3,point:q.a.toArray(),normal:q.n.toArray(),triangleVertices:q.p.map(x=>x.toArray()),screen:q.uv.slice(0,2),sourceDistance:dist,incidentFacing:facing,estimatedIsotropicIrradiance:illum,increment:incr,sourceClear:true,viewClear:true};break;
  }
  if(!selected)return;
  const old=o.material,m=old.clone();m.name=old.name+' / actual local optical receiver';m.onBeforeCompile=old.onBeforeCompile;m.customProgramCacheKey=old.customProgramCacheKey.bind(old);
  o.material=m;kioskTransmittedGlow.add(m);warmMats.push({m,delta:selected.increment});warmReceivers.push(selected);
 });
 // Cold experiments deliberately excluded from the shipped source. They did not meet the unchanged
 // frozen semantic gate and remain in the separate diagnostic receipts. No fallback tint or light.
 let warmOn=true,emitterOn=true,warmNeg=false;const negativeProof={warm:null};
 function retestBlocked(r){if(!r?.blocker?.triangleVertices)return null;const pts=r.blocker.triangleVertices.map(a=>V(...a)),origin=V(...r.rayOrigin),dir=V(...r.rayDirection),h=new T.Ray(origin,dir).intersectTriangle(...pts,false,V());if(!h)return null;const d=h.distanceTo(origin),e=h.distanceTo(V(...r.blocker.point));return{actualTriangle:r.blocker.triangleVertices,intersection:h.toArray(),rayDistance:d,recordedDistance:r.blocker.distance,pointError:e,rayLimit:r.rayLimit,blocked:d<r.rayLimit&&e<.002};}
 function apply(){const flicker=Math.max(0,Math.min(1,kioskBuild.light.intensity/28));for(const x of warmMats)x.m.emissiveIntensity=emitterOn?baseWarm+(warmOn&&!warmNeg?x.delta*flicker:0):0;}
 apply();
 const probe=()=>({scope:'actual local pane scatter from clear real flame ray; synchronized with original visible emitter intensity; no global tint, new light, water/fog/material map or geometry edit',warm:{tested:warmTested,source:lamp.toArray(),receivers:warmReceivers,blocked:warmBlocked,enabled:warmOn,emitterOn,negative:warmNeg,actualIncrements:warmMats.map(x=>x.m.emissiveIntensity)},cold:{status:'HOLD',receiver:null,reason:'All tested physically local cold receivers fail unchanged reference semantic contrast; no production cold source'},negativeProof});
 return{probe,update(){apply();},set(name,on){if(name!=='warm')throw Error('cold correction HOLD; only warm source supported');warmOn=!!on;apply();},emitter(on){emitterOn=!!on;apply();},negative(name,on){if(name!=='warm')throw Error('cold correction HOLD; see rejected native trials');if(on){negativeProof.warm=warmBlocked.map(retestBlocked).find(x=>x?.blocked)||null;if(!negativeProof.warm)throw Error('no independently retested actual blocked warm ray');}warmNeg=!!on;apply();}};
}
