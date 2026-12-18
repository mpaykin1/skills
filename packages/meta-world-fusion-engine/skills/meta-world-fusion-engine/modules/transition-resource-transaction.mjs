// Stage destination resources without releasing the currently visible world.
export class TransitionResourceTransaction {
 constructor(pool){this.pool=pool;this.active=null;this.pending=null;}
 prepare(world,descriptors){
  if(this.pending)throw Error('Transition already pending');
  const leases=new Map();
  try{for(const d of descriptors){if(leases.has(d.key))throw Error('Duplicate resource key');leases.set(d.key,this.pool.acquire(d));}}
  catch(error){for(const l of leases.values())l.release();throw error;}
  this.pending={world,leases};return this.pending;
 }
 get(key,side='pending'){return this[side]?.leases.get(key)?.value;}
 commit(){if(!this.pending)throw Error('No pending transition');const old=this.active;this.active=this.pending;this.pending=null;for(const l of old?.leases.values()??[])l.release();return this.active.world;}
 rollback(){const p=this.pending;this.pending=null;for(const l of p?.leases.values()??[])l.release();return this.active?.world;}
 close(){this.rollback();const a=this.active;this.active=null;for(const l of a?.leases.values()??[])l.release();}
}
