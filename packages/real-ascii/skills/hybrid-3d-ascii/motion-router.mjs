// Explicit semantic roles; never classify from RGB or a visual guess.
const profiles = {
  grass:['bend'], foliage:['bend'], branch:['bend'], reed:['bend','wetGlint'], vine:['bend'], kelp:['bend','caustic'],
  sail:['cloth','rigidRock'], flag:['cloth'], banner:['cloth'], curtain:['cloth'], cloth:['cloth'],
  cable:['pinnedSag'], rope:['pinnedSag'], bridgeRope:['pinnedSag'], web:['pinnedSag'],
  river:['waterWave','caustic','foam','ripple'], lake:['waterWave','caustic','foam','ripple'], ocean:['waterWave','foam','glint'], water:['waterWave','caustic','foam','ripple'], waterfall:['flow','spray'], wetStone:['wetGlint','maskedCaustic'],
  lava:['flow','emission'], magma:['flow','emission'], crystal:['glint','emission'], ice:['glint'], rune:['emission'], portal:['flow','emission'], energy:['flow','emission'], forcefield:['flow','emission'], metal:['glint'],
  flame:['flameBend','emission','sparks'], smoke:['advection'], fog:['advection'], cloud:['advection'], dust:['advection'], pollen:['advection'], snow:['fall','snowDrift'], sand:['sandDrift'], dune:['sandDrift'],
  boat:['rigidRock'], buoy:['rigidRock'], paddlewheel:['rotation'], gear:['rotation'], windmill:['rotation'], leaf:['fall','tumble'], insect:['flight'], bird:['skeletalFlight']
};
const alias={tree:'foliage',leaves:'foliage',water_surface:'water',waterfall_surface:'waterfall',wet_stone:'wetStone',bridge_rope:'bridgeRope',force_field:'forcefield',paddle_wheel:'paddlewheel'};
const normalize=x=>typeof x==='string'?(alias[x]||x):'';
const excluded=new Set(['ui','collider','navmesh','weapon','character','dryStone','dryWood','ground']);
const mechanical=new Set(['rigidRock','rotation','skeletalFlight','flight']);
export function routeObject(obj={}){
  const roles=[obj.role,obj.materialRole,...(Array.isArray(obj.tags)?obj.tags:[])].map(normalize).filter(Boolean);
  if(obj.protected||roles.some(r=>excluded.has(r)))return {id:obj.id,effects:[],status:'excluded'};
  let effects=[...new Set(roles.flatMap(r=>profiles[r]||[]))];
  if(obj.physicsDriven)effects=effects.filter(x=>!mechanical.has(x));
  return {id:obj.id,effects,status:effects.length?'adapter-required':'unassigned'};
}
export function routeScene(objects){return Array.from(objects,routeObject)}
export const supportedRoles=Object.freeze(Object.keys(profiles));
