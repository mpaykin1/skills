#!/usr/bin/env python3
"""v15 -> v16: continuous transfer between existing cabin, plane, and junk."""
from pathlib import Path
import sys
a,b=map(Path,sys.argv[1:3]);s=a.read_text();mark='})().catch(e=>'
assert s.count(mark)==1 and 'META PARKOUR roof network v15' in s and 'META PARKOUR air-water transfer v16' not in s
code=r"""
// ===== META PARKOUR air-water transfer v16 =====
const AW={request:null,phase:'',boat:null,flight:null,t:0,queued:false,window:null,rideCue:null,wingV:[0,0,0],last:null,prior:null};
const AWGRAV=15.5,AWKICK=3.25;
function awTime(y,vy,target){const d=vy*vy+2*AWGRAV*(y-target);return d>=0?(vy+Math.sqrt(d))/AWGRAV:NaN}
function awWindow(p,velocity,boost,target,speed,maxKick=AWKICK){
 const vy=velocity[1]+boost,t=awTime(p[1],vy,target[1]);
 if(!Number.isFinite(t)||t<.35||t>2.8||p[1]<target[1]+.8)return null;
 const vx=(target[0]+speed[0]*t-p[0])/t,vz=(target[2]+speed[2]*t-p[2])/t;
 const kick=Math.hypot(vx-velocity[0],vz-velocity[2]);
 if(kick>maxKick)return null;return{t,vx,vz,vy,kick,point:[target[0]+speed[0]*t,target[1],target[2]+speed[2]*t]}
}
function awTrack(F,dt,target,speed){
 // Bounded turn, bank, climb and acceleration: no position snaps.
 const yaw=Math.atan2(target[0]-F.p[0],target[2]-F.p[2]),turn=cl(angD(yaw,F.yaw),-1.05*dt,1.05*dt);
 F.yaw+=turn;F.roll=damp(F.roll,-turn/Math.max(dt,.001)*.42,3,dt);PL.v=damp(PL.v,speed,1.5,dt);
 const vy=cl((target[1]-F.p[1])*.8,-3.1,3.4);F.pitch=damp(F.pitch,-vy/Math.max(9,PL.v)*.7,3,dt);
 F.p[0]+=Math.sin(F.yaw)*PL.v*dt;F.p[2]+=Math.cos(F.yaw)*PL.v*dt;F.p[1]+=vy*dt
}
function awApproach(dt,center,alt,offset){
 const F=PF,x=center[0]+offset,z=center[2],dz=F.p[2]-z,dx=F.p[0]-x,heading=Math.abs(angD(Math.PI,F.yaw));
 if(AW.phase==='line'&&dz< -25)AW.phase='approach';
 if(AW.phase!=='line'&&(Math.hypot(dx,dz-58)<15||dz>25&&dz<100&&Math.abs(dx)<8&&heading<.42))AW.phase='line';
 const dest=AW.phase==='line'?[x,alt,F.p[2]-21]:[x,Math.max(alt,alt+1.5),z+58];
 awTrack(F,dt,dest,AW.phase==='line'?12:13)
}
function awBoatPoint(J){return attW(J.F,[.83,1.5,-3.75])}
function awBoatChoose(){const candidates=JK.filter(j=>j.st==='idle'||j.st==='sail'&&j.F.p[2]>-423);return candidates.sort((a,b)=>dist6(a.F.p,PF.p)-dist6(b.F.p,PF.p))[0]||null}
function awBegin(kind){
 AW.prior=PL.mode;AW.request=kind;AW.phase='approach';AW.t=0;AW.window=null;AW.queued=kind==='cabin';AW.flight=null;
 if(kind==='boat'){AW.boat=awBoatChoose();if(!AW.boat){AW.request=null;return false}if(AW.boat.st==='idle'){AW.boat.st='transferWait';AW.boat.v=Math.max(0,AW.boat.v||1.2)}}
 PL.mode='transfer';PK.assist=null;PK.slow=0;PK.log.push(['transfer-request',kind,+PK.t.toFixed(1)]);
 unlockMsg(kind==='cabin'?'Самолёт подходит к кабинке. Кувырок — отменить.':'Самолёт заходит над джонкой. Прыжок — пересадка при сближении; кувырок — отменить.');return true
}
function awCancel(){if(AW.boat?.st==='transferWait')AW.boat.st='idle';const mode=AW.prior==='hill'?'hill':'cruise';AW.request=AW.flight=AW.boat=AW.window=null;AW.phase='';AW.t=0;AW.queued=false;PL.mode=mode;PK.assist=null}
function awLaunch(w,kind,pose){
 AW.flight=kind;AW.request=null;AW.phase='flight';AW.t=0;AW.window=null;AW.queued=false;
 H.p=pose.slice();H.air=true;H.vy=w.vy;H.vx=H.vz=0;PK.inh=[w.vx,0,w.vz];PK.mode='air';PK.sup=null;PK.att=null;PK.assist=null;PK.rope=null;
 PK.ropeCool=kind==='cabin'?.10:.65;PK.slow=0;IN.jump=IN.roll=0;go('js',.09);SND.jump();PK.jumps++;
 PK.log.push(['transfer-launch',kind,+PK.t.toFixed(1),+w.t.toFixed(2),+w.kick.toFixed(2)])
}
{const j0=junkTick;junkTick=function(dt){j0(dt);for(const J of JK)if(J.st==='transferWait'){
 // Hold station by slowing smoothly before the idle route's wrap boundary.
 const target=cl((J.F.p[2]+418)*.16,0,1.2);J.v=damp(J.v||0,target,2,dt);J.F.p[2]-=J.v*dt;
 }}}
{const p0=planeTick;planeTick=function(dt){
 const S=AW,lp=PK.mode==='hold'&&PK.att?.lp?PK.att.lp:[2.2,2.36,.35],old=planeWorld(lp);
 if(S.flight==='cabin'){
  // A committed transfer keeps the airplane on a straight pass for the flight interval.
  PF.p[0]+=Math.sin(PF.yaw)*PL.v*dt;PF.p[2]+=Math.cos(PF.yaw)*PL.v*dt;PF.roll=damp(PF.roll,0,2,dt);PF.pitch=damp(PF.pitch,0,2,dt);PL.spin+=dt*40
 }else if(S.request==='cabin'&&PK.mode==='ride'&&PK.att){
  awApproach(dt,PK.att.F.p,17,2.2);PL.spin+=dt*40
 }else if(S.request==='boat'&&PK.mode==='hold'&&PK.att&&S.boat){
  if(S.boat.st==='dock'){S.boat=awBoatChoose();S.phase='approach';if(S.boat?.st==='idle')S.boat.st='transferWait'}
  if(S.boat){const p=awBoatPoint(S.boat);awApproach(dt,p,7.8,PK.att.lp[0]);PL.spin+=dt*40}else{awCancel();p0(dt)}
 }else{if(S.flight==='boat')PL.mode='cruise';PL.v=damp(PL.v,24,1.2,dt);p0(dt)}
 const now=planeWorld(lp);if(dt>.00001)S.wingV=now.map((v,i)=>(v-old[i])/dt)
}}
{const r0=MODES.ride;MODES.ride=function(dt,J,R){
 if(R&&IN.roll>0){IN.roll=0;if(AW.request==='cabin')awCancel();else awBegin('cabin')}
 if(AW.request!=='cabin'){if(AW.rideCue!==PK.att?.F){AW.rideCue=PK.att?.F;unlockMsg('В кабинке: кувырок — пересадка на самолёт; прыжок — обычный маршрут.')}return r0(dt,J)}
 const a=PK.att,F=a.F;AW.t+=dt;
 // Walk to the edge physically; never move the cabin to the aircraft.
 const step=ss(cl(AW.t/.45,0,1)),lp=[mix(.1,1.02,step),-3.15,0];H.p=attW(F,lp);H.vx=H.vz=0;H.yaw=-Math.PI/2;H.air=false;
 const target=planeWorld([2.2,2.36,.35]),stable=AW.phase==='line'&&Math.abs(angD(Math.PI,PF.yaw))<.12&&Math.abs(PF.roll)<.09&&Math.abs(PF.pitch)<.09&&Math.abs(AW.wingV[1])<.6;
 AW.window=stable&&step>=1?awWindow(H.p,F.v,1.65,target,AW.wingV,4.2):null;
 if(AW.window){awLaunch(AW.window,'cabin',H.p);return}
 if(J)IN.jump=0;if(AW.t>48){awCancel();unlockMsg('Самолёт не подошёл. Можно повторить или прыгнуть к джонке.')}
}}
{const r0=MODES.hold;MODES.hold=function(dt,J,R){
 if(R&&IN.roll>0){IN.roll=0;if(AW.request==='boat'){awCancel();return r0(dt,false)}else awBegin('boat')}
 if(AW.request!=='boat')return r0(dt,J);
 const a=PK.att;H.p=planeWorld(a.lp);H.yaw=PF.yaw;H.vx=H.vz=0;H.air=true;AW.t+=dt;
 if(J){AW.queued=true;IN.jump=0}
 const boat=AW.boat,stable=boat&&AW.phase==='line'&&Math.abs(angD(Math.PI,PF.yaw))<.18&&Math.abs(PF.roll)<.15&&Math.abs(PF.pitch)<.13;
 AW.window=stable?awWindow(H.p,AW.wingV,1.8,awBoatPoint(boat),boat.F.v):null;
 if(AW.queued&&AW.window){awLaunch(AW.window,'boat',H.p);return}
 if(AW.t>65){awCancel();unlockMsg('Джонка вне зоны пересадки. Можно повторить заход.')}
}}
const AWPlaneGrab=HANGS.find(g=>g.F===PF&&g.tag==='plane');
if(AWPlaneGrab){const g0=AWPlaneGrab.onGrab;AWPlaneGrab.onGrab=function(){
 const transfer=AW.flight==='cabin';g0();unlockMsg('На крыле самолёта. Кувырок — маршрут через джонку; прыжок — прежний маршрут к фонарям.');if(transfer){AW.last='cabin-plane';AW.flight=AW.request=null;AW.window=null;AW.phase='';PK.node=NI.plane;PK.log.push(['transfer-land','cabin-plane',+PK.t.toFixed(1)]);unlockMsg('На крыле самолёта. Кувырок — маршрут через джонку; прыжок — прежний маршрут к фонарям.')}
}}
for(const boat of JK)for(const surf of[boat.deck,boat.stern]){
 const l0=surf.onLand;surf.onLand=function(vy){if(l0)l0(vy);
  if(AW.flight==='boat'&&PK.stage==='plane'){AW.last='plane-junk';AW.flight=AW.request=null;AW.phase='';AW.window=null;PK.jside=boat.i;PK.route='junk';stage6('junk');PK.node=NI.junk;PL.mode='cruise';PK.log.push(['transfer-land','plane-junk',boat.i,+PK.t.toFixed(1)]);unlockMsg('Джонка. Через причал или мачту — к террасе.')}
 }}
{const n0=navTick;navTick=function(){if(AW.request||AW.flight){
 PK.hintJ=!!AW.window||AW.request==='boat';
 PK.mk=AW.request==='boat'&&AW.boat?add(awBoatPoint(AW.boat),[0,2,0]):AW.request==='cabin'?planeWorld([2.2,3.8,.35]):null;
 return{to:null,slow:true}
 }return n0()}}
{const w0=worldTick6;worldTick6=function(dt){if(AW.request==='cabin'&&PK.mode==='ride')PK.cabStop=0;return w0(dt)}}
{const h0=heroTick;heroTick=function(dt){h0(dt);
 if(AW.flight){AW.t+=dt;if(AW.t>4||PK.mode==='run')awCancel()}
 if(AW.request==='cabin'&&PK.mode!=='ride'||AW.request==='boat'&&PK.mode!=='hold')awCancel()
}}
{const r0=respawn;respawn=function(why){if(AW.request||AW.flight)awCancel();return r0(why)}}
{const r0=restart;restart=function(sc){if(AW.request||AW.flight)awCancel();AW.last=null;AW.boat=null;AW.rideCue=null;PL.v=24;return r0(sc)}}
{const h0=hints;hints=function(){h0();if(PK.on&&(PK.mode==='ride'||PK.mode==='hold')){bR.classList.add('hint');if(AW.window)bJ.classList.add('hint')}}}
if(QA)window.AirWaterRuntime={state:AW,window:awWindow,approach:awApproach,begin:awBegin};
"""
b.write_text(s.replace(mark,code+'\n'+mark))
