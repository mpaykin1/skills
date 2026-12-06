/* Original deterministic guided traversal. All dimensions metres, time seconds. */
(function(g){'use strict';
const W=g.VerticalWorld||(typeof require!=='undefined'?require('./world.js'):null);
const STEP=.3,TREAD=.5,N=30,FLIGHT=N*TREAD,LANE=2.6,WIDTH=1.45,X0=-7,X1=X0+FLIGHT,Z0=10.7,Z1=Z0+LANE,BASE=.8,LX=-13.5,LINK=X0-LX,LEN=2*(FLIGHT+LANE),R=.24,MAX_STEP=.32;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function tierY(i){return W.height(i)+BASE;}
function stairs(i,s){s=clamp(s,0,LEN);let y=tierY(i),x,z,yaw;const nstep=d=>clamp(Math.ceil((d-1e-8)/TREAD),0,N)*STEP;
 if(s<=FLIGHT){x=X0+s;z=Z0;y+=s>=FLIGHT-WIDTH/2?N*STEP:nstep(s);yaw=0;}
 else if(s<=FLIGHT+LANE){x=X1;z=Z0+s-FLIGHT;y+=N*STEP;yaw=Math.PI/2;}
 else if(s<=2*FLIGHT+LANE){const d=s-FLIGHT-LANE;x=X1-d;z=Z1;y+=N*STEP+(d>=FLIGHT-WIDTH/2?N*STEP:nstep(d));yaw=Math.PI;}
 else{x=X0;z=Z1-(s-2*FLIGHT-LANE);y+=2*N*STEP;yaw=-Math.PI/2;}
 return {x,y,z,yaw};}
function link(i,s){return {x:X0-clamp(s,0,LINK),y:tierY(i),z:Z0,yaw:Math.PI};}
function route(i){const y=tierY(i),out=[];const b=(x,yy,z,w,h,d)=>out.push({x,y:yy,z,w,h,d});
 for(let j=0;j<N;j++){b(X0+(j+.5)*TREAD,y+(j+1)*STEP-.22,Z0,TREAD,.22,WIDTH);b(X1-(j+.5)*TREAD,y+N*STEP+(j+1)*STEP-.22,Z1,TREAD,.22,WIDTH);}
 // Turn landings extend only outwards from the adjacent flight; no raised deck intrudes into its tread.
 b(X1,y+N*STEP-.22,(Z0+Z1)/2,WIDTH,.22,LANE+WIDTH);
 b(X0,y+2*N*STEP-.22,(Z0+Z1)/2,WIDTH,.22,LANE+WIDTH);
 b((X0+LX)/2,y-.24,Z0,LINK,.24,WIDTH);b(LX,y-.24,Z0,1.6,.24,1.7);
 return out;}
const SPEED=2.7,ACCEL=7,BRAKE=10,LSPEED=1.15,LACCEL=.8,LIFT_BASE_MASS=160;
function liftPower(i,seed=42,mass=LIFT_BASE_MASS){let p=W.plan(seed,i),available=1000*W.G*p.lake.Q*W.spacing*.65,required=mass*W.G*LSPEED+350;return {available,required,ok:available>=required};}
function create(i=0){return {tier:i,mode:'stairs',s:0,v:0,dir:1,liftY:tierY(i),liftV:0,liftTarget:tierY(i),liftStart:i,liftCargoMass:0,time:0,walkDistance:0,gateDir:0};}
function pose(p){if(p.mode==='stairs'){const q=stairs(p.tier,p.s);q.yaw+=p.dir<0?Math.PI:0;return q;}if(p.mode==='link'){const q=link(p.tier,p.s);q.yaw+=p.dir<0?Math.PI:0;return q;}return {x:LX,y:p.liftY,z:Z0,yaw:p.dir<0?0:Math.PI};}
function approach(a,b,d){return a<b?Math.min(b,a+d):Math.max(b,a-d);}
function switchRoute(p,choice){if(Math.abs(p.v)>.08||Math.abs(p.liftV)>.01)return false;
 if(p.mode==='stairs'&&p.s<.001&&choice==='lift'){p.mode='link';p.s=0;p.v=0;p.gateDir=0;return true;}
 if(p.mode==='link'&&p.s<.001&&choice==='stairs'){p.mode='stairs';p.s=0;return true;}
 if(p.mode==='link'&&p.s>LINK-.001&&choice==='lift'){p.mode='lift';p.s=0;p.liftY=tierY(p.tier);p.liftTarget=p.liftY;p.liftStart=p.tier;return true;}
 if(p.mode==='lift'&&p.liftY===p.liftTarget&&choice==='stairs'){p.mode='link';p.s=LINK;p.v=0;p.gateDir=0;return true;}return false;}
function setLiftCargo(p,mass) {
 if(p.mode!=='lift'||p.liftY!==p.liftTarget||p.liftV!==0||!Number.isFinite(mass)||mass<0)return false;
 p.liftCargoMass=mass;
 return true;
}
function tick(p,input,dt,seed=42){if(!(dt>0&&dt<=1/30))throw Error('fixed step required');input=clamp(input,-1,1);p.time+=dt;
 if(p.mode==='lift'){
  if(p.gateDir){if(Math.sign(input)===p.gateDir)return p;p.gateDir=0;}if(p.liftY===p.liftTarget&&p.liftV===0&&input!==0){let i=input>0?p.tier:p.tier-1;if(liftPower(i,seed,LIFT_BASE_MASS+(p.liftCargoMass??0)).ok){p.liftStart=p.tier;p.liftTarget=tierY(p.tier+Math.sign(input));}}
  const d=p.liftTarget-p.liftY,sg=Math.sign(d),target=sg*Math.min(LSPEED,Math.sqrt(2*LACCEL*Math.abs(d)));p.liftV=approach(p.liftV,target,LACCEL*dt);const dy=p.liftV*dt;
  if(Math.abs(d)<=Math.abs(dy)+1e-8){if(sg)p.gateDir=sg;p.liftY=p.liftTarget;p.liftV=0;p.tier=Math.round((p.liftY-BASE)/W.spacing);}else p.liftY+=dy;
  return p;}
 let before=pose(p),max=p.mode==='stairs'?LEN:LINK;if(p.gateDir){if(Math.sign(input)===p.gateDir)return p;p.gateDir=0;}
 const target=input*SPEED;p.v=approach(p.v,target,(input===0?BRAKE:ACCEL)*dt);let ds=p.v*dt;if(Math.abs(p.v)>.05)p.dir=Math.sign(p.v);
 if(p.mode==='stairs'){let s=p.s+ds;if(s>=LEN&&ds>0){p.tier++;s=0;p.v=0;p.gateDir=1;}else if(s<=0&&ds<0){if(p.s>0){s=0;p.v=0;p.gateDir=-1;}else{p.tier--;s+=LEN;}}p.s=clamp(s,0,LEN);const after=pose(p);if(Math.abs(after.y-before.y)>MAX_STEP+1e-6){throw Error('step height exceeded');}}
 else{let s=clamp(p.s+ds,0,max);if(s===0||s===max)p.v=0;p.s=s;}
 p.walkDistance+=Math.abs(ds);return p;}
// Non-actor geometry helper: occupied deck, rail and mechanism state in world coordinates.
function platformAt(i,t){let period=2*W.spacing/LSPEED+4,u=((t+i*1.7)%period+period)%period,travel=W.spacing/LSPEED;return tierY(i)+(u<2?0:u<2+travel?(u-2)*LSPEED:u<4+travel?W.spacing:Math.max(0,W.spacing-(u-4-travel)*LSPEED));}
function simulate(seed,start,steps,input){const p=create(start);let maxDy=0,prev=pose(p);for(let k=0;k<steps;k++){tick(p,input,1/60,seed);const q=pose(p);maxDy=Math.max(maxDy,Math.abs(q.y-prev.y));prev=q;}return {p,pose:prev,maxDy};}
const api={STEP,TREAD,N,FLIGHT,LANE,WIDTH,X0,X1,Z0,Z1,BASE,LX,LINK,LEN,R,MAX_STEP,SPEED,LSPEED,stairs,link,route,tierY,create,pose,tick,switchRoute,liftPower,setLiftCargo,platformAt,simulate};g.Traversal=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
