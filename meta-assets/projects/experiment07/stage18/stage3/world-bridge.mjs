// Read-only boundary between the original game and the consciousness runtime.
const copy=x=>JSON.parse(JSON.stringify(x));
export function createWorldBridge(read,{capacity=256}={}){
 if(typeof read!=='function'||!Number.isInteger(capacity)||capacity<1||capacity>4096)throw Error('Invalid world bridge');
 let run=0,seq=0,events=[],runtime=null;
 const snapshot=()=>copy(read());
 const record=(kind,data={})=>{if(kind==='run'){run++;events=[];}const event={run,seq:++seq,kind,data:copy(data)};events.push(event);if(events.length>capacity)events.shift();};
 return Object.freeze({
  record,snapshot,
  attach(r){if(runtime)throw Error('Runtime already attached');if(!r||typeof r.view!=='function'||typeof r.steerNpc!=='function')throw Error('Invalid runtime');runtime=r;},
  detach(){if(runtime?.view().pending)throw Error('Resolve pending action before detach');runtime=null;},
  view(){return {world:snapshot(),narrative:runtime?runtime.view():null,run,seq};},
  since(cursor=0){if(!Number.isSafeInteger(cursor)||cursor<0||cursor>seq)throw Error('Invalid cursor');return {run,seq,gap:events.length?cursor<events[0].seq-1:cursor<seq,events:copy(events.filter(e=>e.seq>cursor))};}
 });
}
// No receipt is manufactured from the selected choice. The next stage must bind
// concrete actor IDs, causal action tokens and real outcomes to runtime.confirm().
