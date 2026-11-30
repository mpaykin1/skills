// Rapier 0.21.0 adapter. Host owns World.step and one fixed simulation tick.
// All dimensions, contacts and motion limits come from a reviewed feline rig.
const require=(v,m)=>{if(!v)throw Error(m);};
const finite=(v)=>typeof v==='number'&&Number.isFinite(v);
const vec=(v)=>Array.isArray(v)&&v.length===3&&v.every(finite);
const xyz=(v)=>({x:v[0],y:v[1],z:v[2]});
const positive=(v)=>finite(v)&&v>0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const len=(x,z)=>Math.hypot(x,z);
const PAWS=['front_left','front_right','hind_left','hind_right'];
function rotate(q,v){const {x,y,z,w}=q;const [a,b,c]=v;const i=2*(y*c-z*b),j=2*(z*a-x*c),k=2*(x*b-y*a);return {x:a+w*i+y*k-z*j,y:b+w*j+z*i-x*k,z:c+w*k+x*j-y*i};}
export function validateFelinePhysics(r){
 require(r?.schema==='dawn-feline-rapier-v1'&&r.geometryReviewed===true&&r.limitsReviewed===true&&r.rootLocalReviewed===true,'reviewed rig/physics mapping required');
 require(typeof r.assetId==='string'&&r.assetId.length&&/^[a-f0-9]{64}$/.test(r.rigSha256)&&[60,120].includes(r.hz),'rig identity or tick rate');
 require(vec(r.spawn)&&positive(r.massKg)&&r.massKg<=30&&Array.isArray(r.parts)&&r.parts.length>=2&&r.parts.length<=12,'compound body');
 for(const p of r.parts){require(vec(p.center)&&positive(p.densityWeight)&&['ball','cuboid','capsule'].includes(p.kind),'part');require(p.kind==='cuboid'?vec(p.half)&&p.half.every(positive):positive(p.radius)&&(p.kind!=='capsule'||positive(p.halfHeight)),'shape dimensions');if(p.rotation)require(Array.isArray(p.rotation)&&p.rotation.length===4&&p.rotation.every(finite)&&Math.abs(Math.hypot(...p.rotation)-1)<1e-5,'shape rotation');}
 require(Array.isArray(r.supportProbes)&&r.supportProbes.length>=2&&r.supportProbes.length<=8&&r.supportProbes.every(vec),'reviewed hull support probes');
 for(const k of ['supportGapM','maxSpeedMps','maxAccelMps2','maxBrakeMps2','maxYawRateRadS','maxYawAccelRadS2','jumpSpeedMps','stopSpeedMps'])require(positive(r[k]),k);
 require(r.supportGapM<=.03&&r.stopSpeedMps<r.maxSpeedMps&&finite(r.minSupportNormalY)&&r.minSupportNormalY>=.7&&r.minSupportNormalY<=1,'support policy');
 require(finite(r.friction)&&r.friction>=0&&r.friction<=2&&Number.isInteger(r.crouchTicks)&&r.crouchTicks>=1&&r.crouchTicks<=r.hz&&Number.isInteger(r.landTicks)&&r.landTicks>=1&&r.landTicks<=r.hz,'jump/contact policy');
 require(r.gaits&&['walk','trot','gallop'].every(k=>positive(r.gaits[k]?.strideM)&&positive(r.gaits[k]?.durationS)),'measured gait data');
 require(positive(r.gaitHysteresisMps)&&r.gaitHysteresisMps<r.stopSpeedMps&&positive(r.trotAtMps)&&r.trotAtMps>r.stopSpeedMps&&r.gallopAtMps>r.trotAtMps&&r.gallopAtMps<=r.maxSpeedMps,'reviewed gait thresholds');
 return r;
}
// Static box surface and visual mesh must use this same authored geometry and pose.
export function addFelineBox(R,world,box){
 require(box?.geometryReviewed===true&&typeof box.id==='string'&&box.id&&vec(box.center)&&vec(box.half)&&box.half.every(positive),'reviewed box dimensions required');
 const q=box.rotation??[0,0,0,1];require(q.length===4&&q.every(finite)&&Math.abs(Math.hypot(...q)-1)<1e-6,'box rotation');
 const rotation={x:q[0],y:q[1],z:q[2],w:q[3]};
 const body=world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(...box.center).setRotation(rotation));
 const collider=world.createCollider(R.ColliderDesc.cuboid(...box.half),body);
 return {id:box.id,body,collider,center:[...box.center],half:[...box.half],rotation:{...rotation}};
}
export function createFelineRapier(R,world,recipe,boxes){
 const r=validateFelinePhysics(recipe),dt=1/r.hz;require(R?.RigidBodyDesc&&R?.ColliderDesc&&R?.Ray&&world?.createRigidBody&&world?.castRayAndGetNormal&&world?.contactPair,'real initialized Rapier required');
 require(Math.abs(world.timestep-dt)<1e-8&&world.gravity&&Math.abs(world.gravity.x)<1e-8&&Math.abs(world.gravity.z)<1e-8&&Math.abs(world.gravity.y+9.81)<1e-6,'one fixed SI physics world required');
 require(Array.isArray(boxes)&&boxes.length&&new Set(boxes.map(b=>b.id)).size===boxes.length,'unique static supports required');
 const supportMap=new Map(boxes.map(b=>[b.collider.handle,b]));
 const body=world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(...r.spawn).setCcdEnabled(true).setCanSleep(false).enabledRotations(false,true,false));
 const parts=r.parts.map(p=>{
  const d=p.kind==='ball'?R.ColliderDesc.ball(p.radius):p.kind==='cuboid'?R.ColliderDesc.cuboid(...p.half):R.ColliderDesc.capsule(p.halfHeight,p.radius);
  d.setTranslation(...p.center).setFriction(r.friction).setRestitution(0).setMass(r.massKg*p.densityWeight/r.parts.reduce((s,x)=>s+x.densityWeight,0));
  if(p.rotation)d.setRotation({x:p.rotation[0],y:p.rotation[1],z:p.rotation[2],w:p.rotation[3]});return world.createCollider(d,body);
 });
 let prior=null,pending=null,simTick=-1,stage='ground',stageTick=0,phase=0,gait='idle',lastSpeed=0,lastCommand=[0,0],lastAccel=[0,0],profile=null,jumpHeld=false,disposed=false;
 const ray=(point,gap)=>world.castRayAndGetNormal(new R.Ray(point,{x:0,y:-1,z:0}),gap,true,undefined,undefined,undefined,body,c=>supportMap.has(c.handle));
 function support(){const p=body.translation(),q=body.rotation();for(const probe of r.supportProbes){const v=rotate(q,probe);const hit=ray({x:p.x+v.x,y:p.y+v.y+r.supportGapM,z:p.z+v.z},2*r.supportGapM);if(!hit||hit.normal.y<r.minSupportNormalY)continue;let contact=false;for(const c of parts)world.contactPair(c,hit.collider,m=>{if(m.numSolverContacts()>0)contact=true;});if(contact)return supportMap.get(hit.collider.handle).id;}return null;}
 function snapshot(){const p=body.translation(),q=body.rotation(),v=body.linvel();require([p.x,p.y,p.z,q.x,q.y,q.z,q.w,v.x,v.y,v.z].every(finite),'nonfinite physics');return {position:{...p},rotation:{...q},velocity:{...v},supportId:support()};}
 function cancel(){profile?.cancel();profile=null;}
 function preStep(tick,input={}){
  require(!disposed&&!pending&&Number.isSafeInteger(tick)&&tick===simTick+1&&Math.abs(world.timestep-dt)<1e-8,'one sequential pre/post per host step');
  require(finite(input.speedMps)&&input.speedMps>=0&&finite(input.yawRateRadS)&&typeof input.jump==='boolean','explicit user input');
  const s=snapshot(),grounded=s.supportId!==null;const press=input.jump&&!jumpHeld;jumpHeld=input.jump;const events=[];
  if(input.interrupted)cancel();
  if(stage==='ground'&&!grounded&&simTick>=0){stage='flight';stageTick=tick;cancel();events.push('fall');}
  if(stage==='ground'&&grounded&&press){stage='crouch';stageTick=tick;cancel();events.push('crouch');}
  if(stage==='crouch'&&!grounded){stage='flight';stageTick=tick;cancel();events.push('fall');}
  if(stage==='crouch'&&grounded&&tick-stageTick>=r.crouchTicks){body.applyImpulse({x:0,y:body.mass()*Math.max(0,r.jumpSpeedMps-s.velocity.y),z:0},true);stage='flight';stageTick=tick;events.push('takeoff');cancel();}
  if(stage==='land'&&!grounded){stage='flight';stageTick=tick;events.push('fall');}
  if(stage==='land'&&tick-stageTick>=r.landTicks){stage=grounded?'ground':'flight';stageTick=tick;}
  if(stage==='ground'&&grounded){
   let cmd=[clamp(input.speedMps,0,r.maxSpeedMps),clamp(input.yawRateRadS,-r.maxYawRateRadS,r.maxYawRateRadS)];
   if(profile){const x=profile.step({grounded,currentIntent:lastCommand,currentAcceleration:lastAccel,simTick:tick,interrupted:!!input.interrupted});if(x){cmd=[clamp(x.desiredSpeedMps,0,r.maxSpeedMps),clamp(x.desiredYawRateRadS,-r.maxYawRateRadS,r.maxYawRateRadS)];if(x.finished)profile=null;}else cancel();}
   lastAccel=cmd.map((v,i)=>(v-lastCommand[i])/dt);lastCommand=cmd;
   const f=rotate(s.rotation,[0,0,1]);const target={x:f.x*cmd[0],z:f.z*cmd[0]};let dx=target.x-s.velocity.x,dz=target.z-s.velocity.z;
   const cap=(cmd[0]<len(s.velocity.x,s.velocity.z)?r.maxBrakeMps2:r.maxAccelMps2)*dt,mag=len(dx,dz);if(mag>cap){dx*=cap/mag;dz*=cap/mag;}body.applyImpulse({x:body.mass()*dx,y:0,z:body.mass()*dz},true);
   const w=body.angvel();body.setAngvel({x:0,y:w.y+clamp(cmd[1]-w.y,-r.maxYawAccelRadS2*dt,r.maxYawAccelRadS2*dt),z:0},true);
  }else {cancel();lastCommand=[0,0];lastAccel=[0,0];}
  pending={tick,s,events,stage};
 }
 function postStep(tick){require(pending&&pending.tick===tick&&!disposed,'matching post step required');const s=snapshot(),p=pending;pending=null;simTick=tick;
  const events=p.events.map(kind=>({id:`${r.assetId}:${tick}:${kind}`,kind,tick}));const grounded=s.supportId!==null;
  // A positive takeoff velocity must never be mistaken for immediate landing on stale manifolds.
  if(stage==='flight'&&tick>stageTick&&grounded&&s.velocity.y<=.05){stage='land';stageTick=tick;cancel();events.push({id:`${r.assetId}:${tick}:land`,kind:'land',tick,supportId:s.supportId});}
  if(stage==='ground'&&!grounded){stage='flight';stageTick=tick;cancel();events.push({id:`${r.assetId}:${tick}:fall`,kind:'fall',tick});}
  const dx=s.position.x-p.s.position.x,dz=s.position.z-p.s.position.z;const distance=grounded&&p.s.supportId!==null&&p.stage==='ground'&&stage==='ground'?len(dx,dz):0;lastSpeed=distance/dt;
  if(stage==='ground'){const h=r.gaitHysteresisMps;const next=lastSpeed<(r.stopSpeedMps+(gait==='idle'?h:-h))?'idle':lastSpeed>=(r.gallopAtMps+(gait==='gallop'?-h:h))?'gallop':lastSpeed>=(r.trotAtMps+(['trot','gallop'].includes(gait)?-h:h))?'trot':'walk';if(next!==gait){events.push({id:`${r.assetId}:${tick}:gait`,kind:'gait',from:gait,to:next,tick});gait=next;}if(gait!=='idle')phase=(phase+distance/r.gaits[gait].strideM)%1;}
  else if(stage==='flight'||stage==='land')gait='idle';
  prior={tick,stage,gait,phase,stageElapsedS:(tick-stageTick)*dt,actualGroundDistanceM:distance,actualGroundSpeedMps:lastSpeed,...s,events};return prior;
 }
 // This samples actual displayed paw markers supplied by host AFTER its single resolved pose.
 // It reports proximity to a physical box surface, not proof of force or actual foot IK.
 function probePaws(markers){require(prior&&markers&&PAWS.every(k=>vec(markers[k])),'four actual displayed world paw markers');return Object.fromEntries(PAWS.map(k=>{const p=markers[k],hit=ray({x:p[0],y:p[1]+r.supportGapM,z:p[2]},2*r.supportGapM);return [k,hit&&hit.normal.y>=r.minSupportNormalY?{supportId:supportMap.get(hit.collider.handle).id,gapM:hit.timeOfImpact-r.supportGapM}:null];}));}
 return {body,colliders:parts,preStep,postStep,probePaws,setIntentProfile(p){require(!pending&&p&&typeof p.step==='function'&&typeof p.cancel==='function','verified profile at tick boundary');cancel();profile=p;},cancelIntent:cancel,get snapshot(){return prior;},dispose(){require(!pending,'dispose at tick boundary');cancel();disposed=true;world.removeRigidBody(body);}};
}
