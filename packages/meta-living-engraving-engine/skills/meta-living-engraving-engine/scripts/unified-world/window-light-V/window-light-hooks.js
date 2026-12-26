// Hidden reproducible camera and actual scene receiver diagnostics; not a user-facing menu.
let vManualCamera=null;
D.vLightStats=VSTEP.stats;D.vLightAll=()=>VSTEP.all();
D.vLightControl=(v,only=null)=>{VSTEP.control(v,only);draw(phase)};
D.vLightCamera=(eye,target)=>{if(!eye||!target){vManualCamera=null;draw(phase);return}if(inspect)throw Error('world diagnostic outside inspection only');vManualCamera={eye,target};draw(phase)};
D.vReceiverProbe=(family,id,step=3)=>{
 if(inspect)throw Error('world probe only');let r=VSTEP.get(family,id);if(!r)return null;
 const rc=new T.Raycaster(),source=r.source,plane=r.plane,normal=r.worldNormal,u=new T.Vector3(normal.z,0,-normal.x),out=[],blocked=[];
 const objects=allPick.filter(m=>m.visible&&m.parent?.visible!==false&&m.isMesh);
 scene.updateMatrixWorld(true);
 for(let y=1;y<24;y+=step)for(let x=1;x<24;x+=step){
  let trans=r.mask[y*24+x],p=plane.clone().addScaledVector(u,((x+.5)/24*2-1)*r.worldW);p.y+=((y+.5)/24*2-1)*r.worldH;
  let d=p.clone().sub(source),len=d.length();d.normalize();rc.set(source,d);rc.near=len+.009;rc.far=r.range;
  let hits=rc.intersectObjects(objects,false).filter(h=>h.object!==undefined&&h.face&&h.distance>rc.near);
  if(!hits.length)continue;let hit=hits[0],mat=hit.object.matrixWorld.clone();
  if(hit.instanceId!==undefined&&hit.object.isInstancedMesh){let im=new T.Matrix4();hit.object.getMatrixAt(hit.instanceId,im);mat.multiply(im)}
  let n=hit.face.normal.clone().applyMatrix3(new T.Matrix3().getNormalMatrix(mat)).normalize(),lam=n.dot(d.clone().negate());if(lam<.08)continue;
  let strength=(trans/255)*lam*r.intensity/(hit.distance*hit.distance+.18);
  const q={family,id,texel:[x,y],trans,point:hit.point.toArray(),normal:n.toArray(),source:source.toArray(),direction:d.toArray(),distance:hit.distance,lambert:lam,strength,receiver:hit.object.userData.id??hit.object.name,kind:hit.object.userData.kind??hit.object.material?.name,objectId:hit.object.id};
  (trans?out:blocked).push(q)
 }
 out.sort((a,b)=>b.strength-a.strength);return {lit:out.slice(0,10),blocked:blocked.slice(0,10),rays:Math.ceil(23/step)**2}
};
