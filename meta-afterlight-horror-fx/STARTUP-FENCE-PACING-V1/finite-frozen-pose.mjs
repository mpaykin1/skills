// Mandatory frozen QA input contract. Explicit malformed time never receives a fallback.
// Call this before changing camera/scene state, invalidating receivers or any actual draw.
export function assertFiniteFrozenPose(t,position,angles){if(!Number.isFinite(t)||!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite)||!Array.isArray(angles)||angles.length!==2||!angles.every(Number.isFinite))throw Error('INVALID_QA_INPUT: non-finite frozen time/camera before draw');return[t,[...position],[...angles]];}
export function resolveFrozenPose(contract,orientation,sharedOrientation='landscape'){const c=contract?.camera?.[orientation];if(!c)throw Error('INVALID_QA_INPUT: missing orientation');const t=Object.prototype.hasOwnProperty.call(c,'time')?c.time:contract?.camera?.[sharedOrientation]?.time;return assertFiniteFrozenPose(t,c.position,c.angles);}
export function checkedFrozenPose(draw,...args){return draw(...assertFiniteFrozenPose(...args));}
