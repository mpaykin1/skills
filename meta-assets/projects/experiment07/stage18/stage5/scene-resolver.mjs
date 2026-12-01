import {ASSET_PLAN} from './asset-plan.mjs';
const clone=v=>JSON.parse(JSON.stringify(v));
const finite3=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const isLive=f=>Number.isFinite(f.hp)&&f.hp>0&&!['dissolve','rise','dead'].includes(f.state);
export function planExperiment(id,world){
 if(!Object.hasOwn(ASSET_PLAN.scenes,id))throw Error('Unknown experiment '+id);
 const spec=ASSET_PLAN.scenes[id];
 if(!world||!finite3(world.player?.position))throw Error('Original world not ready');
 const sameBiome=world.biome===spec.biome;
 const structures=Array.isArray(world.structures)?world.structures:[];
 const foes=Array.isArray(world.foes)?world.foes:[];
 const locations=Object.fromEntries(spec.locations.map(model=>[model,sameBiome?structures.filter(s=>s.model===model&&finite3(s.position)).map(s=>({id:s.id,position:s.position,distance:distance(s.position,world.player.position)})).sort((a,b)=>a.distance-b.distance):[]]));
 // Type alone never identifies Lyra, Legacy or the aggressor; explicit gameplay identity binding is required.
 // Candidates are not authority to spawn, change allegiance, or confirm an outcome.
 const identities=Array.isArray(world.identities?.actors)?world.identities.actors:[];
 const bindings=Object.fromEntries(Object.keys(spec.actors).map(role=>[role,identities.find(a=>a.role===role)??null]));
 const reserved=new Map(identities.filter(a=>a.role).map(a=>[a.id,a.role]));
 const candidates=Object.fromEntries(Object.entries(spec.actors).map(([role,type])=>[role,sameBiome?foes.filter(f=>f.type===type&&isLive(f)&&(!reserved.has(f.id)||reserved.get(f.id)===role)&&(!bindings[role]||bindings[role].id===f.id)).map(f=>({id:f.id,type:f.type})):[]]));
 const missingLocations=Object.entries(locations).filter(([,v])=>!v.length).map(([k])=>k);
 return clone({experiment:id,phase:spec.phase,requiredBiome:spec.biome,currentBiome:world.biome,objective:spec.objective,models:spec.models,fx:spec.fx,systems:spec.systems??[],locations,candidates,bindings,missingLocations,requiresBiomeChange:!sameBiome,requiresActorBinding:Object.keys(spec.actors).filter(role=>!bindings[role]||bindings[role].status!=='present'||!candidates[role].length),worldReadiness:'candidate_only',tree:spec.systems?.includes('tree_growth')?world.tree??null:null});
}
export function listExperiments(){return Object.keys(ASSET_PLAN.scenes);}
export function modelPolicy(id,originalIds){
 if(!(originalIds instanceof Set)||typeof id!=='string'||!id)throw Error('Invalid model lookup');
 return originalIds.has(id)?{id,renderer:'original',convert:false}:{id,renderer:'true_sprite_stacking',convert:false,requiresApproval:true};
}
