// Original NPC-01, two directions through the same baked volume poses.
// No root displacement; a requested turn completes even if movement is released.
const heroTurn={active:false,elapsed:0,from:1,to:-1,completed:0,frame:-1,draws:0};
const heroTurnClip=N['NPC-01'].clips.turn15;
const heroTurnPages=heroTurnClip.pages.map(src=>{const im=new Image();im.src=src;return im;});
function advanceHeroTurn(dt){
 if(heroTurn.active){
  heroTurn.elapsed=Math.min(25/30,heroTurn.elapsed+dt);
  if(heroTurn.elapsed>=25/30-1e-9){player.heading=heroTurn.to;heroTurn.active=false;heroTurn.completed++;heroStop.idle=0;player.phase=0;}
  return true;
 }
 const room=dir>0?roofWalk.max-player.x:player.x-roofWalk.min;
 if(!player.moving&&player.v===0&&dir&&dir!==player.heading&&room>1e-6){
  heroTurn.active=true;heroTurn.elapsed=0;heroTurn.from=player.heading;heroTurn.to=dir;return true;
 }
 return false;
}
function drawHeroTurn(){
 if(!heroTurn.active)return false;
 const frame=Math.min(24,Math.floor(heroTurn.elapsed*30+1e-7));
 const i=heroTurn.from===1?frame:24-frame;
 animated('NPC-01','turn15',[player.x,player.y,player.z],(i+.01)/30,.64,false);
 return true;
}
