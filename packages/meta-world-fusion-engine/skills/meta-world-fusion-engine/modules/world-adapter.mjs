// Shared runtime contract. Source-specific adapters must implement these hooks.
export class WorldAdapter {
  constructor(id,hooks){for(const k of ['prepare','attach','detach','dispose']) if(typeof hooks[k]!=='function') throw Error(`Missing ${k}`); this.id=id;this.hooks=hooks;this.state='idle';}
  async prepare(context){if(this.state==='ready'||this.state==='active')return; if(this.state!=='idle')throw Error('Invalid state');this.state='loading';try{await this.hooks.prepare(context);this.state='ready';}catch(e){this.state='idle';throw e;}}
  async attach(context){if(this.state!=='ready')throw Error('Not ready');await this.hooks.attach(context);this.state='active';}
  async detach(){if(this.state!=='active')return;await this.hooks.detach();this.state='ready';}
  update(dt,context){if(this.state==='active')this.hooks.update?.(dt,context);}
  async dispose(){await this.detach();await this.hooks.dispose();this.state='idle';}
}
export class ResourceRegistry {
  constructor(){this.entries=new Map();}
  async acquire(key,load,dispose){let e=this.entries.get(key);if(!e){e={refs:0,dispose,promise:Promise.resolve().then(load)};this.entries.set(key,e);}e.refs++;try{return await e.promise;}catch(err){if(this.entries.get(key)===e)this.entries.delete(key);throw err;}}
  async release(key){const e=this.entries.get(key);if(!e)return;if(--e.refs===0){this.entries.delete(key);await e.dispose?.(await e.promise);}}
}
// Serial transitions; previous world remains attached until next is ready.
export class WorldCoordinator {
  constructor(context){this.context=context;this.active=null;this.pending=null;this.busy=false;}
  async enter(next){if(this.busy||this.pending)throw Error('Transition busy');if(next===this.active)return;this.busy=true;try{await next.prepare(this.context);await next.attach(this.context);this.pending=next;}finally{this.busy=false;}}
  async commit(){if(this.busy||!this.pending)return;this.busy=true;try{await this.active?.detach();this.active=this.pending;this.pending=null;}finally{this.busy=false;}}
  async cancel(){if(this.busy||!this.pending)return;this.busy=true;try{await this.pending.detach();this.pending=null;}finally{this.busy=false;}}
  update(dt){this.active?.update(dt,this.context);this.pending?.update(dt,this.context);}
}
