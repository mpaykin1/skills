/* A reversible optional rope crossing. Planar taut-rope pendulum + ballistic release.
   Only the current mode owns hero motion. All dimensions in metres. */
(function(g){'use strict';
const W=g.VerticalWorld,T=g.Traversal,G=W.G,L=5.5,HAND=1.42,A0=.90,A1=1.00,Z=17.0,AX=T.X0+L*Math.sin(A0),RX=AX+L*Math.sin(A1),RISE=L*(Math.cos(A0)-Math.cos(A1)),APP=Z-T.Z0,HALF=1.15;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),approach=(a,b,d)=>a<b?Math.min(b,a+d):Math.max(b,a-d);
const anchor=i=>({x:AX,y:T.tierY(i)+HAND+L*Math.cos(A0),z:Z});
function platforms(i){const y=T.tierY(i);return [{x:T.X0,y:y-.22,z:(T.Z0+Z)/2,w:1.55,h:.22,d:APP},{x:T.X0,y:y-.24,z:Z,w:2*HALF,h:.24,d:2.1},{x:RX,y:y+RISE-.24,z:Z,w:2*HALF,h:.24,d:2.1}];}
function create(i){return {i,phase:'approach',s:0,v:0,x:T.X0,y:T.tierY(i),z:T.Z0,theta:0,omega:0,length:L,vx:0,vy:0,dir:1,dist:0,falls:0,landings:0,yaw:Math.PI/2};}
function pose(p){return {x:p.x,y:p.y,z:p.z,yaw:p.yaw};}
function ropePose(p){const a=anchor(p.i);p.x=a.x+p.length*Math.sin(p.theta);p.y=a.y-HAND-p.length*Math.cos(p.theta);p.z=Z;p.vx=p.length*Math.cos(p.theta)*p.omega;p.vy=p.length*Math.sin(p.theta)*p.omega;}
function attach(p){if(!['left','right'].includes(p.phase))return false;const a=anchor(p.i),dx=p.x-a.x,dy=a.y-p.y-HAND;p.length=Math.hypot(dx,dy);p.theta=Math.atan2(dx,dy);p.omega=0;p.dir=p.phase==='left'?1:-1;p.yaw=p.dir>0?0:Math.PI;p.phase='rope';ropePose(p);return true;}
function release(p){if(p.phase!=='rope')return false;p.phase='air';return true;}
function action(p){if(p.phase==='rope')return release(p);if(p.phase==='left'||p.phase==='right'){p.castFrom=p.phase;p.castTime=0;p.dir=p.phase==='left'?1:-1;p.yaw=p.dir>0?0:Math.PI;p.phase='cast';return true;}return false;}
function floorAt(i,x,z){for(const b of platforms(i).slice(1))if(Math.abs(x-b.x)<=b.w/2-.20&&Math.abs(z-b.z)<=b.d/2-.20)return b.y+b.h;return null;}
function tick(p,input,dt){if(!(dt>0&&dt<=1/30))throw Error('fixed step');input=clamp(input,-1,1);const y=T.tierY(p.i),oldX=p.x,oldZ=p.z;
if(p.phase==='approach'){p.v=approach(p.v,input*1.8,6*dt);p.s=clamp(p.s+p.v*dt,0,APP);p.x=T.X0;p.y=y;p.z=T.Z0+p.s;if(Math.abs(p.v)>.01)p.yaw=p.v>0?Math.PI/2:-Math.PI/2;if(p.s>=APP&&p.v>=0){p.phase='left';p.v=0;}if(p.s===0&&p.v<0)p.v=0;}
else if(p.phase==='left'){if(input<0){p.phase='align';p.v=0;}}
else if(p.phase==='align'){if(input<0){let d=T.X0-p.x,step=Math.sign(d)*Math.min(Math.abs(d),1.6*dt);p.x+=step;if(Math.abs(step)>1e-6)p.yaw=step>0?0:Math.PI;if(Math.abs(d)<=1.6*dt){p.x=T.X0;p.s=APP;p.phase='approach';p.v=0;}}}
else if(p.phase==='cast'){p.castTime+=dt;if(p.castTime>=.28){p.phase=p.castFrom;attach(p);}}
else if(p.phase==='rope'){
 // Pump only via tangential work. A bounded energy-aware brake avoids overshooting the pad.
 const a=anchor(p.i),targetY=y+(p.dir>0?RISE:0)+.18,targetAngle=Math.acos(clamp((a.y-HAND-targetY)/p.length,.15,.98));
 const E=.5*(p.length*p.omega)**2+G*p.length*(1-Math.cos(p.theta)),goal=G*p.length*(1-Math.cos(targetAngle));
 let drive=0;if(input*p.dir>0){if(p.omega*p.dir>=-.0001)drive=p.dir*clamp((goal-E)*1.7,-3,1.6);else drive=p.dir*1.6;}else if(input*p.dir<0)drive=-p.dir*1.6;
 const prev=p.omega;p.omega+=(-G*Math.sin(p.theta)/p.length+drive/p.length-.035*p.omega)*dt;p.theta+=p.omega*dt;ropePose(p);
 // Automatic release only at a reachable far-pad apex, with the player's directional command.
 const dest=p.dir>0?RX:T.X0,deck=y+(p.dir>0?RISE:0);
 if(input*p.dir>0&&prev*p.dir>0&&p.omega*p.dir<=0&&Math.abs(p.x-dest)<HALF-.23&&p.y>=deck+.015)release(p);
 // Slack rope cannot continue as a rigid rod; release preserving tangent velocity.
 if(G*Math.cos(p.theta)+p.length*p.omega*p.omega<0)release(p);
}
else if(p.phase==='air'){const oldY=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt-.5*G*dt*dt;p.vy-=G*dt;const f=floorAt(p.i,p.x,p.z);if(f!==null&&p.vy<=0&&oldY>=f&&p.y<=f){p.y=f;p.vx=p.vy=0;p.phase=p.x<AX?'left':'right';p.landings++;}else if(p.y<y-6){p.x=T.X0;p.y=y;p.z=Z;p.s=APP;p.phase='left';p.vx=p.vy=p.v=0;p.falls++;}}
let ds=Math.hypot(p.x-oldX,p.z-oldZ);if(ds<.5)p.dist+=ds;return p;}
function atHub(p){return p.phase==='approach'&&p.s<1e-7&&Math.abs(p.v)<.01;}
g.Grapple={L,HAND,Z,AX,RX,RISE,APP,HALF,anchor,platforms,create,pose,action,tick,atHub,floorAt};if(typeof module!=='undefined')module.exports=g.Grapple;
})(globalThis);
