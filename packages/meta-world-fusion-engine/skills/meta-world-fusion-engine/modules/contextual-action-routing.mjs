// Host supplies original action handlers; no synthetic keyboard events.
export class ContextualActionRouting {
 constructor(host){if(typeof host.actions!=='function'||typeof host.execute!=='function')throw Error('Action host required');this.host=host;this.current=new Map();this.pending=false;this.generation=0;}
 update(context){const next=new Map();for(const a of this.host.actions(context)??[]){if(typeof a.id!=='string'||!a.id||a.enabled===false||typeof a.label!=='string')continue;const key=JSON.stringify([a.world??context.active,a.id]);if(next.has(key))throw Error('Duplicate contextual action');next.set(key,{key,id:a.id,world:a.world??context.active,label:a.label,priority:Number.isFinite(a.priority)?a.priority:0});}this.current=next;return [...next.values()].sort((a,b)=>b.priority-a.priority||a.key.localeCompare(b.key));}
 clear(){this.current.clear();this.generation++;}
 async invoke(key,context){if(this.pending||!this.current.has(key))return false;this.update(context);const action=this.current.get(key);if(!action)return false;const generation=this.generation;this.pending=true;try{return (await this.host.execute(action,context,()=>generation===this.generation))!==false;}finally{this.pending=false;}}
}
