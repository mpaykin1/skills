/* Shared shore surface and bounded local character solver. No external dependencies. */
(function(g){'use strict';const W=g.VerticalWorld,T=g.Traversal,V=g.Voyage;
const seed=42,R=.22,H=1.28,STEP=.32,DT=1/60;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), approach=(a,b,d)=>a<b?Math.min(b,a+d):Math.max(b,a-d);
function shape(x,z,i){const a=Math.atan2(z/9,x/15),r=Math.hypot(x/15,z/9);return r-(.94+.10*Math.sin(a*5+i*.51)+.045*Math.cos(a*11+i*1.7));}
function surface(i,x,z,p=W.plan(seed,i)){let r=Math.hypot(x/15,z/9),s=shape(x,z,i),ravine=(Math.abs(x-p.lake.outlet.x)<2.6||Math.abs(x-p.lake.inlet.x)<2.8)&&z>3.8,water=r<.70||ravine;let y=water?.06:.6+3.2*Math.max(0,r-.68)+.4*Math.sin(x*.85+z*.73+i);if(!water){const d=corridorDistance(x,z);const mix=clamp((d-1.05)/1.8,0,1);y=.8+(y-.8)*mix;}return {inside:s<=0,water,ravine,r,s,y};}
const AX=-7,AZ=4.03,BX=-11.65,BZ=0,DX=BX-AX,DZ=BZ-AZ,L=Math.hypot(DX,DZ),UX=DX/L,UZ=DZ/L,BW=1.55;
function corridorDistance(x,z){let u=clamp((x-AX)*UX+(z-AZ)*UZ,0,L),d=Math.hypot(x-AX-u*UX,z-AZ-u*UZ);return d;}
function bridgeGeometry(i,x,z,dynamic=null,t=0){const dx=x-AX,dz=z-AZ,u=dx*UX+dz*UZ,v=-dx*UZ+dz*UX;if(u<-.25||u>L+.35||Math.abs(v)>BW/2)return null;const f=clamp(u/L,0,1),end=surface(i,BX,BZ).y;return W.height(i)+.8+(end-.8)*f+(g.VerticalMechanics?g.VerticalMechanics.offset(f,dynamic,t):0);}
function bridge(i,x,z,dynamic=null,t=0){if(dynamic?.buildClosedTier===i)return null;return bridgeGeometry(i,x,z,dynamic,t);}
function bridgePoint(i,u,v,dynamic=null,t=0){const x=AX+u*UX-v*UZ,z=AZ+u*UZ+v*UX;return {x,z,y:bridgeGeometry(i,x,z,dynamic,t)};}
function props(i,p=W.plan(seed,i)){let a=[];for(let side of [-1,1]){const x=side*(10.7+W.hash(i,side+22)*.8),z=-3+W.hash(i,side+70)*2,q=surface(i,x,z,p);if(q.s<-.04&&q.r>.70)a.push({kind:'house',x,z,y:q.y,w:2.98,d:2.78,h:2});}for(let j=0;j<9;j++){let angle=2*Math.PI*(j+.2*W.hash(i,j+81))/9,x=Math.cos(angle)*12.8,z=Math.sin(angle)*7,r=surface(i,x,z,p);if(r.s<-.03&&!(Math.abs(x-p.lake.outlet.x)<3&&z>3.8)){let h=j%2?3.5:2.35;a.push({kind:'tree',x,z,y:r.y,h,r:h*.073});}}return a.filter(o=>{const margin=o.kind==='house'?2.4:1.15;return corridorDistance(o.x,o.z)>margin&&!V.decks(i).some(b=>Math.abs(o.x-b.x)<b.w/2+margin&&Math.abs(o.z-b.z)<b.d/2+margin);});}
// One bounded collision context; rebuilt only when entering another tier.
function context(i,dynamic=null){const p=W.plan(seed,i);return {i,p,dynamic,base:W.height(i),props:props(i,p),decks:V.decks(i),boxes:[...V.decks(i),g.VerticalMechanics.ladderDeck(i),...T.route(i).filter(b=>b.y+b.h<=W.height(i)+1.12)]};}
function footprint(q,x,z){let top=-Infinity;const t=surface(q.i,x,z,q.p);if(t.inside&&!t.water&&!q.decks.some(b=>Math.abs(x-b.x)<b.w/2+.3&&Math.abs(z-b.z)<b.d/2+.3))top=q.base+t.y;const b=bridge(q.i,x,z,q.dynamic);if(b!==null)top=Math.max(top,b);for(const box of q.boxes)if(Math.abs(x-box.x)<=box.w/2&&Math.abs(z-box.z)<=box.d/2)top=Math.max(top,box.y+box.h);return top;}
function ground(q,x,z){return footprint(q,x,z);}
function blocked(q,x,z,y){for(const o of q.props){if(y+H<q.base+o.y||y>q.base+o.y+o.h)continue;if(o.kind==='tree'){if(Math.hypot(x-o.x,z-o.z)<o.r+R)return true;}else if(Math.abs(x-o.x)<o.w/2+R&&Math.abs(z-o.z)<o.d/2+R)return true;}return false;}
function init(a,i,dynamic=null){a.y=W.height(i)+.8;a.vy=0;a.grounded=true;a.run=0;a.jump=false;a.safe={x:a.x,y:a.y,z:a.z};a.falls=0;a.ctx=context(i,dynamic);}
function tick(a,i,up,turn,jump,dt,dynamic=null){if(!(dt>0&&dt<=1/30))throw Error('fixed step');if(!a.ctx||a.ctx.i!==i)init(a,i,dynamic);const q=a.ctx;q.dynamic=dynamic;const n=Math.max(1,Math.hypot(up,turn)),moving=Math.hypot(up,turn)>.15;a.run=moving?Math.min(2,a.run+dt):0;const speed=a.run>1.15?3.5:2.35;const accel=a.grounded?10:3;a.vx=approach(a.vx,speed*turn/n,dt*accel);a.vz=approach(a.vz,-speed*up/n,dt*accel);
if(jump&&a.grounded){a.vy=5.3;a.grounded=false;}const ox=a.x,oz=a.z;
// Substeps limit horizontal displacement and reject excessive risers before entry.
const count=Math.max(1,Math.ceil(Math.hypot(a.vx,a.vz)*dt/.05));for(let j=0;j<count;j++){for(const axis of ['x','z']){let vel=axis==='x'?'vx':'vz',x=a.x+(axis==='x'?a.vx*dt/count:0),z=a.z+(axis==='z'?a.vz*dt/count:0),floor=ground(q,x,z);const oldU=(a.x-AX)*UX+(a.z-AZ)*UZ,oldV=-(a.x-AX)*UZ+(a.z-AZ)*UX,newV=-(x-AX)*UZ+(z-AZ)*UX;
const deck=bridge(i,a.x,a.z,dynamic),rail=oldU>.5&&oldU<L-.5&&Math.abs(oldV)<BW/2&&Math.abs(newV)>BW/2-R&&Math.abs(newV)>Math.abs(oldV)&&deck!==null&&a.y<deck+g.VerticalMechanics.bridge.rail&&a.y>=deck-.08;
if(rail||blocked(q,x,z,a.y)||floor>a.y+(a.grounded?STEP:.035)){a[vel]=0;continue;}a.x=x;a.z=z;}}
let floor=ground(q,a.x,a.z);if(a.grounded&&Number.isFinite(floor)&&Math.abs(floor-a.y)<=STEP){a.y=floor;a.vy=0;}else{a.grounded=false;let next=a.y+a.vy*dt-.5*W.G*dt*dt;a.vy-=W.G*dt;if(a.vy<=0&&Number.isFinite(floor)&&a.y>=floor-.035&&next<=floor){a.y=floor;a.vy=0;a.grounded=true;}else a.y=next;}
if(a.grounded&&Number.isFinite(floor)){const f=footprint(q,a.x,a.z),margin=[[-.28,0],[.28,0],[0,-.28],[0,.28]].every(([x,z])=>Math.abs(footprint(q,a.x+x,a.z+z)-f)<STEP);if(margin)a.safe={x:a.x,y:a.y,z:a.z};}if(a.y<q.base-6){const s=a.safe;a.x=s.x;a.y=s.y;a.z=s.z;a.vx=a.vz=a.vy=0;a.grounded=true;a.falls++;}
let dx=a.x-ox,dz=a.z-oz;if(Math.hypot(dx,dz)>.00001&&Math.hypot(dx,dz)<.25){a.yaw=Math.atan2(dz,dx);a.dist+=Math.hypot(dx,dz);}return a;}
function bridgeLoad(a){const u=(a.x-AX)*UX+(a.z-AZ)*UZ,v=-(a.x-AX)*UZ+(a.z-AZ)*UX;return a.grounded&&u>0&&u<L&&Math.abs(v)<BW/2?Math.sin(Math.PI*u/L):0;}
g.Shore={bridgeLoad,shape,surface,props,bridge,bridgePoint,L,BW,context,ground,blocked,init,tick};if(typeof module!=='undefined')module.exports=g.Shore;
})(globalThis);
