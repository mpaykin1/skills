// Original dependency-free baseline selector. Not a neural inference engine.
// Input rows reference already approved animation clips; playback, physics and IK stay external.
export function createMatcher(rows, {weights, mean, std, minDwell=.18, hysteresis=.12, continuation=.06}={}) {
  if (!Array.isArray(rows) || !rows.length || !Array.isArray(weights) || !weights.length) throw Error("Missing motion database");
  const n=weights.length;
  const finite=(a)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);
  if (!finite(mean)||!finite(std)||std.some(x=>x<=0)||!finite(weights)||weights.some(x=>x<0)||!weights.some(x=>x>0)) throw Error("Invalid normalization");
  if (![minDwell,hysteresis,continuation].every(x=>Number.isFinite(x)&&x>=0)) throw Error("Invalid switch settings");
  const normalize=a=>a.map((v,i)=>(v-mean[i])/Math.max(std[i],1e-6));
  const db=rows.map((r,index)=>{
    if (!r||!finite(r.features)||!["rigId","species","action","clipId","skeletonHash"].every(k=>typeof r[k]==="string"&&r[k])||
        !Number.isSafeInteger(r.contactMask)||r.contactMask<0||!Number.isFinite(r.timeSec)||r.timeSec<0) throw Error("Invalid motion row "+index);
    return {...r,index,features:normalize(r.features)};
  });
  let last=null, switchedAt=-Infinity, lastNow=-Infinity;
  const compatible=(r,q)=>r.rigId===q.rigId&&r.skeletonHash===q.skeletonHash&&r.species===q.species&&r.action===q.action&&r.contactMask===q.contactMask;
  return {
    reset(){last=null;switchedAt=-Infinity;lastNow=-Infinity;},
    // nowSec uses the single monotonic simulation clock. currentTimeSec is actual clip playhead.
    select(q){
      if(!q||!finite(q.features)||!Number.isFinite(q.nowSec)||q.nowSec<lastNow||
         !Number.isSafeInteger(q.contactMask)||q.contactMask<0) throw Error("Invalid motion query");
      lastNow=q.nowSec;
      const v=normalize(q.features);
      const cost=r=>r.features.reduce((s,x,i)=>s+weights[i]*(x-v[i])**2,0);
      let best=null, bestCost=Infinity, current=null, currentDist=Infinity;
      for(const r of db){
        if(!compatible(r,q)) continue;
        if(r.clipId===q.currentClipId&&Number.isFinite(q.currentTimeSec)){
          const d=Math.abs(r.timeSec-q.currentTimeSec);
          if(d<currentDist){current=r;currentDist=d;}
        }
        const score=cost(r);
        if(score<bestCost){best=r;bestCost=score;}
      }
      if(!best){last=null;return null;} // caller retains authorized original fallback
      if(current){
        const currentCost=cost(current);
        const same=best.clipId===current.clipId;
        const seek=Math.abs(best.timeSec-q.currentTimeSec)>.12;
        const improvement=currentCost-bestCost;
        if((!same||seek)&&(q.nowSec-switchedAt<minDwell||improvement<=hysteresis+continuation)) best=current;
        else if(same&&!seek) best=current;
      }
      const continuing=best===current;
      if(!continuing&&(!last||last.clipId!==best.clipId||Math.abs(last.timeSec-best.timeSec)>.12)) switchedAt=q.nowSec;
      last=best;
      return {clipId:best.clipId,timeSec:best.timeSec,continuePlayback:continuing,cost:cost(best),rowIndex:best.index};
    }
  };
}
