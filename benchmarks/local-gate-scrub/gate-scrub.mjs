// Engine-neutral analytic bounded phase control. Host supplies actual collision/support predicates.
export function createGateScrub(period=180){
 if(!Number.isSafeInteger(period)||period<2||period>1e5)throw Error('period');
 const mod=n=>((n%period)+period)%period;let rate=0,cursor=0,offset=0,held=false,anchor=0,ticks=0;
 const clock=w=>{if(!Number.isSafeInteger(w)||w<0)throw Error('clock');return mod(w)};
 const eligible=q=>q.repaired===true&&q.near===true&&q.supported===true&&q.inEnvelope!==true&&q.echo!==true;
 const phase=w=>{let base=clock(w);return held?anchor:rate?cursor:mod(base+offset)};
 const release=w=>{if(rate){offset=mod(cursor-clock(w));rate=0}return phase(w)};
 return {
  phase,release,
  cycle(w,q){clock(w);if(held||q.frozen===true||!eligible(q))return false;if(rate===0){cursor=phase(w);rate=-1}else if(rate===-1)rate=2;else release(w);return true},
  step(w,q){clock(w);if(rate){if(!eligible(q))release(w);else if(!q.frozen){cursor=mod(cursor+rate);ticks++}}return phase(w)},
  sync(w,q){clock(w);if(rate&&!eligible(q))release(w);return phase(w)},
  lock(w,q){clock(w);if(!rate||q.frozen||!eligible(q)||q.clear!==true)return false;anchor=cursor;offset=mod(cursor-clock(w));rate=0;held=true;return true},
  unlock(w,q){clock(w);if(!held||q.inEnvelope)return false;offset=mod(anchor-clock(w));held=false;return true},
  canTraverse(w,q){clock(w);return !rate&&(held||q.districtRate===0)&&q.clear===true},
  bookmark(){return held||rate?null:offset},
  state(w){return{rate,phase:phase(w),offset,held,ticks}}
 }
}
