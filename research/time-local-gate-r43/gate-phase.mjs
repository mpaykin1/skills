// Engine-neutral exact integer phase helper; production collision and support are authoritative.
export function createGatePhase(period=180){
 if(!Number.isSafeInteger(period)||period<2||period>100000)throw Error('period');
 const mod=v=>((v%period)+period)%period;
 let held=false,pending=false,offset=0,anchor=0,uses=0;
 function guard(w){if(!Number.isSafeInteger(w)||w<0)throw Error('clock')}
 function phase(w){guard(w);return held?anchor:mod(mod(w)+offset)}
 function release(w){offset=mod(anchor-mod(w));held=pending=false}
 return {
  phase,
  toggle(w,{repaired,clear,near,supported,inEnvelope,frozen,echo}){
   guard(w);
   if(held){if(inEnvelope&&repaired){pending=true;return false}release(w);return true}
   if(!repaired||!clear||!near||!supported||inEnvelope||frozen||echo)return false;
   anchor=phase(w);held=true;pending=false;uses++;return true;
  },
  sync(w,{repaired,inEnvelope}){guard(w);if(held&&(!repaired||pending&&!inEnvelope))release(w)},
  canTraverse(w,{clear,districtRate}){guard(w);return clear&&(held||districtRate===0)},
  bookmark(){return held?null:offset},
  restoreBookmark(v){if(held||!Number.isSafeInteger(v)||v<0||v>=period)return false;offset=v;return true},
  state(w){return {held,pending,offset,phase:phase(w),uses}}
 }
}
