// Surface-local waterfall profile; no geometry, physics or emitter changes.
export function waterfallProfile({direction=[0,-1],speed=1.2,density=16,foam=.25}={}){
 if(!Array.isArray(direction)||direction.length!==2||!direction.every(Number.isFinite)||!Number.isFinite(speed)||speed<0||!Number.isFinite(density)||density<=0||!Number.isFinite(foam)||foam<0||foam>1)throw new RangeError('Invalid waterfall profile');
 const n=Math.hypot(...direction);if(n===0)throw new RangeError('Zero flow direction');
 return Object.freeze({glyphs:' .:|/!',density,flow:Object.freeze(direction.map(v=>-v/n*speed)),foam});
}
// Use source UV and authored foam mask. Continuous bounded phase, independent of FPS.
export function flowUV(uv,seconds,profile){if(!Array.isArray(uv)||uv.length!==2||!uv.every(Number.isFinite)||!Number.isFinite(seconds))throw new RangeError('Invalid sample');return uv.map((v,i)=>v+profile.flow[i]*seconds);}
export const waterfallGLSL=`float raFoam(float authoredMask,float glyph,float strength){return mix(glyph, max(glyph,0.85),clamp(authoredMask*strength,0.0,1.0));}`;
