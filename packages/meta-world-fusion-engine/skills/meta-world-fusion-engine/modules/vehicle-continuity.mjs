// Host owns vehicle physics; runtime owns the single movement path.
export class VehicleContinuity {
 constructor(host){this.host=host;}
 read(){const v=this.host.read();if(v==null)return null;if(typeof v.id!=='string'||!v.id||!Array.isArray(v.velocity)||v.velocity.length!==3||!v.velocity.every(Number.isFinite))throw Error('Invalid vehicle state');return v;}
 velocity(input,context){const v=this.read();if(!v)return null;const result=this.host.drive(v,input,context);if(!Array.isArray(result)||result.length!==3||!result.every(Number.isFinite))throw Error('Invalid vehicle velocity');return result;}
 permits(from,to){const v=this.read();return !v||this.host.compatible(v,from,to)===true;}
 sync(motion){const v=this.read();if(v)this.host.apply(v,{position:[...motion.position],velocity:[...motion.velocity]});}
 snapshot(){return this.host.capture();}
 restore(state){this.host.restore(state);}
}
