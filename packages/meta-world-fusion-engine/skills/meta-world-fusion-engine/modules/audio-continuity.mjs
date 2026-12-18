// Host-owned audio buses; no decoding, duplication or autoplay.
export class AudioContinuity {
 constructor(host,{fadeSeconds=.12}={}){this.host=host;this.fadeSeconds=Math.max(.02,fadeSeconds);this.levels=new Map();}
 update(active,next,weight){
  const t=Number.isFinite(weight)?Math.max(0,Math.min(1,weight)):0;
  const desired=new Map([[active,next?Math.cos(t*Math.PI/2):1]]);
  if(next)desired.set(next,Math.sin(t*Math.PI/2));
  for(const id of this.levels.keys())if(!desired.has(id))desired.set(id,0);
  for(const [id,gain] of desired){if(this.levels.get(id)===gain)continue;this.host.setWorldGain(id,gain,this.fadeSeconds);this.levels.set(id,gain);}
 }
 snapshot(){return [...this.levels];}
 restore(snapshot){const target=new Map(snapshot);for(const id of this.levels.keys())if(!target.has(id))this.host.setWorldGain(id,0,this.fadeSeconds);for(const [id,gain] of target)this.host.setWorldGain(id,gain,this.fadeSeconds);this.levels=target;}
}
// Web Audio helper: preserve current automation value when reversing a fade.
export function rampGain(param,context,value,seconds=.12){const now=context.currentTime;if(typeof param.cancelAndHoldAtTime==='function')param.cancelAndHoldAtTime(now);else{const current=param.value;param.cancelScheduledValues(now);param.setValueAtTime(current,now);}param.linearRampToValueAtTime(value,now+Math.max(.02,seconds));}
