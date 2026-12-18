// Physics adapter: ready(position), sweep(position, delta), safe(position).
// sweep returns {position, normal?}; position is the last unobstructed capsule center.
const finite=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const scale=(a,s)=>a.map(x=>x*s);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
export class CollisionContinuity {
 constructor(adapter,initial,{step=1/120,maxSteps=32}={}){
  if(!finite(initial)||!Number.isFinite(step)||step<=0||!Number.isInteger(maxSteps)||maxSteps<1||!adapter.ready(initial)||!adapter.safe(initial))throw Error('Invalid initial collision state');
  Object.assign(this,{adapter,position:[...initial],lastSafe:[...initial],step,maxSteps});
 }
 move(velocity,dt){
  if(!finite(velocity)||!Number.isFinite(dt)||dt<0)throw Error('Invalid motion');
  let v=[...velocity],remaining=dt,blocked=false;
  for(let i=0;i<this.maxSteps&&remaining>1e-9;i++){
   const h=Math.min(this.step,remaining),delta=scale(v,h),goal=add(this.position,delta);
   if(!this.adapter.ready(goal)){blocked=true;break;}
   const hit=this.adapter.sweep([...this.position],delta);
   if(!finite(hit?.position)||!this.adapter.ready(hit.position)||!this.adapter.safe(hit.position)){blocked=true;break;}
   this.position=[...hit.position];this.lastSafe=[...this.position];remaining-=h;
   if(finite(hit.normal)){const l=Math.hypot(...hit.normal);if(l>1e-9){const n=scale(hit.normal,1/l),d=dot(v,n);if(d<0)v=add(v,scale(n,-d));}}
  }
  return {position:[...this.position],velocity:v,blocked,remaining};
 }
 recover(){if(!this.adapter.ready(this.lastSafe)||!this.adapter.safe(this.lastSafe))return false;this.position=[...this.lastSafe];return true;}
}
// Adapter must atomically check swept occupancy, support and collider readiness.
export function switchCollider(adapter,previous,next,actors){
 if(!next||!adapter.colliderReady(next)||!adapter.canReplace(previous,next,actors))return false;
 return adapter.replaceAtomic(previous,next,actors)===true;
}
