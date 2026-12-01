// A compliant two-body grip with a finite load and unchanged attachment velocity.
// Anchors are body-local. All distances are metres, force is newtons.
const rotate = ({x, y}, angle) => ({
 x:x*Math.cos(angle)-y*Math.sin(angle),
 y:x*Math.sin(angle)+y*Math.cos(angle),
});
const delta = (a,b) => ({x:a.x-b.x,y:a.y-b.y});
const worldPoint = (body, anchor) => {
 const offset = rotate(anchor,body.rotation());
 const p = body.translation();
 return {x:p.x+offset.x,y:p.y+offset.y};
};

export function createGrip({hand, support, tip, stiffness, damping, maxForce, maxStretch}) {
 if (![stiffness,damping,maxForce,maxStretch].every(x=>Number.isFinite(x)&&x>0)) {
  throw new RangeError('Invalid grip parameters');
 }
 // Preserve the hand position at attachment, including the tip-to-surface offset.
 const supportAnchor = rotate(delta(worldPoint(hand,tip),support.translation()),-support.rotation());
 return {
  step(dt) {
   const a=worldPoint(hand,tip), b=worldPoint(support,supportAnchor);
   const error=delta(b,a);
   if (Math.hypot(error.x,error.y)>maxStretch) return 'stretch';
   const speed=delta(support.velocityAtPoint(b),hand.velocityAtPoint(a));
   const force={x:stiffness*error.x+damping*speed.x,y:stiffness*error.y+damping*speed.y};
   if (Math.hypot(force.x,force.y)>maxForce) return 'load';
   const impulse={x:force.x*dt,y:force.y*dt};
   hand.applyImpulseAtPoint(impulse,a,true);
   if (support.isDynamic()) support.applyImpulseAtPoint({x:-impulse.x,y:-impulse.y},b,true);
   return null;
  },
 };
}
