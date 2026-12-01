// Universal world clock and closed C1 trajectory. No renderer, assets or collision engine bundled.
export function closedPath(points, period, time) {
 if (!Number.isFinite(period)||period<=0||!Number.isFinite(time)||points.length<4||points.some(p=>p.length!==3||p.some(x=>!Number.isFinite(x)))) throw Error('invalid closed path');
 const n=points.length,u=((time%period+period)%period)/period*n,i=Math.floor(u),s=u-i;
 const [a,b,c,d]=[-1,0,1,2].map(k=>points[(i+k+n)%n]);
 const position=b.map((v,j)=>.5*((2*v)+(-a[j]+c[j])*s+(2*a[j]-5*v+4*c[j]-d[j])*s*s+(-a[j]+3*v-3*c[j]+d[j])*s*s*s));
 const velocity=b.map((v,j)=>.5*n/period*((-a[j]+c[j])+2*(2*a[j]-5*v+4*c[j]-d[j])*s+3*(-a[j]+3*v-3*c[j]+d[j])*s*s));
 return {position,velocity};
}
export class WorldClock {
 constructor(adapter,{step=1/60,maxSteps=5}={}) {
  if (!Number.isFinite(step)||step<=0||!Number.isInteger(maxSteps)||maxSteps<1||!['simulate','render'].every(k=>typeof adapter[k]==='function'))throw Error('invalid world adapter');
  this.adapter=adapter;this.step=step;this.maxSteps=maxSteps;this.time=0;this.acc=0;this.last=null;this.dropped=0;
 }
 tick(now) {
  if (!Number.isFinite(now))throw Error('invalid time');
  if(this.last===null){this.last=now;this.adapter.render(0,0);return;}
  const raw=Math.max(0,(now-this.last)/1000);this.last=now;const delta=Math.min(raw,this.step*this.maxSteps);this.dropped+=raw-delta;this.acc+=delta;
  let n=0;while(this.acc+1e-10>=this.step&&n<this.maxSteps){this.time+=this.step;this.adapter.simulate(this.step,this.time);this.acc=Math.max(0,this.acc-this.step);n++;}
  this.adapter.render(this.time,Math.min(1,this.acc/this.step));
 }
 resume(){this.last=null;this.acc=0;}
}
export class EventQueue {
 constructor(){this.queue=[];this.seen=new Set();}
 emit(event){if(!event.id||!event.type||!event.source||!Number.isFinite(event.time))throw Error('invalid world event');if(this.seen.has(event.id))return false;this.seen.add(event.id);this.queue.push(Object.freeze({...event}));return true;}
 drain(handle){const q=this.queue.splice(0);for(const e of q)handle(e);}
 // Call only at a deliberate full world epoch reset, after every consumer is reset.
 reset(){this.queue.length=0;this.seen.clear();}
}
