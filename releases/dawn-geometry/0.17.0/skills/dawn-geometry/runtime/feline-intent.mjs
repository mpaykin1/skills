// A sampled command, never a displacement, collider, force or pose clock.
export async function loadFelineIntent(bytes,sha256,assetId,hz){
 if(!(bytes instanceof ArrayBuffer)||bytes.byteLength>1024*1024||!globalThis.crypto?.subtle||!/^[0-9a-f]{64}$/.test(sha256))throw Error('verified local profile required');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
 if(hash!==sha256)throw Error('profile hash mismatch');
 const p=JSON.parse(new TextDecoder().decode(bytes)),r=p.recipe;
 if(p.schema!=='dawn-feline-intent-profile-v1'||p.backend!=='native-ruckig-0.15.3'||p.physicsAuthority!==false||r.assetId!==assetId||r.hz!==hz||![60,120].includes(hz)||!Number.isInteger(r.ticks)||r.ticks<4||r.ticks>5*hz||p.samples.length!==r.ticks+1)throw Error('invalid profile');
 const finite=v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite);
 if(![r.max_velocity,r.max_acceleration,r.max_jerk].every(v=>finite(v)&&v.every(x=>x>0))||!r.grounded_intent_only||r.limits_reviewed!==true)throw Error("reviewed caps required");
 for(const [x,v,a] of [[p.samples[0],r.start_velocity,r.start_acceleration],[p.samples.at(-1),r.target_velocity,r.target_acceleration]])if(!finite(v)||!finite(a)||!finite(x.velocity)||!finite(x.acceleration)||x.velocity.some((w,k)=>Math.abs(w-v[k])>1e-7)||x.acceleration.some((w,k)=>Math.abs(w-a[k])>1e-7))throw Error("boundary mismatch");
 for(let i=0;i<p.samples.length;i++){
  const x=p.samples[i];if(!finite(x.velocity)||!finite(x.acceleration)||!Number.isFinite(x.t)||Math.abs(x.t-i/hz)>1e-8)throw Error('invalid sample');
  if(x.velocity[0]<-1e-8||x.velocity.some((v,k)=>Math.abs(v)>r.max_velocity[k]+1e-8)||x.acceleration.some((v,k)=>Math.abs(v)>r.max_acceleration[k]+1e-8))throw Error('command bounds');
  if(i&&x.acceleration.some((v,k)=>Math.abs(v-p.samples[i-1].acceleration[k])*hz>r.max_jerk[k]+1e-6))throw Error('command jerk bounds');
 }
 let tick=-1,dead=false,next=0;
 return {step({grounded,interrupted=false,currentIntent,currentAcceleration,simTick}){
  if(dead)return null;
  if(!grounded||interrupted){dead=true;return null;}
  if(!Number.isSafeInteger(simTick)||simTick<0)throw Error('invalid physics tick');
  if(tick===-1){if(!finite(currentAcceleration)||currentAcceleration.some((v,k)=>Math.abs(v-p.samples[0].acceleration[k])>1e-6)||!finite(currentIntent)||currentIntent.some((v,k)=>Math.abs(v-p.samples[0].velocity[k])>1e-6)){dead=true;return null;}tick=simTick;}
  else if(simTick<=tick||simTick>tick+r.ticks){dead=true;return null;}
  // Require each successive physics tick; no replay after pause/seek.
  const i=simTick-tick;if(i!==next){dead=true;return null;}next=i+1;
  const x=p.samples[i];if(i===r.ticks)dead=true;
  return {desiredSpeedMps:Math.max(0,x.velocity[0]),desiredYawRateRadS:x.velocity[1],finished:dead};
 },cancel(){dead=true;}};
}
