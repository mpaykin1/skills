import { createPhysics } from './rapier2d.mjs';

// The drawing uses y down. The simulation uses metres and y up.
const scale = 44;
const point = (x, y) => ({ x: x / scale, y: -y / scale });
const physics = await createPhysics({ gravity: point(0, 0) });
const walls = [
 [-34, -5, 3, 53], [34, -5, 3, 53], [0, -60, 36, 3], [0, 47, 36, 3],
].map(([x,y,hx,hy]) => ({...point(x,y), hx:hx/scale, hy:hy/scale}));
const cabin = physics.cabin('cabin', {walls});

function link(id, a, b, radius, density) {
 const angle = Math.atan2(a[1] - b[1], b[0] - a[0]);
 const length = Math.hypot(b[0] - a[0], b[1] - a[1]) / scale;
 physics.segment(id, {
  position: point((a[0] + b[0]) / 2, (a[1] + b[1]) / 2),
  angle, length, radius:radius/scale, density,
 });
 return length;
}
const hip = [0, 15], shoulder = [0, -10];
const spine = link('torso', hip, shoulder, 3, 5);
physics.segment('head', {position:point(0,-22),angle:Math.PI/2,length:.8/scale,radius:9.5/scale,density:2});
physics.hinge('neck', {
 parent:'torso',child:'head',anchorParent:{x:spine/2,y:0},
 anchorChild:{x:-12/scale,y:0},min:-.18,max:.18,
});
const limbs = [
 {id:'leftArm', root:shoulder, joint:[-11,-4], end:[-15,7], bend:1, arm:true},
 {id:'rightArm',root:shoulder, joint:[11,-4], end:[15,7], bend:-1, arm:true},
 {id:'leftLeg', root:hip, joint:[-9,24], end:[-7,36], bend:1},
 {id:'rightLeg',root:hip, joint:[9,24], end:[7,36], bend:-1},
];
for (const limb of limbs) {
 const {id,root,joint,end,bend,arm} = limb;
 const l1 = link(id+'Upper', root, joint, 1.3, 2);
 const l2 = link(id+'Lower', joint, end, 1.3, 2);
 Object.assign(limb, {l1,l2});
 const upperJoint = id+'Root', lowerJoint = id+'Bend';
 physics.hinge(upperJoint, {
  parent:'torso', child:id+'Upper', anchorParent:{x:(arm?1:-1)*spine/2,y:0},
  anchorChild:{x:-l1/2,y:0}, min:arm?-3:-3.12, max:arm?3:3.12,
 });
 physics.hinge(lowerJoint, {
  parent:id+'Upper', child:id+'Lower', anchorParent:{x:l1/2,y:0},
  anchorChild:{x:-l2/2,y:0}, min:bend<0?-2.6:0, max:bend<0?0:2.6,
 });
 physics.chain(id,{upperJoint,lowerJoint,l1,l2,bend,maxFlex:2.6});
}
physics.cabin('handrail', {walls:[
 {...point(24,5),hx:1.4/scale,hy:8/scale},
]});
const grippingArm = limbs[1];
let attempted=false;
let gripStarts=0;
let gripEnds=0;
let lastGripEnd=null;
let contacts=0;
let activeSeconds=0;
let previousVelocity = cabin.linvel();
let cabinAcceleration = {x:0,y:0};
let peakCabinG = 0;

function sampleCabin(_time, dt) {
 const velocity = cabin.linvel();
 cabinAcceleration = {
  x:(velocity.x-previousVelocity.x)/dt,
  y:(velocity.y-previousVelocity.y)/dt,
 };
 previousVelocity = velocity;
 peakCabinG = Math.max(peakCabinG, Math.hypot(cabinAcceleration.x,cabinAcceleration.y)/9.80665);
}
export function advanceCabin(seconds) {
 const clock=physics.advance(seconds,(t)=>{
  const phase=t%16;
  // The capsule alternates coasting and smooth acceleration. Ramp starts and ends at zero velocity.
  const q=Math.min(1,Math.max(0,(phase-3)/9));
  const motion=Math.sin(Math.PI*q)**4;
  const cabinPosition=point(16*motion,-25*motion), angle=.16*motion;
  physics.moveCabin('cabin',cabinPosition,angle);
  physics.moveCabin('handrail',cabinPosition,angle);
  const seeking=phase>=.5&&phase<5.5;
  if(phase<.5)attempted=false;
  let held=physics.isGripping('rail');
  if(!seeking&&held){
   physics.releaseGrip('rail');
   held=false;
  }
  if(seeking&&!attempted){
   held=physics.tryGrip('rail',{
    hand:'rightArmLower',support:'handrail',tip:{x:grippingArm.l2/2,y:0},
    contactRadius:3/scale,stiffness:40,damping:1.8,maxForce:4,maxStretch:4/scale,
   });
   if(held){
    attempted=true;
    physics.release('rightArm');
   }
  }
  for (const {id,bend,arm} of limbs) {
   if(id==='rightArm'&&held)continue;
   const target=id==='rightArm'&&seeking?point(24,5):arm?point(-bend*(18+3*Math.sin(t*1.2)),3+5*Math.cos(t)):point(-bend*13,39+3*Math.sin(t+bend));
   physics.reach(id,target,{frame:'cabin',stiffness:.5,damping:.02,maxForce:.08});
  }
 },sampleCabin);
 for(const event of clock.gripEvents){
  if(event.started)gripStarts++;
  else{
   gripEnds++;
   lastGripEnd=event.reason;
  }
 }
 contacts+=clock.contacts.filter(e=>e.started&&(e.a==='cabin'||e.b==='cabin')).length;
 activeSeconds=clock.time;
}
function end(body, distance) {
 return {x:scale*(body.position.x+distance*Math.cos(body.angle)),
         y:-scale*(body.position.y+distance*Math.sin(body.angle))};
}
const xy=p=>`${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
export function drawPassenger() {
 const {bodies}=physics.snapshot('cabin');
 const torso=bodies.torso;
 const position=cabin.translation();
 const motion={
  x:position.x*scale,
  y:-position.y*scale,
  angle:-cabin.rotation(),
  acceleration:cabinAcceleration,
  peakG:peakCabinG,
 };
 const head=end(bodies.head,0);
 const top=end(torso,spine/2), bottom=end(torso,-spine/2);
 const paths=limbs.map(({id,l1,l2})=>{
  const a=bodies[id+'Upper'], b=bodies[id+'Lower'];
  return `M${xy(end(a,-l1/2))}L${xy(end(a,l1/2))}L${xy(end(b,l2/2))}`;
 });
 return {head,top,bottom,headAngle:90-bodies.head.angle*180/Math.PI,arms:paths.slice(0,2).join(' '),
         legs:paths.slice(2).join(' '),paths,contacts,grip:{held:physics.isGripping('rail'),starts:gripStarts,ends:gripEnds,lastEnd:lastGripEnd},time:activeSeconds,cabin:motion};
}
