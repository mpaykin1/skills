// Estimates are supplied by source adapters, not measured GPU memory.
export class PredictiveStreaming {
 constructor({worlds,context,budget=128*1024*1024,maxLoads=2,horizon=4,onError=()=>{}}){Object.assign(this,{worlds,context,budget,maxLoads,horizon,onError});this.cache=new Map();this.pins=new Set();this.clock=0;this.running=0;}
 pin(ids){this.pins=new Set(ids);}
 get bytes(){return [...this.cache.values()].reduce((n,e)=>n+e.bytes,0);}
 async tick(position,velocity){const now=++this.clock;const distance=w=>{let x=position.x+velocity.x*this.horizon,z=position.z+velocity.z*this.horizon;return Math.hypot(x-w.x,z-w.z);};const ranked=this.worlds.filter(w=>this.pins.has(w.id)||distance(w)<=w.radius).sort((a,b)=>Number(this.pins.has(b.id))-Number(this.pins.has(a.id))||distance(a)-distance(b));const wanted=new Set(ranked.map(w=>w.id));for(const id of wanted){const e=this.cache.get(id);if(e)e.last=now;}
 for(const w of ranked){if(this.running>=this.maxLoads)break;if(this.cache.has(w.id))continue;if(!Number.isFinite(w.bytes)||w.bytes<0||w.bytes>this.budget)continue;for(const [id,e] of [...this.cache].sort((a,b)=>a[1].last-b[1].last)){if(this.bytes+w.bytes<=this.budget)break;if(this.pins.has(id)||wanted.has(id)||e.state!=='ready'||e.adapter.state==='active')continue;e.state='evicting';try{await e.adapter.dispose();this.cache.delete(id);}catch(err){e.state='ready';this.onError(id,err);}}
 if(this.bytes+w.bytes>this.budget||this.cache.has(w.id)||this.running>=this.maxLoads)continue;const e={adapter:w.adapter,bytes:w.bytes,last:now,state:'loading'};this.cache.set(w.id,e);this.running++;Promise.resolve().then(()=>w.adapter.prepare(this.context)).then(()=>{e.state='ready';}).catch(err=>{this.cache.delete(w.id);this.onError(w.id,err);}).finally(()=>this.running--);}}
 ready(id){const e=this.cache.get(id);return e?.state==='ready'?e.adapter:null;}
}
// Distance thresholds ascend; hysteresis prevents rapid toggling at boundaries.
export function selectLOD(distance,current,thresholds,hysteresis=0.15){let level=Math.max(0,Math.min(thresholds.length,current));while(level<thresholds.length&&distance>thresholds[level]*(1+hysteresis))level++;while(level>0&&distance<thresholds[level-1]*(1-hysteresis))level--;return level;}
