// Offline source-specific guard. Only validated left source is eligible; reject right.
// Hash validation is external for browser callers; pass observed authorized source digest.
import {createArcHinge} from './arc-hinge.mjs';
export const leftSourceSHA='308f1482343413edae6c095edf2b68a54e5b27954b518313c97a2b7063ad2ff9';
export const leftRestSHA='c54bbe7a1d4e17902ae94544b0f2db720d12091356a55685eed34081b50cfd02';
export function guardedArcHinge(v,{sourceSHA,restSHA}={}){
 if(sourceSHA!==leftSourceSHA||restSHA!==leftRestSHA||v.digit!==0||!(v.rest instanceof Float32Array)||v.rest.length!==166310*3||!v.rest.every(Number.isFinite)||!Array.isArray(v.centers)||v.centers.length!==4||!v.centers.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)))throw Error('unvalidated source');
 const r=createArcHinge(v);
 return {...r,apply(w,m,phase){if(!w.every(Number.isFinite)||!Array.from(m).every(Number.isFinite))throw Error('nonfinite source frame');return r.apply(w,m,phase)}};
}
