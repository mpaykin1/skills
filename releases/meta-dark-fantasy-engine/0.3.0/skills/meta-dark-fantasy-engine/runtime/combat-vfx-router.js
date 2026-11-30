// Original META bridge; not the Effekseer upstream runtime.
class CombatVFXRouter {
  constructor({native=null, baked=null, limit=24}={}) {this.native=native;this.baked=baked;this.limit=limit;this.active=new Map();this.seen=new Map();this.now=0;}
  emit(e) {
    const id=e.id, cue=e.cue, pos=e.position;
    if(typeof id!=="string"||!id||typeof cue!=="string"||!Array.isArray(pos)||pos.length!==3||!pos.every(Number.isFinite)||!Number.isFinite(e.duration)||e.duration<=0||e.duration>30||this.seen.has(id)||this.seen.size>=2048) return false;
    this.seen.set(id,this.now+Math.max(e.duration,30));
    if(this.active.size>=this.limit) return false;
    for(const backend of [this.native,this.baked]) {
      if(!backend)continue;
      try {const handle=backend.spawn(e);if(handle){this.active.set(id,{backend,handle,end:this.now+e.duration,event:e});return true;}}catch(err){this.lastError=String(err);}
    }
    return false;
  }
  tick(dt) {if(!Number.isFinite(dt)||dt<0)return;this.now+=dt;
    for(const [id,fx] of this.active) if(this.now>=fx.end){try{fx.backend.stop(fx.handle);}catch{}this.active.delete(id);}
    for(const [id,until] of this.seen) if(until<=this.now)this.seen.delete(id);
    if(this.native)try{this.native.update(dt);}catch(e){this.lastError=String(e);this.disableNative();}
    this.baked?.update?.(dt);
  }
  disableNative(){const failed=this.native;this.native=null;if(!failed)return;for(const [id,f] of this.active){if(f.backend!==failed)continue;try{failed.stop(f.handle);}catch{}this.active.delete(id);/* No replay at age zero: only an age-aware approved fallback may resume. */try{const h=this.baked?.resume?.(f.event,f.event.duration-(f.end-this.now));if(h)this.active.set(id,{...f,backend:this.baked,handle:h});}catch{}}try{failed.dispose?.();}catch{}}
  draw(renderer,camera){if(this.native)try{this.native.draw(renderer,camera);}catch(e){this.lastError=String(e);this.disableNative();}}
  dispose(){for(const f of this.active.values())try{f.backend.stop(f.handle);}catch{}this.active.clear();this.seen.clear();try{this.native?.dispose?.();}catch{}this.native=null;this.baked?.dispose?.();}
}
