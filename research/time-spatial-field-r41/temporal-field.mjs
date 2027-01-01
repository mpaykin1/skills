// Host retains ownership of clock; spatial effect never bypasses collisions,
// manual pause/rewind/fast motion, protected exclusion or an active echo lease.
export function resolveSpatialField({enabled,position,center,half,support,excluded,manualRate,leaseHeld}){
 if(!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite)||!Array.isArray(center)||center.length!==2||!center.every(Number.isFinite)||!Array.isArray(half)||half.length!==2||!half.every(v=>Number.isFinite(v)&&v>0)||![-1,0,.5,1,2].includes(manualRate)||typeof support!=='function'||typeof excluded!=='function')throw Error('invalid spatial field host');
 const [x,y,z]=position;let inside=false;
 if(enabled&&!excluded(x,z)&&((x-center[0])/half[0])**2+((z-center[1])/half[1])**2<=1){const h=support(x,z);inside=!!h&&h.original===true&&Number.isFinite(h.y)&&Math.abs(h.y-y)<.065;}
 const applied=inside&&manualRate===1&&!leaseHeld;
 return {inside,applied,effectiveRate:applied?.5:manualRate};
}
