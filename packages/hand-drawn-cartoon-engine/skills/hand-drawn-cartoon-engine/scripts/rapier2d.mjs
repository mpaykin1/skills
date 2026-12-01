import { createGrip } from './grip.mjs';
import { twoBoneIK, damp } from './pose.mjs';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const v=(x,y)=>({x,y});
const rot=(p,a)=>v(p.x*Math.cos(a)-p.y*Math.sin(a),p.x*Math.sin(a)+p.y*Math.cos(a));
const add=(a,b)=>v(a.x+b.x,a.y+b.y);
const sub=(a,b)=>v(a.x-b.x,a.y-b.y);
const local=(p,body)=>rot(sub(p,body.translation()),-body.rotation());
const global=(p,body)=>add(body.translation(),rot(p,body.rotation()));
// World coordinates in metres, y up. Physics owns every dynamic transform.
// IK targets motors, never teleports bodies. No extra fictitious force in this world-space model.
export async function createPhysics({gravity=v(0,-9.81),dt=1/120}={}) {
 if(!Number.isFinite(dt)||dt<=0||dt>1/60)throw new RangeError('Fixed physics timestep');
 const {default:R}=await import('@dimforge/rapier2d-compat');
 await R.init();
 const world=new R.World(gravity); world.timestep=dt;
 const bodies=new Map(),joints=new Map(),chains=new Map();
 const events=new R.EventQueue(true), colliderOwners=new Map();
 const grips=new Map();
 let elapsed=0,acc=0,dead=false,contacts=[],gripEvents=[];
 function check(){if(dead)throw new Error('Disposed physics world');}
 function body(id){const b=bodies.get(id);if(!b)throw new Error('Unknown body '+id);return b;}
 function register(id,b){if(bodies.has(id))throw new Error('Duplicate '+id);bodies.set(id,b);return b;}
 function collider(id,b,desc){
  const c=world.createCollider(desc.setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),b);
  colliderOwners.set(c.handle,id);
  return c;
 }
 function cabin(id,{position=v(0,0),angle=0,walls}){
  check(); if(bodies.has(id)||!Array.isArray(walls)||!walls.length)throw new Error('Cabin needs unique id and authored walls');
  const b=register(id,world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(position.x,position.y).setRotation(angle)));
  for(const {x,y,hx,hy,rotation=0} of walls){if(!(hx>0&&hy>0))throw new Error('Invalid wall');collider(id,b,R.ColliderDesc.cuboid(hx,hy).setTranslation(x,y).setRotation(rotation).setFriction(.7).setRestitution(.03));}
  return b;
 }
 function segment(id,{position,angle=0,length,radius,density=1}){
  check();if(bodies.has(id)||!(length>0&&radius>0&&density>0))throw new Error('Invalid segment');
  const b=register(id,world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(position.x,position.y).setRotation(angle).setCcdEnabled(true).setLinearDamping(0).setAngularDamping(0)));
  // Joint endpoints at +/-length/2; capsule axis rotated from +y to +x.
  collider(id,b,R.ColliderDesc.capsule(length/2,radius).setRotation(Math.PI/2).setDensity(density).setFriction(.65).setRestitution(.02));return b;
 }
 function hinge(id,{parent,child,anchorParent,anchorChild,min,max}){
  check();if(joints.has(id)||!(Number.isFinite(min)&&Number.isFinite(max)&&min<=max))throw new Error('Invalid joint');
  const a=body(parent),b=body(child),j=world.createImpulseJoint(R.JointData.revolute(anchorParent,anchorChild),a,b,true);
  j.setLimits(min,max);j.setContactsEnabled(false);
  joints.set(id,{joint:j,parent:a,child:b,min,max,anchorParent,anchorChild,angle:wrap(b.rotation()-a.rotation()),speed:0});return j;
 }
 function chain(id,{upperJoint,lowerJoint,l1,l2,bend=1,maxFlex=Math.PI-.05,minFlex=.03}){
  if(chains.has(id)||!joints.has(upperJoint)||!joints.has(lowerJoint)||!(l1>0&&l2>0))throw new Error('Invalid IK chain');
  const up=joints.get(upperJoint),lo=joints.get(lowerJoint);if(up.child!==lo.parent)throw new Error('Disconnected IK chain');
  chains.set(id,{up,lo,l1,l2,bend,maxFlex,minFlex,target:null});
 }
 function reach(id,target,{frame=null,stiffness=35,damping=8,maxForce=5,omega=14}={}){
  check();const c=chains.get(id);if(!c||!Number.isFinite(target.x)||!Number.isFinite(target.y)||![stiffness,damping,maxForce,omega].every(x=>Number.isFinite(x)&&x>0))throw new Error('Invalid target');
  c.target={point:{...target},frame:frame===null?null:body(frame),stiffness,damping,maxForce,omega};
 }
 function release(id){check();const c=chains.get(id);if(!c)throw new Error('Unknown chain');c.target=null;for(const j of [c.up,c.lo]){j.angle=wrap(j.child.rotation()-j.parent.rotation());j.speed=0;}}
 function motor(j,a,t){const goal=clamp(a,j.min,j.max);const x=damp(j.angle,j.speed,goal,t.omega,dt);j.angle=clamp(x.value,j.min,j.max);j.speed=j.angle===x.value?x.velocity:0;const error=wrap(j.angle-j.child.rotation()+j.parent.rotation());
  const speed=j.child.angvel()-j.parent.angvel();
  const impulse=clamp(t.stiffness*error-t.damping*speed,-t.maxForce,t.maxForce)*dt;
  j.child.applyTorqueImpulse(impulse,true);
  j.parent.applyTorqueImpulse(-impulse,true);}
 function targetMotors(){for(const c of chains.values()){const t=c.target;if(!t)continue;const root=global(c.up.anchorParent,c.up.parent);const goal=t.frame?global(t.point,t.frame):t.point;const p=twoBoneIK(root,goal,c.l1,c.l2,c);motor(c.up,wrap(p.shoulder-c.up.parent.rotation()),t);motor(c.lo,wrap(p.elbow-p.shoulder),t);}}
 function tryGrip(id,{hand,support,tip,contactRadius,stiffness,damping,maxForce,maxStretch}){
  check();
  if(grips.has(id))return true;
  const a=body(hand),b=body(support);
  if(a===b||!a.isDynamic()||!Number.isFinite(contactRadius)||contactRadius<=0||
    !Number.isFinite(tip?.x)||!Number.isFinite(tip?.y))throw new RangeError('Invalid grip bodies or contact radius');
  const endpoint=global(tip,a);
  let verified=false;
  for(let i=0;i<a.numColliders();i++){
   for(let j=0;j<b.numColliders();j++){
    world.contactPair(a.collider(i),b.collider(j),manifold=>{
     for(let k=0;k<manifold.numSolverContacts();k++){
      const offset=sub(manifold.solverContactPoint(k),endpoint);
      if(manifold.solverContactDist(k)<=0&&Math.hypot(offset.x,offset.y)<=contactRadius)verified=true;
     }
    });
   }
  }
  if(!verified)return false;
  grips.set(id,createGrip({hand:a,support:b,tip:{...tip},stiffness,damping,maxForce,maxStretch}));
  gripEvents.push({id,started:true,time:elapsed});
  return true;
 }
 function releaseGrip(id,reason='release'){
  check();
  if(grips.delete(id))gripEvents.push({id,started:false,reason,time:elapsed});
 }
 function stepGrips(){
  for(const [id,grip] of grips){
   const reason=grip.step(dt);
   if(reason)releaseGrip(id,reason);
  }
 }
 function moveCabin(id,position,angle){check();const b=body(id);if(!b.isKinematic())throw new Error('Not a kinematic cabin');b.setNextKinematicTranslation(position);b.setNextKinematicRotation(angle);}
 function snapshot(frame=null){check();const base=frame===null?null:body(frame),out={};for(const [id,b] of bodies){const p=b.translation(),a=b.rotation();out[id]={position:base?local(p,base):{...p},angle:base?wrap(a-base.rotation()):a};}return {time:elapsed,bodies:out};}
 function advance(seconds,beforeStep=()=>{},afterStep=()=>{}){check();if(!Number.isFinite(seconds)||seconds<0)throw new Error('Invalid elapsed time');acc+=Math.min(seconds,.25);while(acc+1e-10>=dt){beforeStep(elapsed+dt,dt);targetMotors();stepGrips();world.step(events);elapsed+=dt;events.drainCollisionEvents((a,b,started)=>{
  contacts.push({a:colliderOwners.get(a),b:colliderOwners.get(b),started,time:elapsed});
 });acc=Math.max(0,acc-dt);afterStep(elapsed,dt);}const result={time:elapsed,alpha:acc/dt,contacts,gripEvents};contacts=[];gripEvents=[];return result;}
 function dispose(){if(!dead){dead=true;events.free();world.free();colliderOwners.clear();bodies.clear();joints.clear();chains.clear();grips.clear();}}
 return {cabin,segment,hinge,chain,reach,release,tryGrip,releaseGrip,isGripping:id=>grips.has(id),moveCabin,snapshot,advance,dispose};
}
