// Original NPC-02 rooftop resident. Source: NOCTURNE unified 0.22; root and animation share one fixed simulation step.
function createRoofResident(roof,meta){
 const a={x:roof.x-.62,y:roof.y,z:roof.z,v:0,dir:1,phase:0,mode:'idle',elapsed:0,turns:0,stops:0,travel:0};
 const half=roof.half,accel=2.7,stride=meta.stride;
 function set(mode){a.mode=mode;a.elapsed=0;}
 function stop(){const pose=meta.poses[Math.round(a.phase*meta.poses.length)%meta.poses.length];let key=null,best=Infinity;for(const [k,q] of Object.entries(meta.stops)){let cost=0;for(let i=0;i<2;i++){cost+=(pose[i].stance!==q[i].stance?1:0)+2*Math.abs(pose[i].ankle[2]-q[i].ankle[2])+3*Math.abs(pose[i].sole_y-q[i].sole_y);}if(cost<best){key=k;best=cost;}}a.v=0;a.stops++;set(key);}
 function step(dt){a.elapsed+=dt;if(a.mode==='idle'){if(a.elapsed>=.65)set('walk20');return;}if(a.mode.startsWith('stop22_')){if(a.elapsed>=6/16)set('turn22');return;}if(a.mode==='turn22'){if(a.elapsed>=24/30){a.dir*=-1;a.turns++;set('idle');}return;}
 const end=roof.x+a.dir*half,remain=Math.max(0,(end-a.x)*a.dir),speed=Math.abs(a.v),target=Math.min(stride,Math.max(0,Math.sqrt(2*accel*remain)-accel*dt));const next=Math.max(0,speed+Math.max(-accel*dt,Math.min(accel*dt,target-speed)));const d=Math.min(remain,(speed+next)*dt*.5);a.x+=a.dir*d;a.v=a.dir*next;a.phase=(a.phase+d/stride)%1;a.travel+=d;if(remain-d<.008&&next<.05||remain-d<1e-6){stop();}}
 return {step,state:()=>({...a}),pose(){return {mode:a.mode,phase:a.mode==='walk20'?a.phase:a.elapsed,flip:a.dir<0};}};
}
