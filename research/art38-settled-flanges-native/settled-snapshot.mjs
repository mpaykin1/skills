// Generic source-only async cache comparison. Observer must return actual live broker data.
export function stableCacheSnapshot(s) {
 if(!s||s.broker?.inFlight!==0||s.broker?.queue!==0||s.broker?.active!==null)throw Error('broker not settled');
 if(!Array.isArray(s.plans)||!Array.isArray(s.pins)||!Number.isSafeInteger(s.profileBytes)||!Number.isSafeInteger(s.dynamicBytes)||s.profileBytes<0||s.dynamicBytes<0||s.combinedTerrainBytes!==s.profileBytes+s.dynamicBytes)throw Error('invalid cache counters');
 const seen=new Set();
 for(const p of s.plans){if(typeof p.key!=='string'||seen.has(p.key))throw Error('plan identity');seen.add(p.key);if(p.bytes===null){if(p.arrays!==null)throw Error('invalid rejected plan');continue;}if(!Array.isArray(p.bytes)||!p.arrays||p.bytes.some(([k,n])=>typeof k!=='string'||!Number.isSafeInteger(n)||n<0||!/^[0-9a-f]{64}$/.test(p.arrays[k]??'')))throw Error('plan byte/hash missing');}
 // Keep actual cache order; do not equate merely equal total byte counts.
 return JSON.stringify({plans:s.plans,pins:s.pins,profileBytes:s.profileBytes,combinedTerrainBytes:s.combinedTerrainBytes,dynamicBytes:s.dynamicBytes});
}
export function assertSameSettled(a,b){if(stableCacheSnapshot(a)!==stableCacheSnapshot(b))throw Error('settled cache mismatch');return true;}
