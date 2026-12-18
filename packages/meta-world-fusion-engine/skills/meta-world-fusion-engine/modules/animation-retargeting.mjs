// Host supplies explicit semantic clip mappings and normalized phase readers.
export class AnimationRetargeting {
 constructor(host){this.host=host;this.last=null;}
 update(a,b,t,dt){
  if(!Number.isFinite(dt)||dt<0||!Number.isFinite(t))return;
  t=Math.max(0,Math.min(1,t));
  const state=this.host.read(a);if(!state||!Number.isFinite(state.phase))return;
  const phase=((state.phase%1)+1)%1;
  const clip=b?this.host.resolve(b,state.semantic):null;
  const compatible=!!clip&&this.host.compatible(a,b,state.semantic,clip);
  const w=t*t*(3-2*t);
  // Never overwrite root motion or physics; host must preserve planted contacts.
  this.host.apply({source:a,target:b,semantic:state.semantic,clip,phase,weight:compatible?w:0,contacts:state.contacts,rootMotion:false,dt});
  this.last={source:a,target:b,semantic:state.semantic,phase,weight:compatible?w:0};
 }
 snapshot(){return {last:this.last?{...this.last}:null,host:this.host.capture()};}
 restore(s){this.host.restore(s.host);this.last=s.last;}
}
