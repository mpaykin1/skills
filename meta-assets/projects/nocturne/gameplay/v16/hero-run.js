// NPC-01 original gait geometry. Both clips sweep the same distance during stance.
// Keep the chosen planted ankle at the same local z across gait changes.
const heroRun={active:false,hold:0,command:0,entries:0,exits:0,draws:0,frame:-1,distance:0};
const walkStance=.625,runStance=10/24,runStride=.99*.64,runSpeed=1.35;
function gaitContact(phase,stance){
 for(const off of [0,.5]){const u=(phase+off)%1;if(u<stance-1e-9)return {off,u};}
 return null;
}
function mapGaitPhase(phase,from,to){const contact=gaitContact(phase,from);return contact?((contact.u*to/from-contact.off+1)%1):null;}
function leaveHeroRun(force=false){if(!heroRun.active)return true;let q=mapGaitPhase(player.phase,runStance,walkStance);if(q===null&&!force)return false;if(q===null)q=player.phase<.5?.5:0;player.phase=q;heroRun.active=false;heroRun.exits++;heroStop.lastWalk=Math.floor(q*16)%16;return true;}
function resetHeroRun(){heroRun.active=false;heroRun.hold=0;heroRun.command=0;}
function updatePlayer(dt){
 if(dir!==heroRun.command){heroRun.command=dir;heroRun.hold=0;}
 if(!dir)heroRun.hold=0;
 if(advanceHeroStop(dt)||advanceHeroTurn(dt))return;
 const wasMoving=player.moving,prev=player.x,room=dir>0?roofWalk.max-prev:prev-roofWalk.min;
 if(dir&&dir===player.heading)heroRun.hold+=dt;
 const wantsRun=dir!==0&&dir===player.heading&&heroRun.hold>=.30&&room>(heroRun.active?.43:.52);
 if(heroRun.active&&!wantsRun)leaveHeroRun();
 if(!heroRun.active&&wantsRun&&wasMoving&&Math.abs(player.v)>.60){const q=mapGaitPhase(player.phase,walkStance,runStance);if(q!==null){heroRun.active=true;heroRun.entries++;player.phase=q;}}
 let desired=dir*(heroRun.active&&wantsRun?runSpeed:roofWalk.maxSpeed);
 if(heroRun.active||Math.abs(player.v)>roofWalk.maxSpeed){const safe=Math.sqrt(2*5*Math.max(0,room-.012));desired=dir*Math.min(Math.abs(desired),safe);}
 let target=player.v*desired<0?0:desired;
 player.v+=(target-player.v)*(1-Math.exp(-dt*(target?8:13)));
 if(Math.abs(player.v)<.035)player.v=0;
 const next=clamp(prev+player.v*dt,roofWalk.min,roofWalk.max),delta=next-prev;
 player.x=next;if(Math.abs(next-(prev+player.v*dt))>1e-8)player.v=0;
 player.moving=Math.abs(delta)>1e-7;
 if(player.moving){player.heading=Math.sign(delta);player.phase=(player.phase+Math.abs(delta)/(heroRun.active?runStride:roofWalk.stride))%1;if(heroRun.active)heroRun.distance+=Math.abs(delta);viewTarget=player.x;}
 else if(wasMoving){leaveHeroRun(true);beginHeroStop();}else heroStop.idle+=dt;
}
