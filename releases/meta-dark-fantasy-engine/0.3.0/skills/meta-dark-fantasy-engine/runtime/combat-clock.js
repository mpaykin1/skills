/* Original dependency-free combat-event scheduler. One monotonic simulation clock. */
class CombatClock {
  constructor(emit, limit=128){this.emit=emit;this.limit=limit;this.now=0;this.active=new Map();}
  cast(id,events){if(this.active.has(id)||this.active.size>=this.limit)return false;
    if(!Array.isArray(events)||!events.length||events.some(e=>!Number.isFinite(e.at)||e.at<0))return false;
    this.active.set(id,{start:this.now,i:0,events:events.slice().sort((a,b)=>a.at-b.at),hits:new Set()});return true;}
  tick(dt){if(!Number.isFinite(dt)||dt<0)return;this.now+=dt;
    for(const [id,c] of this.active){while(c.i<c.events.length&&c.events[c.i].at<=this.now-c.start){const e=c.events[c.i++];this.emit({...e,castId:id,time:c.start+e.at});}if(c.i===c.events.length)this.active.delete(id);}}
  hit(id,target){const c=this.active.get(id);if(!c||c.hits.has(target))return false;c.hits.add(target);return true;}
  cancel(id){this.active.delete(id);}
}
