/** Source-first menu. Approved text is data, never executable source. */
const LANG=/[А-Яа-яЁёA-Za-z]/u;
const clean=x=>typeof x==='string'?x.trim():'';
const semantic=x=>clean(x).toLowerCase().replaceAll('ё','е').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
export function indexCanon(rows) {
 const active=new Map(), seen=new Set();
 for(const row of rows) {
  const {id,rev,status,site,action}=row;
  if(!id||!Number.isSafeInteger(rev)||rev<1||seen.has(id+'@'+rev))throw Error('Invalid canon revision: '+id);
  seen.add(id+'@'+rev);
  if(!['authored','retired','pending'].includes(status)||!site||!action
   ||(status==='authored'&&(!LANG.test(clean(row.label))||!clean(row.witness)||!clean(row.effect))))throw Error('Invalid canon row: '+id);
  const prior=active.get(id);
  if(!prior||prior.rev<rev)active.set(id,Object.freeze({...row}));
 }
 const binding=new Map();
 for(const row of active.values()) {
  if(row.status!=='authored')continue;
  const key=row.site+'|'+row.action;
  if(binding.has(key))throw Error('Conflicting canon: '+key);
  binding.set(key,row);
 }
 return Object.freeze({active:Object.freeze([...active.values()]),find:(site,action)=>binding.get(site+'|'+action)});
}
export function layerCanon(index,site,choices) {
 return choices.map(choice=>{
  const row=index.find(site,choice.id);
  return row?{...choice,label:row.label,canonId:row.id,canonRev:row.rev}:choice;
 });
}
export function canonInfo(index,site,actions,baseline) {
 const approved=actions.map(x=>index.find(site,x.id)?.event).find(x=>clean(x));
 return approved||baseline;
}
/** Variants from another alternate branch do not become exhausted merely by being unavailable.
 * Callers may retire a branch only through an authored terminal outcome proving it unreachable.
 * Only prevalidated world transitions from the current choice gate can be expressed by a generator.
 */
export function allowInvention(index,rowsInScope,{settled,closedElsewhere,sourceComplete=false}) {
 if(!sourceComplete||!rowsInScope.length)return false;
 const active=new Map(index.active.map(r=>[r.id,r]));
 return rowsInScope.every(id=>{
  const r=active.get(id);
  return r?.status==='retired'||(r?.status==='authored'&&
   (settled(r.id,r.effect)||closedElsewhere(r.id,r.effect)));
 });
}
export function continuationFrom({enabled,choices,authorLabels,textFor}) {
 if(!enabled)return [];
 const used=new Set(authorLabels.map(semantic));
 const outcomes=new Set(),result=[];
 for(const c of choices){
  if(!c.changed?.length||!c.effectKey||c.kind==='observe'||outcomes.has(c.effectKey))continue;
  const label=clean(textFor(c));
  if(!LANG.test(label)||used.has(semantic(label)))continue;
  used.add(semantic(label));outcomes.add(c.effectKey);result.push({...c,label});
  if(result.length===2)break;
 }
 return result;
}
