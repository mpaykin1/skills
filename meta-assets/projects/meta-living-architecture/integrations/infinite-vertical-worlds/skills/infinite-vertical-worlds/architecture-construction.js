/* META Living Architecture 0.1.0 — original, dependency-free construction timeline. */
(function(root){'use strict';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
function createTimeline(stages,{buildId="local-build"}={}){
 if(typeof buildId!=="string"||!buildId)throw Error("buildId required");
 if(!Array.isArray(stages)||!stages.length)throw Error('stages required');
 const seen=new Set();let total=0;
 const entries=stages.map(s=>{if(typeof s.id!=='string'||!s.id||seen.has(s.id)||!Number.isFinite(s.seconds)||s.seconds<=0||!Number.isSafeInteger(s.parts)||s.parts<1)throw Error('invalid stage');seen.add(s.id);const e={...s,start:total,end:total+s.seconds};total=e.end;return Object.freeze(e)});
 function sample(seconds){if(!Number.isFinite(seconds))throw Error('invalid time');return entries.map(s=>{const progress=seconds>=s.end?1:seconds<=s.start?0:clamp((seconds-s.start)/s.seconds);return {id:s.id,progress,visibleParts:Math.floor(progress*s.parts+1e-8),complete:progress===1}})}
 function advance(prev,next,emit){if(!Number.isFinite(prev)||!Number.isFinite(next)||next<prev)throw Error('monotonic time required');for(const s of entries){if(prev<s.end&&next>=s.end)emit({type:'architecture.stage.complete',eventId:buildId+':'+s.id,buildId,stage:s.id,time:s.end})}return sample(next)}
 return Object.freeze({buildId,duration:total,stages:Object.freeze(entries),sample,advance});
}
function bindParts(timeline,parts){const groups=new Map();for(const p of parts){if(!p||typeof p.setVisible!=='function'||!timeline.stages.some(s=>s.id===p.stage))throw Error('invalid part adapter');if(!groups.has(p.stage))groups.set(p.stage,[]);groups.get(p.stage).push(p)}for(const s of timeline.stages)if((groups.get(s.id)||[]).length!==s.parts)throw Error('stage count mismatch');return time=>{for(const s of timeline.sample(time))groups.get(s.id).forEach((p,i)=>p.setVisible(i<s.visibleParts))}}
/* Renderer and physics belong to host. Reservations and collider activation are host-owned transactions. */
function bindThree(timeline,meshes){return bindParts(timeline,meshes.map(({stage,object})=>({stage,setVisible:v=>{object.visible=v}})))}
root.MetaArchitecture=Object.freeze({createTimeline,bindParts,bindThree});
})(typeof globalThis!=='undefined'?globalThis:this);
