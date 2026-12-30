// Original META adapter, independent of render assets. Host remains the sole
// owner of zone snapshots. Never mutate the global wall clock from a local rate.
export const LOCAL_REWIND_RATES=Object.freeze([-1,0,.5,1,2]);
export const LOCAL_HISTORY_LIMIT=122;
export function localRateDecision({requested,current,history,occupied=false}){
 if(!LOCAL_REWIND_RATES.includes(requested)||!LOCAL_REWIND_RATES.includes(current))throw Error('invalid local rate');
 if(!history||!Number.isSafeInteger(history.tick)||!Number.isSafeInteger(history.oldestTick)||!Number.isSafeInteger(history.newestTick)||history.oldestTick<0||history.tick<history.oldestTick||history.newestTick<history.tick)throw Error('invalid retained history');
 if(occupied&&current===0&&requested!==0)return {accepted:false,rate:current,reason:'protected-envelope'};
 if(requested<0&&history.tick===history.oldestTick)return {accepted:true,rate:0,reason:'oldest-retained'};
 return {accepted:true,rate:requested,reason:null};
}
export function localStepDecision({rate,outcome}){
 if(!LOCAL_REWIND_RATES.includes(rate)||!outcome||typeof outcome.ok!=='boolean')throw Error('invalid local step');
 if(!outcome.ok)return {rate:0,reason:'host-validation'};
 if(rate<0&&outcome.tick===outcome.oldestTick)return {rate:0,reason:'oldest-retained'};
 return {rate,reason:null};
}
