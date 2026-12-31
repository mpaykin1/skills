// Original generic source-only transaction guard; no engine-specific coordinates or assets.
// Host calls after all source contact callbacks successfully complete. Never wrap/replace physics.
export function createOptionalWaveEventGuard({create,release,accept,advance,isEnabled=()=>true,maxSteps=8,dt=1/64}){
 if(![create,release,accept,advance,isEnabled].every(x=>typeof x==='function')||!Number.isInteger(maxSteps)||maxSteps<1||maxSteps>64||!Number.isFinite(dt)||dt<=0)throw new TypeError('invalid wave adapter');
 let resource=null,blocked=false,last=-1,acc=0,faults=0,attempts=0,accepted=0,rejected=0,ticks=0;
 const dispose=()=>{const current=resource;resource=null;acc=0;if(current!==null)try{release(current)}catch{faults++}};
 const fail=()=>{faults++;blocked=true;dispose();return false};
 function afterCommittedContact(event){
  // Event is the host's previously committed read-only fact, never an input to host physics.
  if(!event||event.wet!==true||event.committed!==true||!Number.isSafeInteger(event.serial)||event.serial<0||event.serial<=last||!Number.isFinite(event.time)){rejected++;return false}
  last=event.serial;
  if(blocked)return false;
  try{
   if(!isEnabled())return false;
   if(resource===null){attempts++;resource=create();if(resource===null||resource===undefined){resource=null;return fail()}}
   const fact=Object.freeze(Object.fromEntries(Object.entries(event).filter(([,v])=>v===null||['number','boolean','string'].includes(typeof v))));
   if(accept(resource,fact)!==true){rejected++;return false}
   accepted++;return true;
  }catch{return fail()}
 }
 function tick(seconds){
  // Fixed-step optional rendering only. Never consume or alter source clock.
  if(blocked||resource===null)return 0;
  if(!Number.isFinite(seconds)||seconds<0)return 0;
  try{
   if(!isEnabled()){dispose();return 0}
   acc=Math.min(acc+seconds,maxSteps*dt);
   let n=0;while(acc+dt*1e-9>=dt&&n<maxSteps){advance(resource,dt);acc=Math.max(0,acc-dt);n++;ticks++}return n;
  }catch{fail();return 0}
 }
 // Rewind/teleport must use host-provided new epoch with a monotonic serial; no synthetic splash.
 function reset(){dispose();blocked=false;last=-1}
 return Object.freeze({afterCommittedContact,tick,reset,dispose,stats:()=>Object.freeze({active:resource!==null,blocked,faults,attempts,accepted,rejected,ticks,last})})
}
