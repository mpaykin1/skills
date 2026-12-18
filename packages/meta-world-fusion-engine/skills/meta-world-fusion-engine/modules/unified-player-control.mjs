// Host profiles use shared world coordinates and metres per second.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export class UnifiedPlayerControl {
 constructor(host){this.host=host;this.velocity=[0,0,0];}
 snapshot(){return [...this.velocity];}
 restore(v){if(v)this.velocity=[...v];}
 update(input,{active,next,weight,dt,position}){
  const a=this.host.profile(active,position),b=next?this.host.profile(next,position):a;
  const t=clamp(weight,0,1),mix=(x,y)=>x+(y-x)*t;
  const x=Number(input.x??0),z=Number(input.z??0);
  if(![x,z,dt,a.speed,b.speed,a.acceleration,b.acceleration].every(Number.isFinite)||dt<0)throw Error('Invalid control profile');
  const n=Math.max(1,Math.hypot(x,z));
  const direction=this.host.toWorld([x/n,0,z/n]);
  if(!Array.isArray(direction)||direction.length!==3||!direction.every(Number.isFinite))throw Error('Invalid world direction');
  const speed=Math.max(0,mix(a.speed,b.speed)),acc=Math.max(0,mix(a.acceleration,b.acceleration));
  const target=[direction[0]*speed,0,direction[2]*speed];
  const delta=target.map((v,i)=>v-this.velocity[i]);const length=Math.hypot(...delta),k=length?Math.min(1,acc*dt/length):0;
  this.velocity=this.velocity.map((v,i)=>v+delta[i]*k);
  // Vertical movement remains under original physics ownership.
  const vertical=this.host.verticalVelocity?.(input,dt)??0;
  if(!Number.isFinite(vertical))throw Error('Invalid vertical velocity');
  return [this.velocity[0],vertical,this.velocity[2]];
 }
}
