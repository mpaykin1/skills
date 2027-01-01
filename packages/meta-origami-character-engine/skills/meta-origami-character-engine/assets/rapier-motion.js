import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), ground=-.048, G=9.81;
const clamp=THREE.MathUtils.clamp, groups=(a,b)=>(a<<16)|b;
export async function initRigidPhysics(){await RAPIER.init();return RAPIER.version()}
export function strikePoint(a){
 a.root.updateMatrixWorld(true);
 let blade=a.root.getObjectByName('folded sword blade');
 if(blade)return blade.localToWorld(V(0,-.59,.025));
 const wrist=a.arms?.find(x=>x.s===1)?.wrist;
 if(wrist)return wrist.localToWorld(V(0,-.045,.035));
 const h=a.head||a.body;return h.localToWorld(V(0,0,a.type===2?.25:.47));
}
// Root motion is driven by bounded forces/impulses, never a second rendered transform.
export class PaperPhysics {
 constructor(a,s,scene,material){
  this.a=a;this.scene=scene;this.world=new RAPIER.World({x:0,y:-G,z:0});this.world.timestep=1/120;
  this.world.numSolverIterations=8;
  const w=this.world;
  w.createCollider(RAPIER.ColliderDesc.cuboid(30,.15,30).setTranslation(0,ground-.15,0).setFriction(.85).setRestitution(.04).setCollisionGroups(groups(1,2|4)));
  this.root=w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(s.x,s.y,s.z).lockRotations().setAdditionalMass(s.mass).setCcdEnabled(true).setCanSleep(false));
  // Safety hull catches a fall; individual stance forces are supplied by planned support contacts and IK.
  w.createCollider(RAPIER.ColliderDesc.ball(.24).setTranslation(0,.52,0).setDensity(0).setFriction(.85).setRestitution(.01).setCollisionGroups(groups(2,1)),this.root);
  this.target=w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0,-20,0).setCcdEnabled(true).setAngularDamping(.55).setLinearDamping(.18));
  this.proxy=w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0,-20,0).setGravityScale(0).lockRotations().setCcdEnabled(true).setCanSleep(false).setLinearDamping(.12));
  this.hitCollider=w.createCollider(RAPIER.ColliderDesc.ball(.16).setMass(s.mass*[.11,.13,.095,.12][a.type]||8).setCollisionGroups(0).setFriction(.6).setRestitution(.04),this.proxy);
  this.targetCollider=null;this.extraColliders=[];
  this.targetMaterial=material.clone();this.targetMaterial.side=THREE.FrontSide;this.targetMaterial.vertexColors=false;this.targetMaterial.color.set('#f3e7cf');
  this.targetMesh=new THREE.Group();this.targetMesh.visible=false;
  this.cap=new THREE.Mesh(new THREE.IcosahedronGeometry(.25,0),this.targetMaterial);
  this.stem=new THREE.Mesh(new THREE.CylinderGeometry(.065,.095,1,5),this.targetMaterial);
  this.base=new THREE.Mesh(new THREE.CylinderGeometry(.15,.23,.13,5),this.targetMaterial);
  for(let part of [this.cap,this.stem,this.base]){part.castShadow=part.receiveShadow=true;this.targetMesh.add(part)}
  scene?.add(this.targetMesh);this.target.setEnabled(false);this.proxyActive=false;this.hit=false;this.active=false;this.lastMode='idle';this.lastAge=0;this.localStrike=V(0,.8,1);this.strikeGoal=V();this.strikeVelocity=V();this.strikeMass=s.mass*([.11,.13,.095,.12][a.type]||.12);this.proxy.setEnabled(false);this.hits=0;
 }
 setStrike(local){this.localStrike.copy(local)}
 begin(s){
  if(this.targetCollider)this.world.removeCollider(this.targetCollider,true);for(let c of this.extraColliders)this.world.removeCollider(c,true);this.extraColliders=[];
  let p=this.localStrike.clone().applyAxisAngle(V(0,1,0),s.yaw);p.x+=s.x;p.z+=s.z;
  let h=clamp(p.y-ground,.28,1.9),mass=this.a.type===1?24:15;
  this.targetCollider=this.world.createCollider(RAPIER.ColliderDesc.ball(.25).setMass(mass*.30).setFriction(.72).setRestitution(.10).setCollisionGroups(groups(4,1|8)),this.target);
  this.extraColliders.push(this.world.createCollider(RAPIER.ColliderDesc.cylinder(.065,.23).setTranslation(0,-h+.065,0).setMass(mass*.55).setFriction(.72).setCollisionGroups(groups(4,1)),this.target));
  if(h>.30)this.extraColliders.push(this.world.createCollider(RAPIER.ColliderDesc.cylinder((h-.13)*.5,.08).setTranslation(0,-(h-.13)*.5,0).setMass(mass*.15).setCollisionGroups(groups(4,1)),this.target));
  this.target.setEnabled(true);this.target.setTranslation({x:p.x,y:ground+h+.008,z:p.z},true);this.target.setRotation({x:0,y:0,z:0,w:1},true);this.target.setLinvel({x:0,y:0,z:0},true);this.target.setAngvel({x:0,y:0,z:0},true);
  this.base.position.y=-h+.065;this.stem.scale.y=Math.max(.08,h-.10);this.stem.position.y=-h*.5+.065;this.targetMesh.visible=true;this.hit=false;this.active=true;this.hits=0;
 }
 // Integrate the actual mass under gravity plus desired contact force bounded by finite traction.
 drive(s,dt,mode,previous){
  let body=this.root,vel=body.linvel(),pos=body.translation(),mass=s.mass,air=(s.action==='air'&&(mode==='jump'||mode==='fly'))||(mode==='run'&&!s.contacts.some(c=>c.planted));
  if(this.scene&&mode==='attack'&&(this.lastMode!=='attack'||s.age+dt<this.lastAge))this.begin(previous);
  if(mode!=='attack'){if(this.active){this.target.setEnabled(false);this.targetMesh.visible=false;this.active=false;}this.hitCollider.setCollisionGroups(0);this.proxyActive=false;this.proxy.setEnabled(false);}
  this.lastMode=mode;this.lastAge=s.age;
  // The planner predicts next COM and support window; the physical body owns the actual translation.
  let wantX=(s.x-pos.x)/dt,wantZ=(s.z-pos.z)/dt,wantY=s.vy+clamp((s.y-pos.y-s.vy*dt)/dt,-.45,.45);
  if(s.action==='push'||(s.action==='air'&&previous.action==='push'))wantY=s.vy;
  const supported=s.contacts.filter(c=>c.planted).length;
  const availableNormal=Math.max(0,s.force||0);
  let dvx=wantX-vel.x,dvz=wantZ-vel.z,cap=air?(mode==='fly'?2.0:0):supported?Math.min(9.6,availableNormal/mass*(this.a.isClay?.95:.72)):0,dvl=Math.hypot(dvx,dvz);
  let h=Math.min(1,cap*dt/Math.max(dvl,1e-8));let dvy=clamp(wantY-vel.y+G*dt,-15*dt,45*dt);
  // Airborne jump is ballistic; push-off transition keeps the native contact impulse.
  if(air&&s.action==='air'&&mode==='jump'&&previous.action==='air')dvy=0;
  if(!supported&&mode!=='fly'&&s.action!=='push'&&previous.action!=='push')dvy=0;
  if((mode==='run'&&air)||s.releaseThisStep)dvy=0;
  body.applyImpulse({x:mass*dvx*h,y:mass*dvy,z:mass*dvz*h},true);
  s.actualReaction=mass*Math.max(0,dvy/dt);
  // Dynamic effective-mass strike body, with finite servo effort, not an infinite-mass kinematic bat.
  if(this.proxyActive&&this.active&&!this.hit){const p=this.proxy.translation(),v=this.proxy.linvel();
   const wanted=this.strikeGoal.clone().sub(V(p.x,p.y,p.z)).multiplyScalar(38).addScaledVector(this.strikeVelocity,.74).clampLength(0,12);
   const change=wanted.sub(V(v.x,v.y,v.z)).clampLength(0,135*dt);
   this.proxy.applyImpulse({x:change.x*this.strikeMass,y:change.y*this.strikeMass,z:change.z*this.strikeMass},true);
  }
  this.world.timestep=dt;this.world.step();
  let p=body.translation(),v=body.linvel();
  s.x=p.x;s.y=p.y;s.z=p.z;s.vy=v.y;s.v=Math.max(0,v.x*Math.sin(s.yaw)+v.z*Math.cos(s.yaw));
  if(this.active){
   let p=this.target.translation(),q=this.target.rotation();this.targetMesh.position.set(p.x,p.y,p.z);this.targetMesh.quaternion.set(q.x,q.y,q.z,q.w);
   if(!this.hit){let impulse=0;this.world.contactPair(this.hitCollider,this.targetCollider,m=>{for(let i=0;i<m.numContacts();i++)impulse+=Math.abs(m.contactImpulse(i))});if(impulse>.08){this.hit=true;this.hits++;s.impact=clamp(impulse/7,.6,3.2);s.hitImpulse=impulse;s.hitPosition={x:p.x,y:p.y,z:p.z};s.recoilTime=.26;const tv=this.target.linvel(),length=Math.hypot(tv.x,tv.z);if(length>.01){const recoil=Math.min(impulse*.72,mass*.92);body.applyImpulse({x:-tv.x/length*recoil,y:0,z:-tv.z/length*recoil},true);}this.hitCollider.setCollisionGroups(0);}}
  }
 }
 afterPose(s,mode){
  // Match the swept attack collider to the rendered striking organ, only during the live strike.
  const active=this.active&&mode==='attack'&&s.age>.48&&s.age<.89&&!this.hit;
  if(active){let p=strikePoint(this.a);if(!Number.isFinite(p.x+p.y+p.z))return;let t={x:p.x,y:p.y,z:p.z};if(!this.proxyActive){this.proxy.setEnabled(true);this.proxy.setTranslation(t,true);this.proxy.setLinvel({x:0,y:0,z:0},true);this.strikeGoal.copy(p);this.strikeVelocity.set(0,0,0);this.hitCollider.setCollisionGroups(groups(8,4));this.proxyActive=true;}else{this.strikeVelocity.copy(p).sub(this.strikeGoal).multiplyScalar(120).clampLength(0,14);this.strikeGoal.copy(p)}}else{this.hitCollider.setCollisionGroups(0);this.proxyActive=false;this.proxy.setEnabled(false);}

 }
 dispose(){this.scene?.remove(this.targetMesh);this.targetMesh.traverse(o=>o.geometry?.dispose());this.targetMaterial.dispose();this.world.free()}
}
