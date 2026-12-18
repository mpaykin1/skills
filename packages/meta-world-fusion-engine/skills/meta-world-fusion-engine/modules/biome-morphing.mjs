// Stable spatial transitions; independent of frame rate and traversal direction.
const clamp=t=>Math.max(0,Math.min(1,t));
const smooth=t=>{t=clamp(t);return t*t*t*(10+t*(-15+6*t));};
const mix=(a,b,t)=>a+(b-a)*t;
export function spatialHash(x,z,seed=0){let h=Math.imul(x|0,374761393)^Math.imul(z|0,668265263)^Math.imul(seed|0,1274126177);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}
export function biomeWeights(x,z,field,{cell=4,seed=1,feather=.12}={}){
 if(!(cell>0&&feather>0))throw new RangeError('Invalid biome parameters');
 const t=clamp(field.weight(x,z)),threshold=spatialHash(Math.floor(x/cell),Math.floor(z/cell),seed);
 const b=t===0?0:t===1?1:smooth((t-threshold+feather)/(2*feather));return {a:1-b,b,environment:t};
}
// Inputs: matching numeric fields, or matching arrays in linear color space.
export function atmosphere(a,b,t){t=clamp(t);const out={};for(const k of Object.keys(a)){const u=a[k],v=b[k];if(Number.isFinite(u)&&Number.isFinite(v))out[k]=mix(u,v,t);else if(Array.isArray(u)&&Array.isArray(v)&&u.length===v.length&&u.every(Number.isFinite)&&v.every(Number.isFinite))out[k]=u.map((n,i)=>mix(n,v[i],t));}return out;}
export function vegetationPair(x,z,field,options){const w=biomeWeights(x,z,field,options);return {sourceCoverage:w.a,targetCoverage:w.b};}
// Adapter must supply complementary dither masks; keep opaque depth writes.
export const biomeGLSL=`
float fusionNoise(vec3 p){return fract(sin(dot(floor(p*16.0),vec3(12.9898,78.233,37.719)))*43758.5453);}
bool fusionKeep(vec3 worldPosition,float targetWeight,bool target){float n=fusionNoise(worldPosition);return target ? n<targetWeight : n>=targetWeight;}
`;
