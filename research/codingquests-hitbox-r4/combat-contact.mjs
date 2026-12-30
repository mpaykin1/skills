// Source-derived from CodingQuests godot-hitbox-hurtbox MIT, pinned 7ccc109...; original META actor-level deterministic contract.
// Caller supplies ACTUAL physics overlap observations; this is not an overlap detector.
const SAFE=9007199254740991, CAP=128, MAX_CONTACTS=512, MAX_DAMAGE=100000000;
const int=(v,lo,hi)=>Number.isSafeInteger(v)&&v>=lo&&v<=hi;
const vec=v=>Array.isArray(v)&&v.length===2&&v.every(x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=1e7);
export class CombatContacts {
 constructor(){this.tick=0;this.seq=0;this.lastActorId=0;this.actors=new Map();this.attacks=new Map();}
 addActor(id,team,hp,armor=1000){if(!int(id,1,SAFE)||!int(team,1,255)||!int(hp,1,MAX_DAMAGE)||!int(armor,0,4000)||id<=this.lastActorId||this.actors.has(id)||this.actors.size>=CAP)return false;this.actors.set(id,{id,team,hp,max:hp,armor,immune:0,last:0});this.lastActorId=id;return true}
 removeActor(id){if(!this.actors.has(id))return false;this.actors.delete(id);this.attacks.delete(id);for(let a of this.attacks.values())a.hit.delete(id);return true}
 begin(id,epoch,t,w,a,r,damage,knockback,iframes,pause){
  const h=this.actors.get(id);if(!h||h.hp<=0||!int(epoch,1,SAFE)||epoch<=h.last||!int(t,this.tick,SAFE-1000)||!int(w,0,240)||!int(a,1,240)||!int(r,0,240)||!int(damage,1,MAX_DAMAGE)||!int(knockback,0,1000000)||!int(iframes,0,240)||!int(pause,0,200000))return false;
  const prev=this.attacks.get(id);if(prev&&t<prev.done)return false;this.tick=t;h.last=epoch;this.attacks.set(id,{id,epoch,active:t+w,end:t+w+a,done:t+w+a+r,damage,knockback,iframes,pause,hit:new Set()});return true;
 }
 cancel(id,epoch,t){if(!int(t,this.tick,SAFE-1000))return false;let a=this.attacks.get(id);if(!a||a.epoch!==epoch)return false;this.tick=t;this.attacks.delete(id);return true}
 armor(id,permille){let h=this.actors.get(id);if(!h||!int(permille,0,4000))return false;h.armor=permille;return true}
 invulnerable(id,ticks){let h=this.actors.get(id);if(!h||!int(ticks,0,240))return false;h.immune=Math.max(h.immune,this.tick+ticks);return true}
 valid(c){return c&&int(c.attacker,1,SAFE)&&int(c.target,1,SAFE)&&int(c.epoch,1,SAFE)&&int(c.collider,1,SAFE)&&vec(c.contact)&&vec(c.dir)}
 process(t,contacts){
  if(!int(t,this.tick,SAFE-1000)||!Array.isArray(contacts)||contacts.length>MAX_CONTACTS||!contacts.every(c=>this.valid(c)))return null;
  // Canonical ordering makes duplicate Area2D and input order deterministic. Stable IDs are host-owned.
  let cs=contacts.slice().sort((a,b)=>a.attacker-b.attacker||a.epoch-b.epoch||a.target-b.target||a.collider-b.collider||a.contact[0]-b.contact[0]||a.contact[1]-b.contact[1]||a.dir[0]-b.dir[0]||a.dir[1]-b.dir[1]);this.tick=t;let out=[];
  for(let [id,a] of this.attacks)if(t>=a.done)this.attacks.delete(id);
  for(let c of cs){let u=this.actors.get(c.attacker),v=this.actors.get(c.target),a=this.attacks.get(c.attacker);
   if(!u||!v||!a||u.hp<=0||v.hp<=0||u.id===v.id||u.team===v.team||a.epoch!==c.epoch||t<a.active||t>=a.end||t<v.immune||a.hit.has(v.id))continue;
   let damage=Math.floor(a.damage*v.armor/1000);if(damage<=0||this.seq>=SAFE)continue;let old=v.hp;v.hp=Math.max(0,v.hp-damage);v.immune=Math.max(v.immune,t+a.iframes);a.hit.add(v.id);
   let dx=c.dir[0],dy=c.dir[1],len=Math.hypot(dx,dy);if(len<1e-4){dx=u.id<v.id?1:-1;dy=0;len=1}
   out.push({event:++this.seq,tick:t,attacker:u.id,target:v.id,epoch:a.epoch,damage:old-v.hp,hp:v.hp,killed:v.hp===0,knockback:a.knockback,pause:a.pause,contact:c.contact.slice(),dir:[dx/len,dy/len]});
  }
  return out;
 }
 snapshot(){return {tick:this.tick,seq:this.seq,lastActorId:this.lastActorId,actors:[...this.actors.values()].sort((a,b)=>a.id-b.id).map(a=>({...a})),attacks:[...this.attacks.values()].sort((a,b)=>a.id-b.id).map(a=>({...a,hit:[...a.hit].sort((a,b)=>a-b)}))}}
}
// Dispatch only accepted committed events. No world clock ownership.
export class ImpactDispatcher {
 constructor(){this.last=0}
 dispatch(events,lease,sparks,callback){if(!Array.isArray(events))return false;for(let e of events){if(!e||!Number.isSafeInteger(e.event)||e.event<=this.last)continue;this.last=e.event;if(e.pause>0)lease.begin([e.attacker,e.target],e.pause,Math.round(e.tick*1000000/120));sparks.emit(e.event,e.contact,e.dir);if(callback)callback(e)}return true}
}
