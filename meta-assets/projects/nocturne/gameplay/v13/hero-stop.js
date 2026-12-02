const heroStop={active:false,from:0,elapsed:0,idle:0,lastWalk:0,draws:0,frame:-1,cycles:0};
function advanceHeroStop(dt){if(!heroStop.active)return false;heroStop.elapsed+=dt;if(heroStop.elapsed>=6/16){heroStop.active=false;heroStop.idle=0;heroStop.cycles++;}return true;}
function beginHeroStop(){heroStop.active=true;heroStop.from=heroStop.lastWalk;heroStop.elapsed=0;}
const heroStopPages=N['NPC-01'].clips.stop13.pages.map(src=>{const im=new Image();im.src=src;return im;});
function drawPlayer(time){let mode='idleSide12',phase=heroStop.idle;if(heroStop.active){const j=Math.min(5,Math.floor(heroStop.elapsed*16+1e-8));if(j===0){mode='walk07';phase=(heroStop.from+.01)/16;}else{mode='stop13';phase=(heroStop.from*5+j-1+.01)/16;}}else if(player.moving){mode='walk07';phase=player.phase;}
animated('NPC-01',mode,[player.x,player.y,player.z],phase,.64,player.heading<0);}
