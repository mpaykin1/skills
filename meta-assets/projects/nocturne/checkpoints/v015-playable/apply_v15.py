"""Reconcile v0.14 resume and restart branches, add original NPC-01 pivot.
Inputs are immutable checkpoint HTMLs and original-source turn clip JSON.
"""
import hashlib,re,json,sys
from pathlib import Path
resume,restart,turn,out=map(Path,sys.argv[1:5]);s=resume.read_text();r=restart.read_text()
assert hashlib.sha256(resume.read_bytes()).hexdigest()=='14326a08a1674db2560a032ea9af4bebcb92c78c118b7b58db817461db582a90'
assert hashlib.sha256(restart.read_bytes()).hexdigest()=='4a2db6da2d2ba31eb835cc6742ce35f6ffac9b8c52dc43da41926e03624acd3d'
def once(a,b):
 global s
 assert s.count(a)==1,(a[:160],s.count(a));s=s.replace(a,b,1)
# Retain exact restart guard from previously integrated playable branch.
once('function checkpointData(){if(loadingSave||','let restartPending=false;\nfunction checkpointData(){if(restartPending||loadingSave||')
once(re.search(r'^function restartGame\(\)\{.*\}$',s,re.M)[0],re.search(r'^function restartGame\(\)\{.*\}$',r,re.M)[0])
clip=json.loads(turn.read_text());assert clip['n']==25 and clip['fps']==30
# Original stop/resume is unchanged; after full stop, opposite input requests a turn.
once('const player={x:6.00',"N['NPC-01'].clips.turn15="+json.dumps(clip,separators=(',',':'))+';\nconst player={x:6.00')
once("im=mode==='stop13'?heroStopPages[pg]", "im=mode==='turn15'?heroTurnPages[pg]:mode==='stop13'?heroStopPages[pg]")
once("if(mode==='stop13'){heroStop.draws++;heroStop.frame=i;}","if(mode==='stop13'){heroStop.draws++;heroStop.frame=i;}if(mode==='turn15'){heroTurn.draws++;heroTurn.frame=i;}")
once("mode!=='idleSide12'&&mode!=='stop13'", "mode!=='idleSide12'&&mode!=='stop13'&&mode!=='turn15'")
# One source of world motion: original player velocity integrator. Turn locks root.
once('function updatePlayer(dt){if(advanceHeroStop(dt))return;', '''function updatePlayer(dt){if(advanceHeroStop(dt))return;if(advanceHeroTurn(dt))return;if(dir&&dir!==player.heading&&player.v===0&&!player.moving){beginHeroTurn();return;}''')
once('get stop(){return {...heroStop}}};','get stop(){return {...heroStop}},get turn(){return {...heroTurn}}};')
once('function drawPlayer(time){let mode=', '''const heroTurn={active:false,elapsed:0,from:1,target:-1,draws:0,frame:-1,cycles:0};
const heroTurnPages=N['NPC-01'].clips.turn15.pages.map(src=>{const im=new Image();im.src=src;return im;});
function beginHeroTurn(){heroTurn.active=true;heroTurn.elapsed=0;heroTurn.from=player.heading;heroTurn.target=-player.heading;player.v=0;player.moving=false;}
function advanceHeroTurn(dt){if(!heroTurn.active)return false;heroTurn.elapsed=Math.min(25/30,heroTurn.elapsed+dt);player.v=0;player.moving=false;if(heroTurn.elapsed>=25/30-1e-9){heroTurn.active=false;heroTurn.cycles++;player.heading=heroTurn.target;heroStop.idle=0;player.phase=0;}return true;}
function drawPlayer(time){if(heroTurn.active){animated('NPC-01','turn15',[player.x,player.y,player.z],heroTurn.elapsed,.64,heroTurn.from<0);return;}let mode=''')
once('heroStop.active=false;heroStop.resuming=false;heroStop.idle=0;', 'heroStop.active=false;heroStop.resuming=false;heroStop.idle=0;heroTurn.active=false;heroTurn.elapsed=0;')
once("window.GAME_VERSION='0.14.0'","window.GAME_VERSION='0.15.0'");once('Android Consciousness 0.14</title>','Android Consciousness 0.15</title>')
# Existing embedded bytes remain exact and in the original order.
pat=r'data:[^\s"\'<>]+'; old=re.findall(pat,resume.read_text());new=re.findall(pat,s); added=set(clip['pages']);assert [x for x in new if x not in added]==old and len(new)==len(old)+4
out.write_bytes(s.encode());print(len(old),len(new),out.stat().st_size,hashlib.sha256(out.read_bytes()).hexdigest())
