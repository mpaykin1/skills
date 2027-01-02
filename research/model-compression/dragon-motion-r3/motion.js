// Shared authored 3D motion; source skeleton only. All tracks are native Three.js clip interpolants.
const DG_MOTION=["Wing_Flap","Jaw_Open","Run_Charge","Run_Jump_Bite"];
function dmSmooth(a,b,t){let x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x*x*x*(10+x*(-15+6*x))}
function dmWindow(a,b,c,d,t){return dmSmooth(a,b,t)*(1-dmSmooth(c,d,t))}
function dgBuildMotionClips(){
 const originals=DG.originalClips,base=originals.find(x=>x.name==="QuadWalk_InPlace"),map=new Map(base.tracks.map(t=>[t.name,t])),interp=new Map(base.tracks.map(t=>[t.name,t.createInterpolant()]));
 const bones=DG.bones.map(r=>r.b),boneMap=new Map(bones.map(b=>[b.name,b])),bind=new Map(bones.map(b=>[b.name,b.quaternion.clone()]));
 const required=["Chest","Skull","Mandible","Mouth","Neck0","Neck1","Neck2","Neck3","Neck4","HumerusL","HumerusR","RadiusL","RadiusR","CarpusL","CarpusR","HaunchL","HaunchR","TibiaL","TibiaR","HockL","HockR"];
 if(required.some(n=>!boneMap.has(n)))throw Error("Анатомия скелета не поддерживается");
 const axis=[new L(1,0,0),new L(0,1,0),new L(0,0,1)],quat=bind.get("Chest").clone(),root=boneMap.get("Chest").position.clone();
 const Q=map.get("Chest.quaternion").constructor,V=map.get("Chest.position").constructor,M=map.get("Sail.morphTargetInfluences").constructor,C=base.constructor;
 function source(name,phase){let f=interp.get(name);if(!f)return null;let t=(phase-Math.floor(phase))*base.duration;return Array.from(f.evaluate(t))}
 function sourceQ(n,ph){let v=source(n+".quaternion",ph);return v?bind.get(n).clone().fromArray(v).normalize():bind.get(n).clone()}
 function add(q,ax,v){return q.multiply(quat.clone().setFromAxisAngle(axis[ax],v)).normalize()}
 function motion(mode,t,dur){
  let phase=0,move=0,air=0,spread=0,flap=0,jaw=0,crouch=0,head=0,bounce=0,pitch=0,forward=0,sourceMode=true,land=0;
  if(mode==="Wing_Flap"){sourceMode=false;spread=1;air=1;flap=2*Math.PI*t/dur;bounce=.42*Math.sin(flap-.8);pitch=.045*Math.sin(flap+.2);}
  if(mode==="Jaw_Open"){jaw=.69*dmWindow(.35,1.02,2.02,2.57,t);head=.12*dmWindow(.16,.9,2.02,2.64,t);bounce=.035*Math.sin(2*Math.PI*t/dur);}
  if(mode==="Run_Charge"){move=1;phase=t/dur;bounce=.36*(1-Math.cos(4*Math.PI*phase));pitch=.055*Math.sin(2*Math.PI*phase);head=-.06;}
  if(mode==="Run_Jump_Bite"){
   move=1-dmSmooth(.82,1.08,t);let dec=Math.max(0,Math.min(1,(t-.82)/.26));phase=t<=.82?t/.82:1+.26/.82*(dec-2.5*dec**4+3*dec**5-dec**6);crouch=dmWindow(.73,1.08,1.13,1.27,t);
   air=dmWindow(1.10,1.30,1.91,2.08,t);spread=.73*air;flap=2*Math.PI*(t-1.15)/.85;
   let u=Math.max(0,Math.min(1,(t-1.22)/.79));let arc=4*u*(1-u);bounce=.25*move*(1-Math.cos(4*Math.PI*phase))-.15*crouch+5.20*arc;
   land=dmWindow(1.97,2.13,2.17,2.45,t);bounce-=.13*land;
   forward=-(2.4*dmSmooth(0,1.16,t)+6.1*dmSmooth(1.22,2.01,t)+.65*dmSmooth(2.01,2.50,t));
   jaw=.72*dmWindow(.98,1.48,1.64,1.79,t);head=-.10*dmWindow(.76,1.18,1.25,1.43,t)+.20*dmWindow(1.25,1.62,1.66,1.98,t);
   pitch=-.13*crouch+.12*dmWindow(1.10,1.35,1.50,1.72,t)-.16*dmWindow(1.70,1.93,2.08,2.31,t);
  }
  const qs=new Map();
  for(const b of bones){
   const n=b.name,side=n.endsWith("L")?1:n.endsWith("R")?-1:0;let ph=phase;
   if(move&&/^(Haunch|Tibia|Hock|Claws)/.test(n))ph+=side===1?.07:-.07;
   let q=sourceMode?sourceQ(n,ph):bind.get(n).clone();if(spread&&/^(Humerus|Radius|Carpus|Digit|Spur)/.test(n))q.slerp(bind.get(n),spread);
   if(spread&&side){
    if(n.startsWith("Humerus"))add(q,1,side*spread*(mode==="Run_Jump_Bite"?.55+.20*Math.cos(flap):.20+.53*Math.cos(flap)));
    if(n.startsWith("Radius"))add(q,1,side*spread*(mode==="Run_Jump_Bite"?.22+.10*Math.cos(flap-.48):.13+.20*Math.cos(flap-.48)));
    if(n.startsWith("Carpus")){add(q,1,side*spread*(.04+.15*Math.cos(flap-.87)));add(q,2,side*.10*spread*Math.sin(flap-.45))}
    if(/^Digit[1-4][ABC]/.test(n)){let digit=Number(n[5]);add(q,1,side*spread*(.025+.035*digit)*Math.cos(flap-1.05-.08*digit));}
   }
   if(move&&side){let cyc=2*Math.PI*(phase+(side===1?0:.5));let swing=Math.sin(cyc);
    if(n.startsWith("Haunch"))add(q,0,.32*move*swing);
    if(n.startsWith("Tibia"))add(q,0,-.30*move*Math.max(0,swing));
    if(n.startsWith("Hock"))add(q,0,.22*move*Math.max(0,swing));
    if(n.startsWith("Humerus"))add(q,0,.19*move*swing);if(n.startsWith("Radius"))add(q,0,-.13*move*Math.max(0,swing));
   }
   if(air&&side&&/^(Haunch|Tibia|Hock)/.test(n)){q.slerp(bind.get(n),air*.65);if(n.startsWith("Haunch"))add(q,0,-.20*air);if(n.startsWith("Tibia"))add(q,0,.47*air);if(n.startsWith("Hock"))add(q,0,-.32*air);}
   if(crouch||land){let s=crouch+land;if(n.startsWith("Haunch"))add(q,0,.10*s);if(n.startsWith("Tibia"))add(q,0,-.20*s);if(n.startsWith("Hock"))add(q,0,.12*s);}
   if(n==="Mandible")add(q,0,-jaw);
   if(n==="Skull")add(q,0,head-.045*jaw);
   if(/^Neck[0-4]$/.test(n))add(q,0,head*.19);
   if(n==="Chest")add(q,0,pitch);
   if(air&&/^Tail[0-9]+$/.test(n)){let ix=Number(n.slice(4));add(q,0,.045*Math.sin(flap*.5-ix*.24)*air);}
   qs.set(n,q);
  }
  let position=sourceMode?source("Chest.position",phase):null;
  position=position||root.toArray();position[1]+=bounce;position[2]+=forward;
  let morph=sourceMode?(source("Sail.morphTargetInfluences",phase)||[0,0,0,0,0,0]):[0,0,0,0,0,0];morph=morph.map(v=>v*(1-spread));
  return {qs,position,morph,jaw,air,forward};
 }
 function clip(name,dur){
  const steps=Math.round(dur*30),times=[],rot=new Map(bones.map(b=>[b.name,[]])),pos=[],morph=[],previous=new Map();
  for(let i=0;i<=steps;i++){let t=dur*i/steps,x=motion(name,t,dur);times.push(t);pos.push(...x.position);morph.push(...x.morph);
   for(let [n,q]of x.qs){let p=previous.get(n);if(p&&q.dot(p)<0)q.set(-q.x,-q.y,-q.z,-q.w);rot.get(n).push(q.x,q.y,q.z,q.w);previous.set(n,q);}
  }
  let list=[new V("Chest.position",times,pos),new M("Sail.morphTargetInfluences",times,morph)];
  for(let [n,v]of rot)list.push(new Q(n+".quaternion",times,v));
  return new C(name,dur,list);
 }
 const clips=[clip("Wing_Flap",1.36),clip("Jaw_Open",3),clip("Run_Charge",.86),clip("Run_Jump_Bite",2.70)];
 // Offline-at-generation actual skinned-vertex support calibration, not a runtime physics engine.
 // Keep all original track data immutable; only amend the new ground clips' root height.
 const keep=DG.transforms.map(r=>({o:r.o,p:r.o.position.clone(),q:r.o.quaternion.clone(),s:r.o.scale.clone()}));
 const morphs=DG.meshes.map(r=>({o:r.o,a:r.o.morphTargetInfluences?.slice()})),mix=new Jr(Xt),tmp=new L;
 function lowest(){Xt.updateMatrixWorld(true);let y=Infinity;for(const r of DG.meshes){const o=r.o;o.skeleton.update();const a=o.geometry.attributes.position;for(let i=0;i<a.count;i+=149){o.getVertexPosition(i,tmp).applyMatrix4(o.matrixWorld);y=Math.min(y,tmp.y)}}return y}
 function begin(c){mix.stopAllAction();let a=mix.clipAction(c).reset();a.setLoop(2200,1);a.clampWhenFinished=true;a.play()}
 const proof=[];
 try{
  begin(base);mix.setTime(0);const floor=lowest();
  for(let c of clips.slice(1)){
   begin(c);const rootTrack=c.tracks.find(t=>t.name==="Chest.position"),correction=[],times=rootTrack.times;
   let level=0;for(let i=0;i<times.length;i++){mix.setTime(times[i]);const y=lowest();if(i===0)level=Math.max(0,floor-y);const t=times[i],air=c.name==="Run_Jump_Bite"?1.15*dmWindow(1.27,1.58,1.69,1.94,t):0;correction.push(Math.max(level,floor+air-y));}
   const loop=c.name!=="Run_Jump_Bite",n=correction.length-1;
   if(loop){let v=Math.max(correction[0],correction[n]);correction[0]=correction[n]=v;}
   const smoothed=correction.map((v,i)=>{let m=v;for(let j=-3;j<=3;j++){let k=i+j;if(loop)k=((k%n)+n)%n;else k=Math.max(0,Math.min(n,k));m=Math.max(m,correction[k]*[1,.78,.42,.13][Math.abs(j)])}return m});
   for(let i=0;i<times.length;i++)rootTrack.values[3*i+1]+=smoothed[i];mix.stopAllAction();mix.uncacheClip(c);
   proof.push({name:c.name,referenceFloor:floor,samples:times.length,verticesPerSample:DG.meshes.reduce((n,r)=>n+Math.ceil(r.o.geometry.attributes.position.count/149),0),maxCorrection:Math.max(...smoothed)});
  }
 }finally{mix.stopAllAction();mix.uncacheRoot(Xt);for(const r of keep){r.o.position.copy(r.p);r.o.quaternion.copy(r.q);r.o.scale.copy(r.s);r.o.updateMatrix()}for(const r of morphs)if(r.a)r.o.morphTargetInfluences.splice(0,r.a.length,...r.a);Xt.updateMatrixWorld(true);for(const r of DG.skeletons)r.s.update();}
 DG.motionProof=proof;
 return clips;
}
function dmClips(){return [...DG.originalClips,...dgBuildMotionClips()]}
function dmPlay(c){const a=ts.clipAction(c).reset();if(c.name==="Run_Jump_Bite"){a.setLoop(2200,1);a.clampWhenFinished=true;}else{a.setLoop(2201,Infinity);a.clampWhenFinished=false;}if(c.name==="Wing_Flap"||c.name==="Run_Jump_Bite"){if(DG.motionAutoZoom===undefined)DG.motionAutoZoom=mi;mi=Math.max(mi,2.85)}else if(DG.motionAutoZoom!==undefined){mi=DG.motionAutoZoom;delete DG.motionAutoZoom;}return a.play()}
