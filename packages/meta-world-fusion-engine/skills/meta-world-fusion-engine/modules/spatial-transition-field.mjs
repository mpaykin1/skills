// Continuous world-space transition, independent of original game bindings.
export function spatialTransitionField({start,end,width=20}) {
 if(!Array.isArray(start)||!Array.isArray(end)||start.length!==3||end.length!==3||![...start,...end,width].every(Number.isFinite)||width<=0)throw new TypeError('Invalid corridor');
 const d=end.map((v,i)=>v-start[i]), length=Math.hypot(...d);if(length===0)throw new RangeError('Zero corridor length');
 const axis=d.map(v=>v/length), clamp=x=>Math.max(0,Math.min(1,x));
 const smooth=x=>x*x*x*(x*(x*6-15)+10);
 function sample(p){if(p.length!==3||!p.every(Number.isFinite))throw new TypeError('Invalid position');const delta=p.map((v,i)=>v-start[i]);const along=delta.reduce((s,v,i)=>s+v*axis[i],0);const lateral=Math.hypot(...delta.map((v,i)=>v-along*axis[i]));const t=smooth(clamp(along/length));return {a:1-t,b:t,along,lateral,inside:lateral<=width};}
 function blend(p,a,b){const {b:t}=sample(p);if(!Number.isFinite(a)||!Number.isFinite(b))throw new TypeError('Invalid scalar');return a+(b-a)*t;}
 return {sample,blend,axis,length,width};
}
// Use a stable world-space mask for incompatible geometry, not vertex morphing.
export function transitionMaskGLSL(){return `float fusionWeight(vec3 p, vec3 origin, vec3 axis, float len){float t=clamp(dot(p-origin,axis)/max(len,0.0001),0.0,1.0);return t*t*t*(t*(t*6.0-15.0)+10.0);} float fusionHash(vec3 p){return fract(sin(dot(floor(p*8.0),vec3(12.9898,78.233,37.719)))*43758.5453);}`;}
