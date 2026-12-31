// CQ R7: deterministic, bounded, authority-sequenced quest objective state.
// Source concept: CodingQuests QuestManager + GameEvents, MIT in vendor/LICENSE.
// Host must provide a single verified authoritative ordered event stream. No reward side effects here.
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_.-]{1,64}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const int=(x,lo,hi)=>Number.isSafeInteger(x)&&x>=lo&&x<=hi;
const types=new Set(['item_collected','enemy_killed','area_entered','npc_talked_to']);
const clone=x=>JSON.parse(JSON.stringify(x));
export class QuestLedger{
 constructor(scope,defs,limit=4096){
  if(!id(scope)||!Array.isArray(defs)||defs.length<1||defs.length>64||!int(limit,1,4096))throw Error('bad scope/defs');
  this.scope=scope;this.limit=limit;this.defs=clone(defs);this.history=[];this.state=Object.create(null);
  for(const q of this.defs){
   if(!id(q.id)||Object.hasOwn(this.state,q.id)||!Array.isArray(q.requires)||!Array.isArray(q.objectives)||q.objectives.length<1||q.objectives.length>32||typeof q.auto!=='boolean')throw Error('bad quest');
   if(new Set(q.requires).size!==q.requires.length||!q.requires.every(id))throw Error('bad prerequisites');
   const counts=Object.create(null);
   for(const o of q.objectives){if(!id(o.id)||!id(o.value)||!types.has(o.type)||!int(o.need,1,1000000)||typeof o.optional!=='boolean'||Object.hasOwn(counts,o.id))throw Error('bad objective');counts[o.id]=0}
   if(!q.objectives.some(o=>!o.optional))throw Error('no required objective');
   this.state[q.id]={state:'unavailable',counts};
  }
  const ancestors=new Set(),done=new Set();const visit=q=>{if(ancestors.has(q.id))throw Error('quest dependency cycle');if(done.has(q.id))return;ancestors.add(q.id);for(const r of q.requires){const d=this.defs.find(x=>x.id===r);if(!d)throw Error('unknown prerequisite');visit(d)}ancestors.delete(q.id);done.add(q.id)};this.defs.forEach(visit);this.refresh();
 }
 refresh(){for(const q of this.defs)if(this.state[q.id].state==='unavailable'&&q.requires.every(r=>this.state[r].state==='completed'))this.state[q.id].state='available'}
 ready(q){return q.objectives.every(o=>o.optional||this.state[q.id].counts[o.id]>=o.need)}
 finish(q){this.state[q.id].state='completed';this.refresh()}
 apply(e){
  if(!e||e.scope!==this.scope||!int(e.seq,1,this.limit)||e.seq!==this.history.length+1)return false;
  let action;
  if(e.kind==='start'||e.kind==='complete'){
   const q=this.defs.find(x=>x.id===e.quest);if(!q)return false;
   if(e.kind==='start'&&this.state[q.id].state==='available')action=()=>{this.state[q.id].state='active'};
   if(e.kind==='complete'&&this.state[q.id].state==='active'&&this.ready(q))action=()=>this.finish(q);
  }else if(e.kind==='event'&&types.has(e.type)&&id(e.value)&&int(e.count,1,1000000)){
   action=()=>{const active=this.defs.filter(q=>this.state[q.id].state==='active');for(const q of active){for(const o of q.objectives)if(e.type===o.type&&e.value===o.value)this.state[q.id].counts[o.id]=Math.min(o.need,this.state[q.id].counts[o.id]+e.count)}
    for(const q of active)if(q.auto&&this.ready(q))this.finish(q)};
  }
  if(!action)return false;
  // Record normalized payload only, never host callbacks. Completing creates state, not a reward dispatch.
  const event=e.kind==='event'?{scope:e.scope,seq:e.seq,kind:e.kind,type:e.type,value:e.value,count:e.count}:{scope:e.scope,seq:e.seq,kind:e.kind,quest:e.quest};
  action();this.history.push(event);return true;
 }
 snapshot(){return clone({version:1,scope:this.scope,cursor:this.history.length,states:this.state,earned:this.defs.filter(q=>this.state[q.id].state==='completed').map(q=>this.scope+':'+q.id),journal:this.history})}
 static restore(scope,defs,saved,limit=4096){const l=new QuestLedger(scope,defs,limit);if(saved?.version!==1||saved.scope!==scope||!Array.isArray(saved.journal)||saved.cursor!==saved.journal.length)throw Error('bad save');for(const e of saved.journal)if(!l.apply(e))throw Error('invalid journal');const actual=l.snapshot();const eq=(a,b)=>typeof a===typeof b&&(a===null||b===null||typeof a!=='object'?a===b:Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&eq(a[k],b[k])));if(!eq(actual,saved))throw Error('save mismatch');return l}
}
