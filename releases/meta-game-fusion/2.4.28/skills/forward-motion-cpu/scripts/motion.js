// CPU locomotion: one fixed-step state, explicit takeoff and contact, no pose warp.
function movementInput(){let x=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+joy[0],z=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0)+joy[1],n=Math.hypot(x,z);return {x:n>.12?x/n:0,z:n>.12?z/n:0,moving:n>.12,fast:running||keys.has('ShiftLeft')||keys.has('ShiftRight')};}
const PHYS={step:1/120,gravity:9.81,launch:3.35,prep:.10,land:.13,walk:1.5,run:2.8,accel:11,brake:16};
const FLIGHT=2*PHYS.launch/PHYS.gravity;
let velocity=[0,0],jumpMotion=null,airDuration=.5,accum=0,simTime=0,landingAt=-10,landingOrigin=[0,0],jumpSerial=0,landSerial=0;
function moveWorld(dx,dz){const old=p; p=[clamp(old[0]+dx,-1.35,1.35),clamp(old[1]+dz,-6,.7)];return [p[0]-old[0],p[1]-old[1]];}
function startAction(s){if(!active||!ready)return;const input=movementInput();if(s==='attack'&&act==='jump'&&jumpMotion){if(jumpMotion.stage==='prep'){jumpMotion.queued=true;}else if(jumpMotion.stage==='flight'&&airAt<0&&FLIGHT-jumpMotion.t>=.23){airAt=clock;airDuration=Math.min(.50,FLIGHT-jumpMotion.t);}return;}
 if(act)return;
 act=s;actAt=clock;airAt=-1;
 if(s==='jump'){
  const dir=input.moving?[input.x,input.z]:[Math.sin(yaw),Math.cos(yaw)],speed=input.fast||Math.hypot(...velocity)>2.05?3.35:2.25;
  yaw=Math.atan2(dir[0],dir[1]);jumpMotion={stage:'prep',t:0,dir,speed,queued:false,start:p.slice()};jumpSerial++;velocity=[0,0];
 }else velocity=[0,0];
}
function updateMotion(dt){
 clock+=dt;simTime+=dt;const input=movementInput();let next='idle';
 if(keys.has('KeyQ'))pan=clamp(pan-dt*.5,-.5,.5);if(keys.has('KeyE'))pan=clamp(pan+dt*.5,-.5,.5);
 if(act==='attack'&&clock-actAt>=.74)act='';
 if(act==='jump'&&jumpMotion){
  const j=jumpMotion;j.t+=dt;next='jump';
  if(j.stage==='prep'){
    airHeight=0;idx=44;
    if(j.t>=PHYS.prep){j.stage='flight';j.t=0;velocity=j.dir.map(v=>v*j.speed);if(j.queued){airAt=clock;airDuration=.5;}}
  }else if(j.stage==='flight'){
    const t=Math.min(j.t,FLIGHT),prev=Math.max(0,j.t-dt),delta=t-prev;
    const moved=moveWorld(velocity[0]*delta,velocity[1]*delta);
    // Boundary contact stops the blocked component; vertical momentum is independent.
    if(Math.abs(moved[0]-velocity[0]*delta)>1e-6)velocity[0]=0;if(Math.abs(moved[1]-velocity[1]*delta)>1e-6)velocity[1]=0;
    airHeight=Math.max(0,PHYS.launch*t-.5*PHYS.gravity*t*t);
    if(airAt>=0&&clock-airAt<airDuration){next='air';idx=32+Math.min(11,Math.floor((clock-airAt)/airDuration*12));}
    else idx=45+Math.min(6,Math.floor(t/FLIGHT*7));
    if(j.t>=FLIGHT){j.stage='land';j.t=0;airHeight=0;landingAt=clock;landingOrigin=p.slice();landSerial++;airAt=-1;velocity=[0,0];next='jump';idx=52;}
  }else{airHeight=0;idx=j.t<PHYS.land*.5?52:53;if(j.t>=PHYS.land){act='';jumpMotion=null;}}
 }else if(act==='attack'){next='attack';airHeight=0;idx=32+Math.min(11,Math.floor((clock-actAt)/.74*12));}
 else{
  airHeight=0;const speed=input.fast?PHYS.run:PHYS.walk,target=[input.x*speed,input.z*speed];let dv=[target[0]-velocity[0],target[1]-velocity[1]],n=Math.hypot(...dv),limit=(input.moving?PHYS.accel:PHYS.brake)*dt;
  if(n>limit)dv=dv.map(v=>v*limit/n);velocity=velocity.map((v,i)=>v+dv[i]);
  const moved=moveWorld(velocity[0]*dt,velocity[1]*dt),dist=Math.hypot(...moved);
  if(Math.abs(moved[0]-velocity[0]*dt)>1e-6)velocity[0]=0;if(Math.abs(moved[1]-velocity[1]*dt)>1e-6)velocity[1]=0;
  if(dist>1e-6){yaw=Math.atan2(moved[0],moved[1]);next=dist/dt>2.05?'run':'walk';const [off,len]=clips[next];gait=(gait+dist/strideLengths[next])%1;idx=off+Math.min(len-1,Math.floor(gait*len));}
  else idx=Math.floor((clock-(state==='idle'?stateAt:clock))/1.8*8)%8;
 }
 if(next!==state){state=next;stateAt=clock;$('state').textContent=labels[state];}
}
