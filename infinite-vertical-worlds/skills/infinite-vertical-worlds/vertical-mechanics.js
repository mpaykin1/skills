/* Suspension deck: one damped modal degree of freedom; guided ladder with fixed-step velocity. */
(function(g){'use strict';const W=g.VerticalWorld,T=g.Traversal;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), approach=(a,b,d)=>a<b?Math.min(b,a+d):Math.max(b,a-d);
const bridge={mass:95,stiffness:10500,damping:950,riderMass:80,camber:.23,maxDeflection:.15,rail:.75};
function bridgeState(){return {q:0,v:0,time:0,load:0};}
function bridgeTick(b,load,dt){b.time+=dt;b.load=clamp(load,0,1);const F=bridge.riderMass*W.G*b.load+90*Math.sin(b.time*2.1);b.v+=(F-bridge.stiffness*b.q-bridge.damping*b.v)/bridge.mass*dt;b.q+=b.v*dt;if(Math.abs(b.q)>bridge.maxDeflection){b.q=clamp(b.q,-bridge.maxDeflection,bridge.maxDeflection);b.v=0;}return b;}
function offset(u,b,t=0){return Math.sin(Math.PI*clamp(u,0,1))*(bridge.camber-(b?b.q:.008*Math.sin(t*2.1)));}
const X=-8.7,Z=12.25,FACE=11.83,RUNG=.30,APP=1.7+1.55,SPAN=W.spacing,MAX=APP*2+SPAN;
function climbPoint(i,s){s=clamp(s,0,MAX);const base=T.tierY(i);if(s<=1.7)return {x:T.X0-s,z:T.Z0,y:base,yaw:Math.PI};if(s<APP)return {x:X,z:T.Z0+s-1.7,y:base,yaw:Math.PI/2};if(s<=APP+SPAN)return {x:X,z:Z,y:base+s-APP,yaw:-Math.PI/2};const back=s-APP-SPAN;if(back<=1.55)return {x:X,z:Z-back,y:base+SPAN,yaw:-Math.PI/2};return {x:X+back-1.55,z:T.Z0,y:base+SPAN,yaw:0};}
function climbCreate(i,dir=1){return {lower:dir>0?i:i-1,s:dir>0?0:MAX,v:0,dir,phase:0};}
function climbTick(p,input,dt){const v=clamp(input,-1,1)*(p.s>=APP&&p.s<=APP+SPAN?1.05:1.8);p.v=approach(p.v,v,dt*5);const old=p.s;p.s=clamp(p.s+p.v*dt,0,MAX);if(p.s===0||p.s===MAX)p.v=0;p.phase+=Math.abs(p.s-old);return p;}
function isClimbing(p){return p.s>=APP&&p.s<=APP+SPAN;}
function ladderDeck(i){return {x:X,y:T.tierY(i)-.20,z:(T.Z0+Z)/2,w:1.05,h:.20,d:Z-T.Z0+.22};}
g.VerticalMechanics={bridge,bridgeState,bridgeTick,offset,X,Z,FACE,RUNG,APP,SPAN,MAX,climbPoint,climbCreate,climbTick,isClimbing,ladderDeck};if(typeof module!=='undefined')module.exports=g.VerticalMechanics;
})(globalThis);
