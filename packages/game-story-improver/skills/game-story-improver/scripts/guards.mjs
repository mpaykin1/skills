// Pure checks: never write game state.
export function progressKey(s){
 if(!s || s.progress==null || s.goal==null || s.level==null || typeof s.done!=='boolean')return null;
 return JSON.stringify([s.progress,s.goal,s.level,s.done]);
}
export function progressClock(now=0){
 let last=null,since=now,max=0,observed=false,missing=false;
 return {observe(state,t){
  const k=progressKey(state);
  if(k===null){missing=true;return;}
  if(!observed){observed=true;last=k;since=t;return;}
  max=Math.max(max,t-since); // Measure before resetting, including late recovery.
  if(k!==last){last=k;since=t;}
 },result(){return {max,observed,missing}}};
}
export function inventoryIds(inventory){
 const xs=inventory?.items;
 if(!Array.isArray(xs)||!xs.length||xs.some(x=>typeof x!=='string'||!x.trim())||new Set(xs).size!==xs.length)return null;
 return xs.slice().sort();
}
export function compareInventory(inventory,baseline){
 const actual=inventoryIds(inventory);
 if(!actual||!Array.isArray(baseline)||!baseline.length||baseline.some(x=>typeof x!=='string'||!x.trim())||new Set(baseline).size!==baseline.length)return {status:'РУЧНАЯ',evidence:'Missing or malformed independent stable-ID inventory; no PASS'};
 const have=new Set(actual),lost=baseline.filter(x=>!have.has(x)),original=new Set(baseline),added=actual.filter(x=>!original.has(x));
 return {status:lost.length?'FAIL':'РУЧНАЯ',evidence:JSON.stringify({lost,added,baselineCount:baseline.length,actualCount:actual.length})+'; independently verify hidden/approved asset coverage'};
}
export function validateBaseline(b,sourceHash,fixture){
 if(!b||b.schema!==1||b.fixture!==fixture||!/^([a-f0-9]{64})$/.test(b.sha256)||typeof b.source!=='string'||!b.source||!b.profiles||typeof b.profiles!=='object')throw Error('BLOCKED_BASELINE: invalid provenance');
 if(sourceHash&&b.sha256===sourceHash)throw Error('BLOCKED_BASELINE: same bytes as candidate');
 return b;
}
