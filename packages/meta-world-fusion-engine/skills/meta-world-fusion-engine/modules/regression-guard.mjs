// Runtime invariants; fail closed rather than silently corrupting a world.
export class RegressionGuard {
 constructor(host){this.host=host;this.failure=null;}
 check(runtime){
  const p=runtime.motion?.position;
  if(!runtime.active||!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite))throw Error('Invalid active player/world');
  if(!this.host.physics.ready(p)||!this.host.physics.safe(p))throw Error('Unsafe player position');
  if(runtime.next){const w=runtime.field?.weight(p[0],p[2]);if(!Number.isFinite(w)||w<0||w>1)throw Error('Invalid transition weight');if(runtime.next.id===runtime.active.id)throw Error('Duplicate world');}
  if(this.host.regressionCheck&&this.host.regressionCheck(runtime)!==true)throw Error('Host invariant failed');
  return true;
 }
 trip(error){this.failure=error;this.host.onError?.(error);}
 get blocked(){return this.failure!==null;}
}
