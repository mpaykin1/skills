// Serialize transitions and restore all registered domains on pre-commit failure.
export class TransitionStateTransaction {
 constructor({clock,domains,resources}) {
  this.clock=clock; this.domains=domains; this.resources=resources; this.busy=false;
  for(const d of domains) for(const k of ['capture','restore','validate']) if(typeof d[k]!=='function') throw Error(`Missing ${k}`);
 }
 async run({world,descriptors,apply}) {
  if(this.busy) throw Error('Transition already running');
  this.busy=true; const snapshots=[]; let frozen=false, staged=false, committed=false, safe=true;
  try {
   await this.clock.freeze(); frozen=true;
   for(const d of this.domains) snapshots.push([d,await d.capture()]);
   this.resources.prepare(world,descriptors); staged=true;
   await apply();
   for(const d of this.domains) if(!await d.validate()) throw Error('Invalid transition state');
   committed=true; this.resources.commit();
   return world;
  } catch(error) {
   if(committed){safe=false;throw error;}
   const failures=[];
   for(const [d,state] of snapshots.reverse()) try{await d.restore(state);}catch(e){failures.push(e);}
   if(staged) try{this.resources.rollback();}catch(e){failures.push(e);}
   if(failures.length){safe=false;throw new AggregateError([error,...failures],'Recovery incomplete; simulation remains frozen');}
   throw error;
  } finally {
   try{if(frozen&&safe)await this.clock.resume();}finally{this.busy=false;}
  }
 }
}
