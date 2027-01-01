// Support correction using actual deformed mesh vertices identified by a
// dense source-bound training scan, with independent complete mesh audit.
// This local translation is not a COM solver, swept collision or full IK.
export function localSupportShift(samples,stance,maxShift){
 if(!Array.isArray(samples)||!samples.length||!samples.every(Number.isFinite)||typeof stance!=='boolean'||!Number.isFinite(maxShift)||maxShift<=0)throw Error('invalid support samples');
 let low=Math.min(...samples);let shift=stance?-low:Math.max(0,-low);
 if(Math.abs(shift)>maxShift)throw Error('support correction outside calibrated collar');
 return shift;
}
