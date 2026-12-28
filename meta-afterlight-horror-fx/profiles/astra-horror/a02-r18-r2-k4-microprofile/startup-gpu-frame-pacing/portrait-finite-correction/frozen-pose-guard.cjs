// Frozen contract uses shared landscape phase when orientation has no explicit time.
function assertFinitePose(t,xyz,angles){if(!Number.isFinite(t)||!Array.isArray(xyz)||xyz.length!==3||!xyz.every(Number.isFinite)||!Array.isArray(angles)||angles.length!==2||!angles.every(Number.isFinite))throw Error('INVALID_QA_INPUT: non-finite frozen time/camera before draw');return [t,[...xyz],[...angles]];}
function resolveFrozenPose(contract,orientation){const c=contract?.camera?.[orientation];if(!c)throw Error('INVALID_QA_INPUT: no orientation');const t=Object.prototype.hasOwnProperty.call(c,'time')?c.time:contract?.camera?.landscape?.time;return assertFinitePose(t,c.position,c.angles);}
function checkedPose(draw,...args){const a=assertFinitePose(...args);return draw(...a);}
module.exports={assertFinitePose,resolveFrozenPose,checkedPose};
