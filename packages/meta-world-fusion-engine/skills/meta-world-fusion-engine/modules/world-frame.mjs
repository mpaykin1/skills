export function mapWorldPoint(p,from,to){if(![from.scale,to.scale].every(s=>Number.isFinite(s)&&s>0))throw Error('Invalid scale');return p.map((v,i)=>(v-from.origin[i])*from.scale/to.scale+to.origin[i]);}
export function seamBlend(a,b,t){t=Math.min(1,Math.max(0,t));const w=t*t*t*(10+t*(-15+6*t));return a.map((v,i)=>v+(b[i]-v)*w);}
