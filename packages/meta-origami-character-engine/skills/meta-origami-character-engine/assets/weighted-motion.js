import * as THREE from 'three';
import {CONTACT_PROFILES} from './motion-profile.js';
import {LANDING_PROFILES} from './landing-profile.js';
import {STRIKE_PROFILE} from './strike-profile.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), DOWN=V(0,-1,0), TAU=Math.PI*2, G=9.81;
const clamp=THREE.MathUtils.clamp, lerp=THREE.MathUtils.lerp;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}, smoother=x=>{x=clamp(x,0,1);return x*x*x*(x*(x*6-15)+10)}, deltaAngle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const ground=-.048;
const MASS=[48,112,24,92], speedWalk=[.72,.68,.63,.77],speedRun=[1.64,1.48,1.24,1.58];
const restY=-.075;
function localPoint(x,z,yaw,ox,oz,y){return V(x+ox*Math.cos(yaw)+oz*Math.sin(yaw),y,z-ox*Math.sin(yaw)+oz*Math.cos(yaw))}
function footNeutral(a,s,l,advance=0,angle=s.yaw,x=s.x,z=s.z){return localPoint(x,z,angle,l.restHip.x*a.root.scale.x,(l.restHip.z+advance)*a.root.scale.z,ground+l.sole*a.root.scale.y)}
function readProfile(profile,p,field){let v=profile[field],n=v.length,q=(p%1+1)%1*n,i=Math.floor(q);return lerp(v[i%n],v[(i+1)%n],q-i)}
function offsets(a,m){return a.legs.length===4?(m==='run'?[0,.5,.5,0]:[0,.25,.5,.75]):[0,.5]}
function legIK(a,l,target,tilt=0){
 const hip=l.hip.position,ankle=a.root.worldToLocal(target.clone());const axis=ankle.clone().sub(hip);let dist=axis.length();const maxD=l.L1+l.L2-.001,minD=Math.abs(l.L1-l.L2)+.014;let d=clamp(dist,minD,maxD);
 if(dist<1e-6){axis.set(0,-1,0);dist=1}else axis.divideScalar(dist);
 const q=hip.clone().addScaledVector(axis,d);let bend=V(l.restHip.x*.18,0,l.kneeSign);bend.addScaledVector(axis,-bend.dot(axis));if(bend.lengthSq()<1e-6)bend=V(0,0,1);bend.normalize();
 const adj=(l.L1*l.L1-l.L2*l.L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l.L1*l.L1-adj*adj));let knee=hip.clone().addScaledVector(axis,adj).addScaledVector(bend,h);
 const u=knee.clone().sub(hip).normalize(),v=q.clone().sub(knee).normalize();let Qu=new THREE.Quaternion().setFromUnitVectors(DOWN,u),Qv=new THREE.Quaternion().setFromUnitVectors(DOWN,v);
 l.hip.quaternion.copy(Qu);l.lo.quaternion.copy(Qu.clone().invert().multiply(Qv));let final=new THREE.Quaternion().setFromAxisAngle(V(1,0,0),tilt);l.foot.quaternion.copy(Qv.clone().invert().multiply(final));
 l.ankleError=Math.max(0,dist-maxD);
}
export function newMotion(a,exporting=false){
 a.root.position.set(0,restY,0);a.root.rotation.set(0,exporting?0:-.22,0);
 for(let l of a.legs){l.restHip=l.restHip||l.hip.position.clone();l.sole=l.sole||.06;}
 a.root.updateMatrixWorld(true);
 const s={x:0,z:0,y:restY,vy:0,yaw:a.root.rotation.y,omega:0,v:0,prevV:0,age:0,phase:0,mode:'idle',action:'ready',phaseAt:0,mass:(MASS[a.type]||80)*(a.isClay?1.27:1),contacts:[],impact:0,force:0,exporting,cycles:0,elapsed:0,landed:false,loadY:restY,lastGait:'walk',recoilTime:0,actualReaction:0,physicalAccel:0,bodyPitch:0,bodyPitchV:0,bodyRoll:0,bodyRollV:0};
 for(let l of a.legs){let n=footNeutral(a,s,l);s.contacts.push({anchor:n.clone(),start:n.clone(),end:n.clone(),target:n.clone(),swing:false,planted:true,lastP:0});}
 return s
}
function planLanding(a,s,l,duration,stance,desired,offset=0){
 const speed=a.type===0?clamp(s.v,Math.min(.24,desired),desired):desired,travel=speed*duration,advance=a.type===0?Math.min(speed*stance*.43,(l.L1+l.L2)*.32):desired*stance*.49;
 const yaw=s.yaw+s.omega*duration*.65;
 const nx=s.x+Math.sin(s.yaw+s.omega*duration*.33)*travel,nz=s.z+Math.cos(s.yaw+s.omega*duration*.33)*travel;
 return footNeutral(a,s,l,advance+offset,yaw,nx,nz)
}
function updateContacts(a,s,dt,mode,active,profile,air=false){
 let desired=mode==='run'?speedRun[a.type]:speedWalk[a.type],duty=mode==='run'?lerp(.64,profile.duty,smooth(s.v/Math.max(.01,desired))):profile.duty,per=profile.period,off=offsets(a,mode);
 let supported=0;
 for(let i=0;i<a.legs.length;i++){
  let l=a.legs[i],c=s.contacts[i],p=((s.phase+off[i])%1+1)%1;
  let swing=active&&p>=duty;
  if(air){c.planted=false;c.early=0;continue}
  // When steering or transitioning, a nearing extension limit causes a real additional swing,
  // rather than moving a planted anchor or stretching the leg.
  if(a.type===0&&mode==='run'&&active&&!swing&&!c.swing&&!c.early&&c.planted&&a.legs.length===4){
   let hip=l.restHip.clone();if(a.body&&a.bodyRest)hip.sub(a.bodyRest).applyQuaternion(a.body.quaternion).add(a.body.position);
   let hp=localPoint(s.x,s.z,s.yaw,hip.x*a.root.scale.x,hip.z*a.root.scale.z,s.y+hip.y*a.root.scale.y);
   let reach=(l.L1+l.L2-.014)*a.root.scale.x,dy=hp.y-c.target.y,horizontal=Math.hypot(hp.x-c.target.x,hp.z-c.target.z),allowed=Math.sqrt(Math.max(.018,reach*reach-dy*dy));
   if(horizontal>Math.max(.13,allowed*.91)&&s.contacts.some((q,j)=>j!==i&&q.planted)){
    c.early=.0001;c.earlyDuration=mode==='run'?.16:.22;c.start.copy(c.target);c.end.copy(planLanding(a,s,l,c.earlyDuration,duty*per,desired));
   }
  }
  if(c.early){c.early+=dt;let q=clamp(c.early/c.earlyDuration,0,1);c.target.copy(c.start).lerp(c.end,smoother(q));c.target.y=ground+l.sole*a.root.scale.y+.12*Math.sin(Math.PI*q)**2;c.planted=q>=1;if(q>=1){c.anchor.copy(c.end);c.early=0;c.swing=false;supported++;s.impact=Math.max(s.impact,.25)}c.lastP=p;continue}
  if(swing&&!c.swing){c.start.copy(c.target);c.end.copy(planLanding(a,s,l,(1-p)*per,duty*per,desired));c.swingStart=p;c.swing=true}
  if(!swing&&c.swing){c.anchor.copy(c.end);c.swing=false;c.planted=true;s.impact=Math.max(s.impact,Math.min(1.4,s.v*.36+.15));}
  if(c.swing){
   let q=clamp((p-c.swingStart)/Math.max(.001,1-c.swingStart),0,1);
   c.target.copy(c.start).lerp(c.end,smoother(q));c.target.y=ground+l.sole*a.root.scale.y+(mode==='run'?.24:.145)*Math.sin(Math.PI*q)**2;c.planted=false;
  }else{
   c.target.copy(c.anchor);c.planted=true;supported++;
  }
  // Recovery step if speed or heading changes would otherwise force an unreachable fixed anchor.
  if(!active&&s.v<.05&&mode!=='attack'&&mode!=='jump'&&mode!=='fly'){const target=footNeutral(a,s,l);let dxz=Math.hypot(c.target.x-target.x,c.target.z-target.z);if(dxz>.055&&!c.settle){c.settle=0.0001;c.setStart=c.target.clone();c.setEnd=target}
    if(c.settle){c.settle+=dt/.24;let q=clamp(c.settle,0,1);c.target.copy(c.setStart).lerp(c.setEnd,smooth(q));c.target.y+=.075*Math.sin(Math.PI*q);c.planted=q>=1;if(q>=1){c.anchor.copy(c.setEnd);c.settle=0;c.swing=false;}}}
  c.lastP=p
 }
 return supported
}
function spring(s,target,dt,k=135,d=20,addForce=0){let accel=k*(target-s.y)-d*s.vy+addForce;s.vy+=accel*dt;s.y+=s.vy*dt;}
function keyTrack(x,keys){for(let i=1;i<keys.length;i++){if(x<=keys[i][0]){let [a,A]=keys[i-1],[b,B]=keys[i];let u=clamp((x-a)/(b-a),0,1),p=STRIKE_PROFILE.progress;if(a>=.399&&a<=.451&&b>=.669&&b<=.701){let k=u*(p.length-1),i=Math.min(p.length-2,Math.floor(k));return lerp(A,B,lerp(p[i],p[i+1],k-i))}return lerp(A,B,smooth(u))}}return keys[keys.length-1][1]}
function resetContacts(a,s){for(let i=0;i<a.legs.length;i++){let c=s.contacts[i];c.anchor.copy(footNeutral(a,s,a.legs[i]));c.start.copy(c.anchor);c.end.copy(c.anchor);c.target.copy(c.anchor);c.swing=false;c.planted=true;c.settle=0;c.early=0;c.attackStart=null}}
function startMode(a,s,m){s.mode=m;s.age=0;s.action='ready';s.phaseAt=0;s.impact=0;s.previousHitImpulse=0;s.hitImpulse=0;s.landed=false;s.loadY=s.y;if(m==='jump'||m==='fly'){s.action='load'}if(m==='attack')s.action='windup';}
function poseBody(a,s,m,f,dt){
 const type=a.type,p=s.phase*TAU,t=s.elapsed,active=m==='walk'||m==='run',fast=m==='run',isJump=m==='jump',fly=m==='fly'&&a.wings.length>0,attack=m==='attack';
 let wind=attack?keyTrack(s.age,[[0,0],[.45,-1],[.69,1],[.93,.53],[1.50,0],[2.05,0]]):0;
 let jumpLoad=isJump||fly?s.action==='load'?smooth(s.phaseAt/.42):s.action==='push'?1-smooth(s.phaseAt/CONTACT_PROFILES.push.duration):s.action==='land'?Math.max(0,1-s.phaseAt/.30):0:0;
 let strideBank=active?Math.sin(p)*(fast?.052:.035):0,acc=clamp((s.v-s.prevV)/Math.max(dt,.001),-5,5);
 const lean=clamp(s.v*.085+acc*.012,-.06,.19)+(isJump?.14*jumpLoad:0)+wind*.11;
 // Dynamic load transfer and recoil. Heavy clay changes mass/inertia, not playback rate.
 const inertia=clamp(s.mass/72,.45,1.85),goalPitch=clamp(s.physicalAccel*.034,-.14,.15)+(s.recoilTime>0?-.16*Math.min(1,(s.hitImpulse||0)/(s.mass*.6)):0);
 s.bodyPitchV+=(68/inertia*(goalPitch-s.bodyPitch)-14/inertia*s.bodyPitchV)*dt;s.bodyPitch+=s.bodyPitchV*dt;
 const goalRoll=active?Math.sin(p)*(.067+Math.min(.055,s.v*.022)):0;
 s.bodyRollV+=(62/inertia*(goalRoll-s.bodyRoll)-13/inertia*s.bodyRollV)*dt;s.bodyRoll+=s.bodyRollV*dt;
 if(a.body){a.body.rotation.set(lean+s.bodyPitch,.035*Math.sin(p)*(active?1:0)+wind*.21,strideBank+s.bodyRoll-wind*.035+(attack?Math.min(.09,s.impact*.035):0));if(a.bodyRest)a.body.position.copy(a.bodyRest).add(V(active?Math.sin(p)*.024:0,0,0))}
 if(a.head){a.head.rotation.x=(active?-.05+.045*Math.cos(p-.40):.018*Math.sin(t*2.0))+(jumpLoad*.13)-wind*(type===3?.10:.31);a.head.rotation.y=active?.035*Math.sin(p):.055*Math.sin(t*.9);if(attack)a.head.rotation.y+=wind*.07}
 for(let i=0;i<a.tail.length;i++){let b=a.tail[i];b.rotation.y=(active?(.085+.06*(fast?1:0)):.055)*Math.sin(p-i*.7+t*.45)-wind*.045*Math.sin(i*.5);b.rotation.x=(type===0?(i===0?.38:i===1?.20:-.12):0)+.025*Math.sin(p-i*.54)+(1-f)*.20-wind*.035;}
 for(let w of a.wings){const beat=fly&&s.action==='air'?Math.sin(s.phaseAt*TAU*(type===2?1.9:1.5))*.8:active?.045*Math.sin(p):.04*Math.sin(t*2);w.w.rotation.z=w.side*((type===1?.52:.22)*f+beat+wind*.19);w.w.rotation.y=w.side*((type===1?-.27:-.15)*f-wind*.08);w.mid.rotation.z=-.59*f+(fly?beat*.30:0);w.tip.rotation.z=.49*f+(fly?beat*.23:0);}
 if(a.arms){for(let l of a.arms){let ss=l.s, swing=active?ss*Math.cos(p)*(fast?.63:.38):.03*Math.sin(t*1.7+ss);l.upper.rotation.z=(l.restZ??ss*.18)+ss*(1-f)*.2;l.upper.rotation.y=0;l.upper.rotation.x=swing-.14*jumpLoad;l.lower.rotation.x=-(fast?.67:.32)-Math.abs(swing)*.32-.28*jumpLoad;if(isJump&&s.action==='air'){l.upper.rotation.x=-.60;l.lower.rotation.x=-.93}if(attack){if(ss===1){l.upper.rotation.x=keyTrack(s.age,[[0,0],[.44,.75],[.69,-1.48],[.83,-1.02],[1.08,-.42],[1.50,0],[2.05,0]]);l.upper.rotation.z=keyTrack(s.age,[[0,.18],[.44,1.02],[.69,-.55],[.92,-.13],[1.50,.18],[2.05,.18]]);l.upper.rotation.y=keyTrack(s.age,[[0,0],[.44,-.64],[.69,.72],[1.1,.14],[1.50,0]]);l.lower.rotation.x=keyTrack(s.age,[[0,-.3],[.44,-1.35],[.69,-.18],[.91,-.60],[1.50,-.3]])}else{l.upper.rotation.x=-.20-wind*.37;l.upper.rotation.z=ss*.31;l.lower.rotation.x=-.60-wind*.18}}}if(a.cape)a.cape.rotation.x=.07*Math.sin(t*2.0-p*.05)+s.v*.16+wind*.14+((1-f)*.2);}
}
export function advanceMotion(a,s,dt,m,f=1){
 s.releaseThisStep=false;
 const previous={x:s.x,y:s.y,z:s.z,yaw:s.yaw,action:s.action,v:s.v,phase:s.phase};
 if(m!==s.mode){if((s.mode==='jump'||s.mode==='fly')&&['push','air','land'].includes(s.action))m=s.mode;else startMode(a,s,m)}s.age+=dt;s.elapsed+=dt;s.phaseAt+=dt;s.impact*=Math.exp(-dt*8);s.recoilTime=Math.max(0,s.recoilTime-dt);
 const locomote=m==='walk'||m==='run',jump=m==='jump'||m==='fly',flight=m==='fly'&&a.wings.length,attack=m==='attack';const type=a.type;
 let targetSpeed=locomote?(m==='run'?speedRun[type]:speedWalk[type]):0;
 s.prevV=s.v;
 if(jump){
  if(s.action==='load'){targetSpeed=0;if(s.phaseAt>=.42){s.action='push';s.phaseAt=0;s.vy=0;s.impact=0;}}
  else if(s.action==='push'){targetSpeed=flight?.80:.60;}else if(s.action==='air'){targetSpeed=flight?.95:.78}
  else if(s.action==='land'){targetSpeed=0;if(s.phaseAt>.48){s.action='recover';s.phaseAt=0}}
  else if(s.action==='recover'&&s.phaseAt>.57){s.action='load';s.phaseAt=0;s.loadY=s.y}
 }
 if(attack){targetSpeed=keyTrack(s.age,[[0,0],[.40,0],[.56,.72],[.69,1.35],[.87,.15],[1.12,0],[2.05,0]]);if(s.age>=2.05){s.age=0;for(let c of s.contacts){c.attackStart=null;c.recoverStart=null;c.recoverEnd=null;}}}
 const accel=(105/s.mass)*(m==='run'?2.5:2.0),decel=(105/s.mass)*3.3;s.v+=clamp(targetSpeed-s.v,-decel*dt,accel*dt);
 if(jump&&s.action==='air'&&!flight)s.v=lerp(s.v,.78,dt*.15);
 if(!s.exporting){const radius=Math.hypot(s.x,s.z);let turn=0;if(radius>1.15&&s.v>.03){let tangent=Math.atan2(-s.z,s.x); // inward-turning tangent; reverse tangent selected nearest heading
  let tangent2=tangent+Math.PI;if(Math.abs(deltaAngle(tangent2,s.yaw))<Math.abs(deltaAngle(tangent,s.yaw)))tangent=tangent2;
  const inward=Math.atan2(-s.x,-s.z);let desired=tangent+deltaAngle(inward,tangent)*clamp((radius-1.18)*.85,0,.88);turn=clamp(deltaAngle(desired,s.yaw)*1.8,-.95,.95);}
  s.omega=lerp(s.omega,turn,Math.min(1,dt*5));s.yaw+=s.omega*dt;
 }
 let ds=s.v*dt;s.x+=Math.sin(s.yaw)*ds;s.z+=Math.cos(s.yaw)*ds;
 let walking=locomote||(s.v>.08&&((!jump&&!attack)||(jump&&['load','land','recover'].includes(s.action))||(attack&&s.age<.32)));
 if(locomote)s.lastGait=m;
 // Continue the existing gait clock while braking into a jump/strike, rather than
 // interpreting a mid-swing run foot as a newly planted walk foot on the first frame.
 let gaitMode=locomote?m:(walking&&s.lastGait==='run'&&s.v>speedWalk[type]*.85?'run':'walk');
 let profile=CONTACT_PROFILES[gaitMode];if(gaitMode==='run'&&type===0)profile={...profile,period:.63};
 let nominal=(gaitMode==='run'?speedRun[type]:speedWalk[type]);
 if(walking)s.phase+=ds/(nominal*profile.period);
 const isAir=jump&&s.action==='air';let supports=updateContacts(a,s,dt,walking?gaitMode:m,walking,profile,isAir);
 let yTarget=restY;
 if(locomote){let gain=clamp(s.v/nominal,0,1),baseline=m==='run'?-.135:-.092;let h=readProfile(profile,s.phase,'height');yTarget=lerp(restY,baseline,gain)+h*gain;let nominalForce=readProfile(profile,s.phase,'force');let vertical=lerp(G,nominalForce,gain);if(m==='run'&&supports===0&&gain>.65){s.vy-=G*dt;s.y+=s.vy*dt;s.force=0}
 else{let reaction=clamp(vertical+95*(yTarget-s.y)-13*s.vy,0,3.8*G);s.force=reaction*s.mass;s.vy+=(reaction-G)*dt;s.y+=s.vy*dt;}
 // bring COM back within reachable leg envelope during transients (contact correction)
 if(s.y<-.255){s.y=-.255;s.vy=Math.max(0,s.vy)}if(s.y>.04&&supports){s.y=.04;s.vy=Math.min(0,s.vy)}
 }else if(jump){
  if(s.action==='load'){spring(s,lerp(restY,-.275,smooth(s.phaseAt/.40)),dt,170,20);s.force=s.mass*G;}
  else if(s.action==='push'){const q=CONTACT_PROFILES.push,idx=Math.min(q.force.length-1,Math.floor(Math.max(0,s.phaseAt-dt*.5)/q.duration*q.force.length)),force=q.force[idx];s.force=force*s.mass;let acc=force-G;s.y+=s.vy*dt+.5*acc*dt*dt;s.vy+=acc*dt;if(s.phaseAt>=q.duration){s.action='air';s.phaseAt=0;s.v=Math.max(s.v,flight?.78:.55);}}else if(s.action==='air'){s.force=0;s.vy-=G*dt;if(flight&&s.phaseAt<1.16){let lift=G*(.65+.45*Math.max(0,Math.sin(s.phaseAt*TAU*1.5)));s.vy+=lift*dt;}s.y+=s.vy*dt;
   if(s.y<=restY&&s.vy<0&&s.phaseAt>.20){s.y=restY;s.impact=clamp(-s.vy*.70,0,2.8);s.action='land';s.phaseAt=0;resetContacts(a,s);}}
  else if(s.action==='land'){let target=restY-.18*Math.sin(Math.PI*clamp(s.phaseAt/.44,0,1));const landing=LANDING_PROFILES[type]||LANDING_PROFILES[3];spring(s,target,dt,landing.k,landing.d);s.force=s.mass*G+Math.max(0,-s.vy)*s.mass*19;}
  else spring(s,restY,dt,135,20);
 }else if(attack){s.force=s.mass*G;let ty=keyTrack(s.age,[[0,restY],[.40,-.20],[.67,-.135],[.85,-.19],[1.47,restY],[2.05,restY]]);spring(s,ty,dt,160,22);if(!s.physics&&s.age>=.69&&s.age-dt<.69){s.impact=1.8;s.force=s.mass*G*2.1}
   for(let i=0;i<a.legs.length;i++){let l=a.legs[i],c=s.contacts[i];let lead=a.legs.length===2?i===1:l.restHip.z>0;
    if(lead&&s.age>.34&&s.age<.79){if(!c.attackStart){c.attackStart=c.anchor.clone();c.attackEnd=footNeutral(a,s,l,.37)}let q=smooth((s.age-.34)/.45);c.target.copy(c.attackStart).lerp(c.attackEnd,q);c.target.y+=.12*Math.sin(Math.PI*q);c.planted=false;}
    else if(c.attackStart){c.anchor.copy(c.attackEnd);c.target.copy(c.anchor);c.attackStart=null;c.planted=true}
    let at=1.06+i*(a.legs.length===4?.20:.31),end=at+(a.legs.length===4?.19:.30);
    if(s.age>=at&&s.age<end){if(!c.recoverStart){c.recoverStart=c.anchor.clone();c.recoverEnd=footNeutral(a,s,l)}let q=clamp((s.age-at)/(end-at),0,1);c.target.copy(c.recoverStart).lerp(c.recoverEnd,smoother(q));c.target.y+=.095*Math.sin(Math.PI*q)**2;c.planted=false;}
    else if(s.age>=end&&c.recoverStart){c.anchor.copy(c.recoverEnd);c.target.copy(c.anchor);c.recoverStart=null;c.recoverEnd=null;c.planted=true;}
   }
 }else{spring(s,restY,dt,140,21);s.force=s.mass*G}
 // Roll over the actual lower support vertices, not a guessed raised foot.
 for(let i=0;i<a.legs.length;i++){const l=a.legs[i],c=s.contacts[i];c.roll=0;if(jump&&s.action==='push'&&c.planted&&l.footSupport?.length){
   const angle=.58*smooth(s.phaseAt/CONTACT_PROFILES.push.duration),co=Math.cos(angle),si=Math.sin(angle);let y=Infinity,z=0;
   for(const [py,pz] of l.footSupport){const h=py*co-pz*si;if(h<y){y=h;z=pz}}
   const sc=a.root.scale.x,shift=(z*(1-co)+l.sole*si)*sc;c.target.x=c.anchor.x+Math.sin(s.yaw)*shift;c.target.z=c.anchor.z+Math.cos(s.yaw)*shift;c.target.y=ground-y*sc;c.roll=angle;
 }}
 poseBody(a,s,m,f,dt);
 if(!isAir&&s.action!=='air'){
  let maxY=Infinity;const sc=a.root.scale.x,invYaw=-s.yaw;
  for(let i=0;i<a.legs.length;i++){let l=a.legs[i],c=s.contacts[i];if(!c.planted)continue;let hip=l.restHip.clone();if(a.body&&a.bodyRest)hip.sub(a.bodyRest).applyQuaternion(a.body.quaternion).add(a.body.position);let hx=s.x+sc*(hip.x*Math.cos(s.yaw)+hip.z*Math.sin(s.yaw)),hz=s.z+sc*(-hip.x*Math.sin(s.yaw)+hip.z*Math.cos(s.yaw)),d=Math.hypot(c.target.x-hx,c.target.z-hz),reach=(l.L1+l.L2-.008)*sc;if(d<reach){let allowed=c.target.y+Math.sqrt(Math.max(0,reach*reach-d*d))-hip.y*sc;maxY=Math.min(maxY,allowed)}}
  if(s.y>maxY){if(jump&&s.action==='push'&&s.phaseAt>.075&&s.vy>0){s.action='air';s.phaseAt=0;s.force=0;s.releaseThisStep=true;}else{s.y=Math.max(-.31,maxY);s.vy=Math.min(s.vy,0);}}
 }
 if(s.physics){s.physics.drive(s,dt,m,previous);
   const actualDistance=Math.hypot(s.x-previous.x,s.z-previous.z);
   if(walking)s.phase=previous.phase+actualDistance/(nominal*profile.period);
   if(previous.action==='air'&&s.action==='land')resetContacts(a,s);
   s.physicalAccel=lerp(s.physicalAccel,clamp((s.v-previous.v)/dt,-12,12),Math.min(1,dt*14));
   const load=s.contacts.filter(c=>c.planted);let total=0;
   for(const c of s.contacts){c.load=c.planted?1/(.18+Math.hypot(c.target.x-s.x,c.target.z-s.z)):0;total+=c.load;}
   for(const c of load)c.load=s.actualReaction*c.load/Math.max(total,1e-9);
 }
 a.root.position.set(s.x,s.y,s.z);a.root.rotation.set(0,s.yaw,0);a.root.updateMatrixWorld(true);
 for(let i=0;i<a.legs.length;i++){
  let l=a.legs[i],c=s.contacts[i];if(a.body&&a.bodyRest){let h=l.restHip.clone().sub(a.bodyRest).applyQuaternion(a.body.quaternion).add(a.body.position);l.hip.position.copy(h)}else l.hip.position.copy(l.restHip);
  let target=c.target;
  if(jump&&s.action==='air'){c.planted=false;let q=clamp(s.phaseAt/.26,0,1),extension=s.vy<0?smooth((s.y-restY)/.32):1,tuck=smooth(q)*extension;let neutral=ground+l.sole*a.root.scale.y;let tuckY=s.y+(l.restHip.y-(l.L1+l.L2)*(.80-.17*tuck))*a.root.scale.y;let y=lerp(neutral,tuckY,extension);target=localPoint(s.x,s.z,s.yaw,l.restHip.x*a.root.scale.x,(l.restHip.z+(i%2?.16:-.12)*tuck)*a.root.scale.z,y);c.target.copy(target);}
  legIK(a,l,target,jump&&s.action==='air'?.23:c.roll||0);
 }
 if(s.physics)s.physics.afterPose(s,m);
 return s
}
