// R10: one off-thread exact R9 candidate at a time. A result is never installed
// into a block already in the visible/normal-sampling envelope. No sync fallback.
function createWinterPlanBroker(seed,makeWorker,{first=7n,span=6n,maxReady=4,maxQueue=3,timeoutMs=90000}={}){
 const plans=new Map(),pins=new Map(),failed=new Map(),events={submitted:0,received:0,rejected:0,stale:0,failed:0,evicted:0,late:0,maxReady:0,maxQueue:0,maxPins:0,maxProfileBytes:0},seedKey=String(seed);
 let worker=null,epoch=0,serial=0,active=null,queue=[],wanted=[],disposed=false,disabled=false,timer=null,last=null;
 const block=c=>{c=BigInt(c);return c<first?null:first+((c-first)/span)*span},key=c=>seedKey+'|0:'+(-BigInt(c)-1n),localKey=c=>String(c);
 const clearTimer=()=>{if(timer!==null){clearTimeout(timer);timer=null}};
 const bytes=q=>q?['D','X','A','Y','H','W'].reduce((s,k)=>s+q.vertical[k].byteLength,0):0;
 function maxima(){events.maxReady=Math.max(events.maxReady,plans.size);events.maxQueue=Math.max(events.maxQueue,queue.length);events.maxPins=Math.max(events.maxPins,pins.size);events.maxProfileBytes=Math.max(events.maxProfileBytes,[...plans.values()].reduce((n,q)=>n+bytes(q),0));}
 function abort(){clearTimer();const w=worker;worker=null;active=null;epoch++;if(w)w.terminate();}
 function rememberFailure(c){failed.set(localKey(c),true);while(failed.size>maxReady){let k=failed.keys().next().value;failed.delete(k);}events.failed++;}
 function fail(e){e?.preventDefault?.();if(active)rememberFailure(active.c);abort();pump();}
 function ensure(){if(worker)return true;if(disposed||disabled)return false;try{const w=makeWorker();worker=w;const ep=++epoch;w.onmessage=e=>receive(e.data,ep);w.onerror=e=>{if(ep===epoch)fail(e);};w.onmessageerror=e=>{if(ep===epoch)fail(e);};return true;}catch(e){disabled=true;events.failed++;return false;}}
 function valid(q,c){if(q===null)return true;if(!q||typeof q.start!=='bigint'||q.start!==c||![1,-1].includes(q.side)||q.id!==(-c-1n)+'-natural-'+(q.side<0?'L':'R')||!Number.isFinite(q.maxGrade)||q.maxGrade>.19||q.maxGrade<0||q.far<14||!Number.isFinite(q.far)||!Number.isFinite(q.a)||!Number.isFinite(q.b)||q.a<0||q.b>168||q.b<=q.a||!q.vertical||!q.cutFill||!Array.isArray(q.ss)||q.ss.length>80)return false;
  if(![q.cutFill.mean,q.cutFill.p95,q.cutFill.max].every(Number.isFinite)||q.cutFill.mean>.80||q.cutFill.p95>1.80||q.cutFill.max>3.40)return false;
  let n=q.vertical.D?.length;if(!Number.isInteger(n)||n<2||n>337)return false;for(let k of ['D','X','A','Y','H','W']){const a=q.vertical[k];if(!(a instanceof Float64Array)||a.length!==n||!a.every(Number.isFinite))return false;}
  return true;}
 function evict(c){if(plans.size<maxReady)return true;const ordered=[...plans.keys()].filter(k=>pins.get(k)!==true).sort((a,b)=>Number(wanted.some(v=>localKey(v)===a))-Number(wanted.some(v=>localKey(v)===b)));if(!ordered.length)return false;plans.delete(ordered[0]);events.evicted++;return true;}
 function receive(m,ep){if(disposed||ep!==epoch||!active||m?.ticket!==active.ticket||m?.key!==active.key||m?.seed!==seedKey){events.stale++;return;}let a=active;active=null;clearTimer();
  if(m.error||!valid(m.plan,a.c)){rememberFailure(a.c);pump();return;}
  const k=localKey(a.c);if(pins.get(k)===false&&m.plan)events.late++;
  if(!plans.has(k)&&evict(a.c)){plans.set(k,m.plan);events.received++;if(m.plan===null)events.rejected++;}
  maxima();pump();
 }
 function pump(){if(disposed||disabled||active||!queue.length)return;let c=queue.shift(),k=localKey(c);if(plans.has(k)||failed.has(k)){pump();return;}if(!ensure()){queue=[];return;}const a={c,key:key(c),ticket:++serial};active=a;events.submitted++;const ep=epoch;timer=setTimeout(()=>{if(ep===epoch&&active?.ticket===a.ticket)fail();},timeoutMs);try{worker.postMessage({seed:seedKey,key:a.key,ticket:a.ticket,start:String(c)});}catch(e){fail();}}
 function demand(list){wanted=[...new Set(list.filter(x=>x!==null).map(String))].map(BigInt).slice(0,maxReady);const w=new Set(wanted.map(localKey));for(const k of [...failed.keys()])if(!w.has(k))failed.delete(k);if(active&&!w.has(localKey(active.c))&&!pins.has(localKey(active.c)))abort();
  queue=wanted.filter(c=>!plans.has(localKey(c))&&!failed.has(localKey(c))&&(!active||active.c!==c)).slice(0,maxQueue);maxima();pump();}
 // Complete visible union: prior central resident c-2..c+4 plus one chunk normal seam;
 // pins stay immutable until ALL geometry that could query them has left that envelope.
 function update(c,dir=1){c=BigInt(c);const lo=block(c-3n),hi=block(c+5n),list=[];if(hi!==null)for(let k=lo??first;k<=hi;k+=span)list.push(k);
  const keys=new Set(list.map(localKey));for(const k of [...pins.keys()])if(!keys.has(k))pins.delete(k);
  const changed=[];for(let k of list){let s=localKey(k);if(!pins.has(s)){pins.set(s,plans.has(s));changed.push(k);}}
  const ahead=[];for(let d of [6n,12n,18n]){let b=block(c+(dir<0?-d:d));if(b!==null)ahead.push(b);}
  demand([...list,...ahead]);last=c;maxima();return changed;
 }
 // Prefetch is for explicit preview/QA and caller lookahead ONLY; no geometry changes.
 function prefetch(c){c=block(c);if(c!==null)demand([c,...wanted]);return c!==null;}
 function layout(c){const s=block(c);if(s===null)return null;const k=localKey(s);return pins.get(k)===true?(plans.get(k)??null):null;}
 function peek(c){const s=block(c);if(s===null)return {state:'legacy'};const k=localKey(s);return {state:plans.has(k)?(plans.get(k)?'ready':'rejected'):failed.has(k)?'failed':active?.c===s?'running':queue.includes(s)?'queued':'pending',pinned:pins.has(k),activated:pins.get(k)===true,plan:plans.get(k)??null};}
 function suspend(){queue=[];wanted=[];pins.clear();abort();}
 function dispose(){disposed=true;queue=[];wanted=[];pins.clear();plans.clear();failed.clear();abort();}
 function stats(){return {seed:seedKey,worker:!!worker,disabled,active:active?active.key:null,inFlight:active?1:0,queue:queue.length,ready:plans.size,pins:pins.size,profileBytes:[...plans.values()].reduce((n,q)=>n+bytes(q),0),...events};}
 return {plans,pins,block,key,layout,update,prefetch,peek,stats,suspend,dispose};
}
if(typeof module!=='undefined')module.exports={createWinterPlanBroker};
