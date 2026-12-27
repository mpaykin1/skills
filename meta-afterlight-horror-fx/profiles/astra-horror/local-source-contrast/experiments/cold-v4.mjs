// Original local optical contrast, actual source geometry rays and independent bounded controls.
// R10 source architecture / fog / water are not modified by this module.
export function installLocalSourceContrast(T,root,scene,camera,{kiosk,kioskBuild,kioskTransmittedGlow,moonPosition,skySource,sunSource,baseWarm=.14,warmOpticalGain=.075,coldIrradiance=1.05}){
 root.updateMatrixWorld(true);scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),ray=new T.Raycaster(),R=new T.Ray(),cam=camera.position.clone(),lamp=kioskBuild.light.getWorldPosition(V()),emitterSet=new Set(kioskBuild.emitters),warmReceivers=[],warmBlocked=[],coldRejected=[];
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
 const warmBox=[.16,.41,.35,.59],coldBox=[.48,.13,.85,.37];
 const warmMats=[],warmBase=new Map();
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
  o.material=m;kioskTransmittedGlow.add(m);warmMats.push({m,delta:selected.increment});warmBase.set(m,baseWarm);warmReceivers.push(selected);
 });
 // Find original exposed iron/stone surfaces at actual upper aperture, NOT city house/room windows.
 const skyDirs=[[.40,.80,.45],[-.35,.85,.40],[.10,.95,.25],[.68,.62,.40],[.10,.68,.73]].map(a=>V(...a).normalize());const candidates=[],coldStages={owners:0,meshes:0,triangles:0,area:0,screen:0,facing:0,projected:0};let coldTested=0;
 for(const owner of root.children.filter(o=>/^(riveted steel roof truss|cast iron canopy column|open stone arcade bay|near floodgate right eroded stone pier|terraced city house|hilltop civic dome)/.test(o.name))){
  coldStages.owners++;owner.traverse(o=>{
   if(!opaque(o)||o.material?.isMeshBasicMaterial||o.isInstancedMesh||!o.geometry?.attributes.position||/window|glass|door|room|emitter/i.test(o.name))return;const mn=o.material?.name||'',role=o.material?.userData?.std08?.role||'';if(!/cold aged limestone|chalk gray plaster|blue slate|blue gray mineral slate|recessed limestone frame|masonry-face|flaking-plaster|deep-plaster/i.test(mn)&&!['limestone','lime-shell','mortar'].includes(role))return;coldStages.meshes++;const g=o.geometry,N=g.index?.count||g.attributes.position.count,step=Math.max(3,Math.floor(N/2100/3)*3);
   for(let i=0;i<N;i+=step){let q=triInfo(o,i);coldStages.triangles++;if(q.area<.00005)continue;coldStages.area++;const uv=screen(q.a);if(!inBox(uv,[coldBox[0]+.045,coldBox[1]+.045,coldBox[2]-.045,coldBox[3]-.045]))continue;coldStages.screen++;
    const view=cam.clone().sub(q.a).normalize(),v=q.n.dot(view);if(v<.12)continue;
    const d=q.a.distanceTo(cam),projected=q.area*v/(d*d);if(projected<.00000012)continue;
    for(const L of skyDirs){const f=q.n.dot(L);if(f<.20)continue;coldStages.facing++;coldStages.projected++;const score=Math.min(q.area,.85)*Math.pow(v,1.2)*f/(d*d)*(1-.45*Math.abs(uv[0]-.66));candidates.push({...q,L:L.clone(),f,v,d,uv,score,owner:owner.name,mesh:o,index:i/3});}
   }
  });
 }
 candidates.sort((a,b)=>b.score-a.score);
 let c=null,seenRejected=0;
 for(const q of candidates.slice(0,250)){coldTested++;
  const vd=q.a.clone().sub(cam),d=vd.length(),hit=intersect(cam,vd.clone().normalize(),d+.012);if(!hit||hit.object!==q.mesh||Math.abs(hit.distance-d)>.025){seenRejected++;continue;}
  const origin=q.a.clone().addScaledVector(q.L,.012);
  const skyRay=new T.Raycaster(origin,q.L,.01,200),emitterHit=skyRay.intersectObject(skySource,false)[0];if(!emitterHit)continue;const limit=emitterHit.distance-.02,block=intersect(origin,q.L,limit);
  if(block){if(coldRejected.length<18)coldRejected.push({owner:q.owner,mesh:q.mesh.name,triangle:q.index,point:q.a.toArray(),screen:q.uv.slice(0,2),rayOrigin:origin.toArray(),rayDirection:q.L.toArray(),rayLimit:limit,skyEmitter:emitterHit.point.toArray(),blocker:named(block),clear:false});continue;}
  if(!c)c={...q,skyHit:emitterHit.point.clone(),skyFace:emitterHit.faceIndex,skyDistance:emitterHit.distance};
  if(c&&coldRejected.length>=3)break;
 }
 let coldLight=null,coldReceipt=null;
 if(c){
  // The physical moon ray remains clear to the actual face; use a truncated collimated local source
  // on the same ray, narrow cone. Shadowed receiver and reflected optics remain actual rendering.
  const length=Math.min(5.0,Math.max(2.6,c.d*.24)),position=c.a.clone().addScaledVector(c.L,length),coneRadius=Math.min(.88,Math.max(.20,c.d*.034)),angle=Math.atan(coneRadius/length);
  const skyDir=c.skyHit.clone().sub(skySource.getWorldPosition(V())).normalize(),mix=Math.min(1,Math.max(0,(skyDir.y+.1)/.8)),blend=mix*mix*(3-2*mix),lin=[.075+(.019-.075)*blend,.115+(.035-.115)*blend,.146+(.057-.146)*blend],maxc=Math.max(...lin),chrom=lin.map(x=>x/maxc),skyColor=new T.Color().setRGB(...chrom),irr=Math.min(coldIrradiance,sunSource.intensity*.85);
  const q=new T.SpotLight(skyColor,irr*length*length,length+coneRadius*3,angle,.50,2);
  q.position.copy(position);q.target.position.copy(c.a);q.castShadow=true;q.shadow.mapSize.set(256,256);q.shadow.camera.near=.045;q.shadow.camera.far=length+coneRadius*3;q.shadow.bias=-.0007;q.shadow.normalBias=.006;q.name='local authored sky aperture collimated actual receiver';scene.add(q,q.target);coldLight=q;
  coldReceipt={owner:c.owner,mesh:c.mesh.name,receiverMaterial:c.mesh.material?.name||'',triangle:c.index,triangleVertices:c.p.map(x=>x.toArray()),target:c.a.toArray(),normal:c.n.toArray(),screen:c.uv.slice(0,2),sourcePosition:position.toArray(),physicalSkyEmitter:c.skyHit.toArray(),skyTriangle:c.skyFace,skyDistance:c.skyDistance,incomingDirection:c.L.toArray(),sourceDistance:length,coneRadius,coneAngle:angle,irradiance:irr,sourceChromaticityLinear:chrom,sourceSkyBaseLinear:lin,incidentFacing:c.f,viewFacing:c.v,area:c.area,directVisible:true,incomingClear:true};
 }
 let warmOn=true,coldOn=true,emitterOn=true,warmNeg=false,coldNeg=false;const negativeProof={warm:null,cold:null};
 function retestBlocked(r){if(!r?.blocker?.triangleVertices)return null;const pts=r.blocker.triangleVertices.map(a=>V(...a)),origin=V(...r.rayOrigin),dir=V(...r.rayDirection),h=new T.Ray(origin,dir).intersectTriangle(...pts,false,V());if(!h)return null;const d=h.distanceTo(origin),e=h.distanceTo(V(...r.blocker.point));return{actualTriangle:r.blocker.triangleVertices,intersection:h.toArray(),rayDistance:d,recordedDistance:r.blocker.distance,pointError:e,rayLimit:r.rayLimit,blocked:d<r.rayLimit&&e<.002};}
 function apply(){for(const x of warmMats)x.m.emissiveIntensity=emitterOn?baseWarm+(warmOn&&!warmNeg?x.delta:0):0;if(coldLight)coldLight.visible=coldOn&&!coldNeg;}
 apply();
 const probe=()=>({scope:'actual local pane scatter from clear real flame ray, plus bounded actual authored sky ray/receiver narrow spot (no global tint, no water/fog shader edit)',warm:{tested:warmTested,source:lamp.toArray(),receivers:warmReceivers,blocked:warmBlocked,enabled:warmOn,emitterOn,negative:warmNeg,actualIncrements:warmMats.map(x=>x.m.emissiveIntensity)},negativeProof,cold:{stages:coldStages,candidates:candidates.length,tested:coldTested,visibilityRejected:seenRejected,receiver:coldReceipt,blocked:coldRejected,enabled:coldOn,negative:coldNeg,visible:coldLight?.visible??false}});
 return{probe,coldLight,set(name,on){if(name==='warm')warmOn=!!on;else if(name==='cold')coldOn=!!on;else throw Error('unknown local optical source');apply();},emitter(on){emitterOn=!!on;apply();},negative(name,on){if(name==='warm'){if(on){negativeProof.warm=warmBlocked.map(retestBlocked).find(x=>x?.blocked)||null;if(!negativeProof.warm)throw Error('no independently retested actual blocked warm ray');}warmNeg=!!on;}else if(name==='cold'){if(on){negativeProof.cold=coldRejected.map(retestBlocked).find(x=>x?.blocked)||null;if(!negativeProof.cold)throw Error('no independently retested actual blocked cold ray');}coldNeg=!!on;}else throw Error('unknown occlusion negative');apply();}};
}
