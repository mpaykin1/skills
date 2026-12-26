/* Actual source clip scheduling, no manually authored body poses. */
let WInspectElapsed=0,WInspectionOverride=null,WActorReady=false;
const WActors=[],WWorldSchedule=W_SCHEDULE;
function WContactY(a,clip,t,loop){let c=W_GROUND.actors[a.id].clips[clip],q=loop?t%c.duration:Math.min(t,c.duration),v=c.curve;let lo=0,hi=v.length-1;while(hi-lo>1){let m=(lo+hi)>>1;if(v[m][0]<=q)lo=m;else hi=m}let a0=v[lo],b=v[hi];return a0[1]+(b[1]-a0[1])*T.MathUtils.clamp((q-a0[0])/Math.max(1e-8,b[0]-a0[0]),0,1)}
function WBindBounds(a,clip){const r=W_BOUNDS[a.id][clip],m=a.actor.mesh;m.boundingBox=new T.Box3(new T.Vector3(...r.lo),new T.Vector3(...r.hi));m.boundingSphere=m.boundingBox.getBoundingSphere(new T.Sphere());m.frustumCulled=true;}
function WSetSourcePose(a,clip,t,loop){
 if(a.actor.clipName!==clip||a.actor.loopMode!==loop){a.actor.setClip(clip,loop);a.actor.loopMode=loop}
 WBindBounds(a,clip);a.actor.seek(t);a.par.position.y=a.baseParY+WContactY(a,clip,t,loop);a.par.updateMatrixWorld(true);a.actor.mesh.updateMatrixWorld(true);a.actor.mesh.skeleton.update();
}
function WUpdateActors(t){
 for(let a of WActors){
  if(a.kind==='hero'){a.fx?.update(inspect?.id===a.id?WInspectElapsed:t);continue}
  let clip='Idle_A',time=t,loop=true;
  if(inspect?.id===a.id){
   let q=WInspectionOverride;if(q&&q.id===a.id){clip=q.clip;time=q.time;loop=q.loop}else{clip='Walk_Cautious';time=Math.min(WInspectElapsed,a.actor.clips[clip].clip.duration);loop=false}
  }else{
   const q=WWorldSchedule[a.id];
   if(q&&t>=q.phase){clip=q.clip;time=Math.min(t-q.phase,q.duration);loop=false;}
  }
  WSetSourcePose(a,clip,time,loop);
 }
}
function WActorBounds(a){a.par.updateMatrixWorld(true);if(a.kind==='titan'){a.actor.mesh.computeBoundingBox();let q=a.actor.mesh.boundingBox.clone().applyMatrix4(a.actor.mesh.matrixWorld);WBindBounds(a,a.actor.clipName);return q}return new T.Box3().setFromObject(a.par)}
function WAddHero(a){assets.push(a);WActors.push(a);a.par.name=a.id;a.par.userData={id:a.id,kind:'hero'};for(let m of a.parts)allPick.push(m);a.fx=W15AttachOriginalWireSparks(T,a);D.models.push({id:a.id,kind:'hero',triangles:a.triangles,source:a.source,bodyMotion:a.bodyMotion});}
D.actorPose=id=>{let a=WActors.find(x=>x.id===id);if(!a)return null;if(a.kind==='hero')return{id,kind:a.kind,bodyMotion:a.bodyMotion,emitterCount:a.fx?.count??0,source:a.source,bounds:(()=>{let b=WActorBounds(a);return {lo:b.min.toArray(),hi:b.max.toArray()}})()};let p=a.actor.pose(),b=WActorBounds(a);return{id,kind:a.kind,source:a.actor.source,clip:p.clip,time:p.time,root:p.root,boneRotations:p.boneRotations,boneCount:a.actor.bones.length,skinIndex:a.actor.mesh.geometry.attributes.skinIndex.count,skinWeight:a.actor.mesh.geometry.attributes.skinWeight.count,weightsNormalized:a.actor.mesh.geometry.attributes.skinWeight.normalized,bounds:{lo:b.min.toArray(),hi:b.max.toArray()},availableClips:Object.keys(a.actor.clips)}};
D.actorSeek=(id,clip,t)=>{if(!inspect||inspect.id!==id)throw Error('actor clip diagnostic only within inspection');let a=WActors.find(x=>x.id===id);if(!a?.actor||!a.actor.clips[clip])throw Error('native licensed clip required');WInspectionOverride={id,clip,time:t,loop:false};draw(phase);return D.actorPose(id)};
D.actorSchedule=()=>JSON.parse(JSON.stringify(WWorldSchedule));D.actorInspectElapsed=()=>WInspectElapsed;
