// Reuse the original NPC-01 stop poses; no second root-motion controller.
function stepHeroStop(s,dt,wantsResume){
 const duration=6/16;
 if(!s.active)return 'none';
 // Early same-heading input can retrace the original foot contacts.
 // Late input reaches the idle endpoint instead of taking a longer reverse path.
 s.resuming=Boolean(wantsResume&&(s.resuming||s.elapsed<=duration/2));
 s.elapsed=Math.max(0,Math.min(duration,s.elapsed+(s.resuming?-dt:dt)));
 if(s.resuming&&s.elapsed<=1e-9){s.active=false;s.resuming=false;s.resumes++;return 'walk';}
 if(!s.resuming&&s.elapsed>=duration-1e-9){s.active=false;s.idle=0;s.cycles++;return 'idle';}
 return 'settling';
}
function advanceHeroStop(dt){
 if(!heroStop.active)return false;
 const room=dir>0?roofWalk.max-player.x:player.x-roofWalk.min;
 const result=stepHeroStop(heroStop,dt,dir!==0&&dir===player.heading&&room>1e-6);
 if(result==='walk'){
  player.phase=(heroStop.from+.01)/16;
  return false;
 }
 return result==='settling';
}
function beginHeroStop(){heroStop.active=true;heroStop.from=heroStop.lastWalk;heroStop.elapsed=0;heroStop.resuming=false;}
