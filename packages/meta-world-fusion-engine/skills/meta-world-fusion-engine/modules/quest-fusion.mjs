// Quest progress is derived from authoritative narrative events, never duplicated.
export class QuestFusion {
 constructor(compiled, quests=[]){
  const ids=new Set(compiled.rules.map(r=>r.id));this.quests=new Map();
  for(const q of quests){if(typeof q.id!=='string'||!q.id||this.quests.has(q.id)||!Array.isArray(q.steps)||!q.steps.length)throw Error('Invalid quest');
   const steps=q.steps.map(s=>{const alternatives=[...new Set(Array.isArray(s)?s:[s])];if(!alternatives.length||alternatives.some(id=>!ids.has(id)))throw Error('Unknown quest event');return alternatives;});
   this.quests.set(q.id,{id:q.id,title:q.title??q.id,steps});}
  this.rules=new Map(compiled.rules.map(r=>[r.id,r]));
 }
 bind(narrative){this.narrative=narrative;return this;}
 journal(world){if(!this.narrative)return [];const engine=this.narrative.engine,s=engine.snapshot();const done=id=>Object.hasOwn(s.completed,id);
  return [...this.quests.values()].map(q=>{const steps=q.steps.map(ids=>({done:ids.some(done),available:ids.filter(id=>engine.available(id)).map(id=>({id,world:this.rules.get(id).world??null})),alternatives:[...ids]}));const completed=steps.filter(x=>x.done).length;const next=steps.find(x=>!x.done);return {id:q.id,title:q.title,completed,total:steps.length,complete:completed===steps.length,next:next?.available??[],local:next?.available.filter(x=>x.world===world)??[],steps};});
 }
}
