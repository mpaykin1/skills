// Read-only guidance over authoritative causality state; never invent completion.
export class NarrativeDirector {
 constructor(compiled,{metadata={},endings=[]}={}){this.compiled=compiled;this.metadata=metadata;this.endings=endings;}
 bind(narrative){this.narrative=narrative;return this;}
 guidance(world){if(!this.narrative)return null;const engine=this.narrative.engine,s=engine.snapshot();const finished=this.endings.filter(id=>Object.hasOwn(s.completed,id));const available=this.compiled.rules.filter(r=>engine.available(r.id));const rank=r=>Number.isFinite(this.metadata[r.id]?.priority)?this.metadata[r.id].priority:0;const options=available.sort((a,b)=>Number(b.world===world)-Number(a.world===world)||rank(b)-rank(a)||a.id.localeCompare(b.id)).map(r=>({id:r.id,world:r.world??null,group:r.group??null,hint:this.metadata[r.id]?.hint??null}));return {finished,options,local:options.filter(r=>r.world===world),remote:options.filter(r=>r.world!==world),stalled:!finished.length&&!options.length};}
 signal(world,event){return this.narrative.signal(world,event);}
}
