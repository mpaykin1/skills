// Original generic adapter for META TemporalEngine; no game-specific assets or IDs.
export function createSurfaceAge({owner,roles,maxDistance,maxAge=60}){
 if(typeof owner!=='string'||!owner||!Array.isArray(roles)||!roles.length||roles.some(x=>!Number.isInteger(x))||new Set(roles).size!==roles.length||!Number.isFinite(maxDistance)||maxDistance<=0||!Number.isInteger(maxAge)||maxAge<1||maxAge>65535)throw Error('invalid material-age contract');
 let age=0,rate=0;const allowed=new Set(roles);
 const valid=()=>Number.isInteger(age)&&age>=0&&age<=maxAge;
 const capture=()=>{const b=new Uint8Array(2);new DataView(b.buffer).setUint16(0,age,true);return b};
 function restore(b){if(!(b instanceof Uint8Array)||b.byteLength!==2)throw Error('invalid age snapshot');const a=new DataView(b.buffer,b.byteOffset,2).getUint16(0,true);if(a>maxAge)throw Error('age outside source contract');age=a}
 function simulate(){if(age>=maxAge)throw Error('age boundary');age++}
 function select(firstHit){if(!firstHit||firstHit.owner!==owner||!allowed.has(firstHit.role)||!Number.isFinite(firstHit.distance)||firstHit.distance<0||firstHit.distance>maxDistance)return null;rate=rate>0||age===maxAge?-1:rate<0?1:age===0?1:-1;return rate}
 function settle(outcome){if(!outcome?.ok||rate>0&&age===maxAge||rate<0&&age===0){rate=0;return 0}return rate}
 return Object.freeze({capture,restore,simulate,valid,select,settle,scalarFor:(id,role)=>id===owner&&allowed.has(role)?age/maxAge:0,state:()=>({age,rate})});
}
