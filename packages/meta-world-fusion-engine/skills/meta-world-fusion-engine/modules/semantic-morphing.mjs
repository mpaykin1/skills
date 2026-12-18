// Explicit semantic pairs; source meshes remain untouched.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x));};
const mix=(a,b,t)=>a+(b-a)*t;
const vec=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
export const semanticRules=Object.freeze({tree:['column','tower'],rock:['wall','fortress'],river:['canal'],path:['street'],shrub:['garden']});
export function pairObjects(source,target,maxDistance=30){
 const used=new Set(),pairs=[];
 for(const a of [...source].sort((a,b)=>String(a.id).localeCompare(String(b.id)))){
 let best=null,d=maxDistance;
 for(const b of target){if(used.has(b.id)||!(a.kind===b.kind||semanticRules[a.kind]?.includes(b.kind)))continue;
 const n=Math.hypot(...a.position.map((v,i)=>v-b.position[i]));if(n<d||(n===d&&best&&String(b.id)<String(best.id))){best=b;d=n;}}
 if(best)used.add(best.id);pairs.push({source:a,target:best});}
 for(const b of target)if(!used.has(b.id))pairs.push({source:null,target:b});return pairs;
}
export function samplePair(pair,progress){
 const t=smooth(progress),a=pair.source,b=pair.target;
 const position=a&&b?vec(a.position,b.position,t):[...(a||b).position];
 return {position,sourceWeight:a?1-t:0,targetWeight:b?t:0,progress:t};
}
// Adapter owns collision queries and atomic replacement. Never remove occupied support.
export function updateCollision(pair,state,progress,adapter){
 const desired=progress>=.5?'target':'source';if(state.side===desired)return false;
 const next=pair[desired],prev=pair[state.side];
 if(next&&!adapter.ready(next))return false;
 if(!adapter.canReplace(prev,next))return false;
 adapter.replaceAtomic(prev,next);state.side=desired;return true;
}
// Shared normalized transition coordinate; use identical mask in depth and shadow passes.
export const semanticGLSL=`
bool semanticKeep(float noiseValue,float weight,bool target){
 return target ? noiseValue < weight : noiseValue >= weight;
}`;
