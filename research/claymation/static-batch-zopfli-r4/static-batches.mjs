// META: use only after explicit scene audit of every mutable ancestor.
// Dynamic membership changes require reclassification; any mutation of a
// supposedly static object must invalidate its batch before the next render.
export function movingThroughAncestor(object,dynamicRoots){
 for(let p=object;p;p=p.parent)if(dynamicRoots.has(p))return true;
 return false;
}
export function classifyBatch(inst,sources,dynamicRoots){
 return {inst,sources,dynamic:sources.some(o=>movingThroughAncestor(o,dynamicRoots)),initialized:false};
}
export function invalidateBatch(batch){batch.initialized=false}
export function updateBatches(batches,{optimized=true,stats={updates:0,skipped:0}}={}){
 for(const b of batches){
  if(optimized&&!b.dynamic&&b.initialized){stats.skipped+=b.sources.length;continue}
  // Call scene.updateMatrixWorld beforehand. Never alter source transforms.
  for(let i=0;i<b.sources.length;i++)b.inst.setMatrixAt(i,b.sources[i].matrixWorld);
  b.inst.instanceMatrix.needsUpdate=true;b.initialized=true;stats.updates+=b.sources.length;
 }
 return stats;
}
