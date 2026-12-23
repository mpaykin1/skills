// Call after each fixed Rapier step. Anchors are body-local, units SI.
export class BreakableLinks {
 constructor(world){this.world=world;this.links=new Map();}
 add(id,joint,a,b,anchorA,anchorB,{stiffness=80000,damping=200,yieldForce=1200,breakForce=3000,fatigueSeconds=2}={}){
 if(this.links.has(id)||!(breakForce>yieldForce&&yieldForce>0&&fatigueSeconds>0))throw Error('Invalid link');
 this.links.set(id,{joint,a,b,anchorA,anchorB,stiffness,damping,yieldForce,breakForce,fatigueSeconds,damage:0,previous:null});}
 point(body,p){const q=body.rotation(),t=body.translation();const u=[q.x,q.y,q.z],v=[p.x,p.y,p.z];const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];const c=cross(u,v),d=cross(u,c);return v.map((x,i)=>x+2*(q.w*c[i]+d[i])+[t.x,t.y,t.z][i]);}
 step(dt,readForce){if(!(dt>0&&Number.isFinite(dt)))throw Error('Invalid timestep');const broken=[];for(const [id,l] of this.links){const a=this.point(l.a,l.anchorA),b=this.point(l.b,l.anchorB),distance=Math.hypot(...a.map((x,i)=>x-b[i]));const speed=l.previous===null?0:(distance-l.previous)/dt;l.previous=distance;const force=readForce?Math.abs(readForce(l,dt)):Math.max(0,l.stiffness*distance+l.damping*speed);if(!Number.isFinite(force))continue;l.damage+=dt/l.fatigueSeconds*Math.max(0,(force-l.yieldForce)/(l.breakForce-l.yieldForce));if(force>=l.breakForce||l.damage>=1){this.world.removeImpulseJoint(l.joint,true);l.a.wakeUp();l.b.wakeUp();this.links.delete(id);broken.push({id,force,a,b});}}return broken;}
}
// Visual plastic bending; persistent offset is caller-owned, updated in fixed steps.
export function bendRebar(state,force,dt,{yieldForce=500,compliance=.00002,maxOffset=.4}={}){const magnitude=Math.hypot(...force);if(magnitude>yieldForce&&dt>0){const delta=(magnitude-yieldForce)*compliance*dt;state.offset=state.offset.map((x,i)=>x+force[i]/magnitude*delta);const n=Math.hypot(...state.offset);if(n>maxOffset)state.offset=state.offset.map(x=>x*maxOffset/n);}return state.offset;}
