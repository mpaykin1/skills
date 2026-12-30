// Original source-independent bounded personal recall. Position only, no clock or world restore.
// Pass the host's exact current support and movement/collision validator; never trust historical geometry.
export function createPersonalRecall(start,{capacity=121,maxStep=.065,epsilon=1e-8}={}){
 if(capacity!==121||maxStep!==.065||epsilon!==1e-8)throw Error('fixed validated bounds');
 const state=p=>{if(!p||!['x','y','z'].every(k=>Number.isFinite(p[k])))throw Error('invalid source position');return{x:p.x,y:p.y,z:p.z}};
 const equal=(a,b)=>a.x===b.x&&a.y===b.y&&a.z===b.z;
 const path=[state(start)];let active=false,steps=0;
 const probe=()=>({active,positions:path.length,steps});
 function record(p){p=state(p);if(active)throw Error('cannot record while recalling');if(equal(path.at(-1),p))return false;path.push(p);if(path.length>capacity)path.shift();return true}
 function toggle(){active=!active&&path.length>1;return active}
 function tick(current,{support,attempt,rollback}){
  if(!active)return {ok:false,reason:'idle',...probe()};
  const before=state(current),to=path.at(-2),dx=to.x-before.x,dz=to.z-before.z;
  const stop=reason=>{active=false;return {ok:false,reason,...probe()}};
  const h=support(to.x,to.z);
  if(Math.hypot(dx,dz)>maxStep+epsilon||!Number.isFinite(h)||Math.abs(h-to.y)>epsilon)return stop('current-support');
  // Host must not grant gate/progression state during a past movement attempt.
  let result;
  try{result=attempt(dx,dz)}catch(e){rollback(before);throw e}
  if(!result||result.steps!==1||!result.position||!['x','y','z'].every(k=>Number.isFinite(result.position[k])&&Math.abs(result.position[k]-to[k])<=epsilon)){
   rollback(before);return stop('current-collision');
  }
  path.pop();steps++;if(path.length===1)active=false;
  return {ok:true,position:{...to},...probe()};
 }
 return{record,toggle,tick,probe};
}
