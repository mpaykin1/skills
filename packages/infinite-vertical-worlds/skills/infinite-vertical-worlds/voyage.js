/* v0.3: bounded interactive harbor, one authoritative fixed-step controller. */
(function(g){'use strict';
const T=g.Traversal||(typeof require!=='undefined'?require('./traversal.js'):null),W=g.VerticalWorld;
const D={x:-7,z:7.2,width:1.6,length:7,deck:.8,berthX:-4.6,berthZ:2.2,dockZ:3.92,seatX:-5.6};
const PI=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),angle=a=>Math.atan2(Math.sin(a),Math.cos(a)),approach=(a,b,d)=>a<b?Math.min(b,a+d):Math.max(b,a-d);
function decks(i){const y=W.height(i)+D.deck;return [{x:-7,y:y-.22,z:7.45,w:1.65,h:.22,d:7.5},{x:-5.35,y:y-.22,z:4.03,w:4.95,h:.22,d:1.65}];}
// Hull footprint comes from the original closed-thickness hull (rim + bow), not a circle.
const footprint=Array.from({length:24},(_,i)=>{let a=i*2*PI/24;return [2.1*Math.cos(a),Math.sin(a)*.86*(.94-.14*Math.cos(a))]});
function waterOK(x,z,yaw){const ca=Math.cos(yaw),sa=Math.sin(yaw);for(const [px,pz]of footprint){let xx=x+ca*px-sa*pz,zz=z+sa*px+ca*pz;if(Math.hypot(xx/15,zz/9)>.685)return false;if(g.Shore&&g.Shore.bridge(0,xx,zz)!==null)return false;for(const b of decks(0)){if(Math.abs(xx-b.x)<b.w/2+.035&&Math.abs(zz-b.z)<b.d/2+.035)return false;}}return true;}
function support(x,z){const r=.20;return decks(0).some(b=>Math.abs(x-b.x)<=b.w/2-r&&Math.abs(z-b.z)<=b.d/2-r);}
function newBoat(){return {x:D.berthX,z:D.berthZ,yaw:0,v:0,omega:0,moored:true};}
function create(i=0){return {route:T.create(i),mode:'route',tier:i,walk:{x:T.X0,z:T.Z0,vx:0,vz:0,yaw:-PI/2,dist:0},boat:newBoat(),boatTier:i,liftCargoTier:i,transfer:0,transferFrom:null,transferTo:null,time:0,dist:0,bridge:g.VerticalMechanics.bridgeState(),climb:null,grapple:null};}
function pose(s){if(s.mode==='route')return T.pose(s.route);if(s.mode==='grapple')return g.Grapple.pose(s.grapple);if(s.mode==='climb')return g.VerticalMechanics.climbPoint(s.climb.lower,s.climb.s);let y=W.height(s.tier);if(s.mode==='pier')return {x:s.walk.x,z:s.walk.z,y:s.walk.y??y+D.deck,yaw:s.walk.yaw};if(s.mode==='boat')return {x:s.boat.x-Math.cos(s.boat.yaw),z:s.boat.z-Math.sin(s.boat.yaw),y:y+.06+.28,yaw:s.boat.yaw};let u=clamp(s.transfer/.8,0,1),q=u*u*(3-2*u),a=s.transferFrom,b=s.transferTo;return {x:a.x+(b.x-a.x)*q,z:a.z+(b.z-a.z)*q,y:a.y+(b.y-a.y)*q+.12*Math.sin(PI*u),yaw:b.yaw};}
function begin(s,mode,to){s.transferFrom=pose(s);s.transferTo=to;s.transfer=0;s.mode=mode;}
function canReturnToRoute(s) {
  const a = s.walk;
  const deck = W.height(s.tier) + D.deck;
  return a.grounded !== false && Math.hypot(a.x - T.X0, a.z - T.Z0) < .8
    && Math.abs((a.y ?? deck) - deck) < .33 && Math.hypot(a.vx, a.vz) < .1;
}
function toggleLiftCargo(s) {
 const loaded=(s.route.liftCargoMass??0)>0;
 if(!loaded&&s.liftCargoTier!==s.route.tier)return false;
 if(!T.setLiftCargo(s.route,loaded?0:55))return false;
 s.liftCargoTier=loaded?s.route.tier:null;
 return true;
}
function action(s){if(s.mode==='route'){
 if(s.route.mode==='lift')return toggleLiftCargo(s);
if(g.BridgeAssembly?.closed(s,s.tier))return false;const p=s.route;if(p.mode==='stairs'&&p.s<.001&&Math.abs(p.v)<.08){s.mode='pier';s.tier=p.tier;s.walk={x:T.X0,z:T.Z0,vx:0,vz:0,yaw:-PI/2,dist:0};if(s.boatTier!==s.tier){s.boat=newBoat();s.boatTier=s.tier;}return true;}return false;}
 if(s.mode==='pier'){const a=s.walk,b=s.boat;if(a.grounded===false)return false;if(canReturnToRoute(s)){begin(s,'return',T.pose(s.route));return true;}let seatX=b.x-Math.cos(b.yaw),seatZ=b.z-Math.sin(b.yaw);if(b.moored&&Math.hypot(a.vx,a.vz)<.1&&Math.hypot(a.x-seatX,a.z-seatZ)<2&&a.z<4.5){begin(s,'board',{x:seatX,z:seatZ,y:W.height(s.tier)+.34,yaw:b.yaw});return true;}}
 if(s.mode==='boat'){let b=s.boat;if(b.moored&&b.v<.03){let x=b.x-Math.cos(b.yaw),z=D.dockZ;if(support(x,z)){s.walk={x,z,vx:0,vz:0,yaw:PI/2,dist:0};begin(s,'exit',{x,z,y:W.height(s.tier)+D.deck,yaw:PI/2});return true;}}else if(b.v<.32&&Math.hypot(b.x-D.berthX,b.z-D.berthZ)<.24&&Math.min(Math.abs(angle(b.yaw)),Math.abs(angle(b.yaw-PI)))<.20){b.moored=true;b.v=0;b.omega=0;return true;}}
 return false;}
function climbAction(s,dir=1){const C=g.VerticalMechanics;
 if(s.mode==='pier'&&canReturnToRoute(s)){
  const climb=C.climbCreate(s.tier,dir);
  begin(s,'returnClimb',C.climbPoint(climb.lower,climb.s));
  s.climb=climb;
  return true;
 }
 if(s.mode==='route'&&s.route.mode==='stairs'&&s.route.s<.001&&Math.abs(s.route.v)<.08){s.climb=C.climbCreate(s.tier,dir);s.mode='climb';return true;}if(s.mode==='climb'&&(s.climb.s<.001||s.climb.s>C.MAX-.001)&&Math.abs(s.climb.v)<.08){s.tier=s.climb.lower+(s.climb.s>C.MAX-.001?1:0);s.route=T.create(s.tier);s.mode='route';s.climb=null;return true;}return false;}
function grappleAction(s){const R=g.Grapple;if(s.mode==='route'&&s.route.mode==='stairs'&&s.route.s<.001&&Math.abs(s.route.v)<.08){s.grapple=R.create(s.tier);s.mode='grapple';return true;}if(s.mode==='grapple'){if(R.atHub(s.grapple)){s.route=T.create(s.tier);s.mode='route';s.grapple=null;return true;}return R.action(s.grapple);}return false;}
function changeRoute(s){
 if(s.mode==='pier'&&canReturnToRoute(s)){begin(s,'returnLift',T.pose(s.route));return true;}
 if(s.mode==='grapple')return grappleAction(s);if(s.mode==='climb')return climbAction(s);if(s.mode!=='route')return action(s);const p=s.route;if(p.mode==='lift'&&p.liftCargoMass>0)return false;
 return T.switchRoute(p,p.mode==='stairs'?'lift':p.mode==='link'?(p.s<T.LINK/2?'stairs':'lift'):'stairs');}
function tick(s,up,turn,dt,jump=false){if(!(dt>0&&dt<=1/30))throw Error('fixed step');s.time+=dt;g.BridgeAssembly?.tick(s,dt);const C=g.VerticalMechanics;C.bridgeTick(s.bridge,s.mode==='pier'?g.Shore.bridgeLoad(s.walk):0,dt);let before=pose(s);if(s.mode==='route'){T.tick(s.route,up,dt);s.tier=s.route.tier;}
 else if(s.mode==='grapple'){if(jump)g.Grapple.action(s.grapple);g.Grapple.tick(s.grapple,up,dt);}
 else if(s.mode==='climb'){C.climbTick(s.climb,up,dt);}
 else if(s.mode==='pier'){g.Shore.tick(s.walk,s.tier,up,turn,jump,dt,s.bridge);}
 else if(s.mode==='boat'){let b=s.boat;if(up>0)b.moored=false;if(!b.moored){b.v=approach(b.v,up>0?3.0:0,dt*(up>0?1.2:2.4));b.omega=approach(b.omega,turn*1.25,dt*3);let yaw=angle(b.yaw+b.omega*dt),x=b.x+Math.cos(yaw)*b.v*dt,z=b.z+Math.sin(yaw)*b.v*dt;if(waterOK(x,z,yaw)){b.x=x;b.z=z;b.yaw=yaw;}else{b.v=0;if(waterOK(b.x,b.z,yaw))b.yaw=yaw;else b.omega=0;}}}
 else{s.transfer+=dt;if(s.transfer>=.8){if(s.mode==='returnLift'){
   s.mode='route';
   T.switchRoute(s.route,'lift');
  }else if(s.mode==='returnClimb')s.mode='climb';
  else s.mode=s.mode==='board'?'boat':s.mode==='return'?'route':'pier';
  s.transfer=.8;}}
 let q=pose(s);if(s.mode==='route'||s.mode==='pier')s.dist+=Math.hypot(q.x-before.x,q.z-before.z);return s;}
const api={D,decks,waterOK,support,create,pose,tick,action,changeRoute,climbAction,grappleAction};g.Voyage=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
