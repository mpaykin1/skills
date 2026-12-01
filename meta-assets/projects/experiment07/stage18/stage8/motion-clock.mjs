// Animation timing only. Physics owns world movement; no synthetic action or damage.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function advanceMotion(clock,{t,dt,x,z,nominal=2.6,maxSpeed=12,slow=1,paused=false}){
 if(![t,dt,x,z,nominal,maxSpeed,slow].every(Number.isFinite)||nominal<=0||maxSpeed<=0)throw Error('Invalid motion input');
 const step=paused?0:clamp(dt,0,.05);
 if(!clock.ready){clock.ready=true;clock.x=x;clock.z=z;clock.time=t;clock.phase=t;return {dt:0,time:t,phase:t,speed:0,distance:0};}
 const d=Math.hypot(x-clock.x,z-clock.z);clock.x=x;clock.z=z;
 // Ignore discontinuous movement (teleport/reset), do not advance a gait on pause.
 const distance=step>0&&d<=maxSpeed*step+.025?d:0;
 const speed=step>0?distance/step:0;
 clock.time+=step*clamp(slow,0,1);
 clock.phase+=distance/nominal;
 return {dt:step,time:clock.time,phase:clock.phase,speed,distance};
}
export function elapsedStep(dt){return Number.isFinite(dt)?clamp(dt,0,.05):.016;}
