#!/usr/bin/env python3
"""Add original pendulum branch to Saltlamp v13, retaining the old course."""
import sys
from pathlib import Path
src,dst=map(Path,sys.argv[1:3])
s=src.read_text()
marker="})().catch(e=>"
assert s.count(marker)==1 and 'META PARKOUR market traversal v13' in s and 'META PARKOUR swing traversal v14' not in s
code=r"""
// ===== META PARKOUR swing traversal v14: one pendulum, two roof exits =====
const SWING={a:[3.65,12.8,-143.1],L:6,th:0,w:0,held:false,cool:0,catchT:0,start:null,flight:false,last:null};
const SWG=new Geo(),SWROOFS=[];
for(const [i,z,depth,y] of [[0,-147.35,5.9,5.2],[1,-140.05,3.6,5.65]]){
 const x=6.22,hw=.99,hd=depth/2,roof=sup6({x,z,hx:hw,hz:hd,top:y,y0:y-.24,tag:'swingRoof'+i,noWall:false});
 SWROOFS.push(roof);registerParkour('swing:roof:'+i,'surface',roof);
 // Weathered timber shop roof, corrugated tin, diagonal brackets and rain gutter.
 const col=i?[.23,.36,.35]:[.38,.27,.21];
 SWG.box(x,y-.19,z,hw*2,.19,depth,col,-1,0);
 for(let j=0;j<Math.ceil(depth/.27);j++){const zz=z-hd+.135+j*.27;if(zz>z+hd-.1)break;
  SWG.box(x,y-.025,zz,hw*2-.035,.035,.235,mul(col,.78+.24*r6(j+i*31,8)),-1,5);
  SWG.cyl([x-hw,y+.006,zz-.11],[x+hw,y+.006,zz-.11],.014,mul(col,.65),4,5)}
 for(const zz of[z-hd+.18,z+hd-.18]){
  bamboo(SWG,[x-hw+.12,.15,zz],[x-hw+.12,y-.19,zz],.065);
  bamboo(SWG,[x+hw-.14,.15,zz],[x+hw-.14,y-.19,zz],.065);
  bamboo(SWG,[x-hw+.12,y-1.25,zz],[x+.38,y-.19,zz],.047);lash(SWG,[x-hw+.12,y-.19,zz]);
  SWG.cyl([x-hw,y-.24,zz],[x-hw,y-.57,zz],.012,ROPE,4,0);
  SWG.ell([x-hw,y-.72,zz],.13,.19,.13,LANT,6,6)}
 SWG.cyl([x-hw-.02,y-.15,z-hd],[x-hw-.02,y-.15,z+hd],.045,[.29,.25,.22],6,5);
 // Existing roof and street remain accessible; ladders from both awnings.
 const lx=x+hw-.31,lz=z+hd-.52;
 for(const dx of[-.19,.19])bamboo(SWG,[lx+dx,.15,lz],[lx+dx,y+.55,lz],.031);
 for(let h=.42;h<y+.48;h+=.32)SWG.cyl([lx-.19,h,lz],[lx+.19,h,lz],.024,BAMB,5,0);
 const ladder=rope6({a:[lx,2.17,lz-.03],b:[lx,y+1.85,lz-.03],face:0,off:.28,walkGrab:true,speed:2.65,tag:'swingRoofLadder'+i,exit:()=>({p:[lx,y,lz-.52],s:roof})});
 registerParkour('swing:ladder:'+i,'rope',ladder);
}
// Connect the southern awning to the adjacent original building roof.
const SWBLD=BLD.find(b=>b.s===1&&!b.gap&&b.z>-149&&b.z< -148);
if(SWBLD){
 const b=SWBLD,z=-149.45,x=SX-.42,y=SWROOFS[0].top;
 const roof=sup6({x:SX+6,z:b.z-b.L/2,hx:6,hz:b.L/2-.15,top:b.H,y0:0,tag:'swingOriginalRoof'});
 registerParkour('swing:original-roof','surface',roof);
 if(R(b.seg,3)>.4)sup6({x:SX+3+R(b.seg,4)*4,z:b.z-b.L/2,hx:.9,hz:.9,top:b.H+2,y0:b.H,tag:'swingRoofTank'});
 for(const dz of[-.22,.22])bamboo(SWG,[x,y,z+dz],[x,b.H+2.1,z+dz],.045);
 for(let h=y+.32;h<b.H+2.02;h+=.32)SWG.cyl([x,h,z-.22],[x,h,z+.22],.027,BAMB,5,0);
 const L=rope6({a:[x,y+2.02,z],b:[x,b.H+2.02,z],face:Math.PI/2,off:.27,walkGrab:true,speed:2.65,tag:'swingFacadeLadder',exit:()=>({p:[SX+.45,b.H,z],s:roof})});
 registerParkour('swing:facade-ladder','rope',L)
}
// Hang from a braced timber loading gantry rooted alongside the original lane.
const SA=SWING.a;
for(const z of[SA[2]-1.2,SA[2]+1.2]){
 bamboo(SWG,[6.65,.15,z],[6.65,SA[1]+.3,z],.15);
 bamboo(SWG,[6.65,SA[1]-.1,z],[SA[0]-.3,SA[1]-.1,z],.12);
 bamboo(SWG,[6.65,SA[1]-2.3,z],[SA[0]+.4,SA[1]-.1,z],.09)}
bamboo(SWG,[SA[0],SA[1],SA[2]-1.4],[SA[0],SA[1],SA[2]+1.4],.115);
for(const z of[SA[2]-1.2,SA[2]+1.2])lash(SWG,[SA[0],SA[1],z],.15);
SWG.ring(SA,[0,0,1],.07,.13,[.35,.32,.27],5,10);
const SWBUILD=SWG.vao(),SWMESH=ropeMesh(SWING.L,.035,.47,true);
registerParkour('swing:loading-gantry','pendulum',SWING);
function swingHand(S=SWING){return [S.a[0]+S.L*Math.sin(S.th),S.a[1]-S.L*Math.cos(S.th),S.a[2]]}
function swingVelocity(S=SWING){return [S.L*Math.cos(S.th)*S.w,S.L*Math.sin(S.th)*S.w,0]}
function swingAdvance(S,dt,pump){const n=Math.max(1,Math.ceil(dt/.012)),h=dt/n;
 for(let i=0;i<n;i++){S.w+=(-9.81/S.L*Math.sin(S.th)-(.12+(S.held?0:.72))*S.w+cl(pump,-1,1)*2.15*Math.cos(S.th))*h;
  S.w=cl(S.w,-1.8,1.8);S.th+=S.w*h;if(Math.abs(S.th)>.94){S.th=Math.sign(S.th)*.94;S.w=-S.w*.36}}
}
function swingContact(from,to,hand){const a=add(from,[0,2.02,0]),b=add(to,[0,2.02,0]),d=sub(b,a),t=cl(dot(sub(hand,a),d)/(dot(d,d)||1),0,1);return dist6(add(a,mul(d,t)),hand)<.66}
function swingGrab(from,origin,vel){
 if(SWING.cool>0||SWING.held||!origin||!H.air||Math.abs(H.p[2]-SA[2])>1.6||!swingContact(from,H.p,swingHand()))return false;
 if(Math.hypot(vel[0],vel[2])>11||Math.abs(vel[1])>9)return false;
 const incoming=H.p.slice();if(!PK.on){pkStart();H.p=incoming;H.on=-1}
 const S=SWING;S.start=incoming;S.catchT=0;S.held=true;S.flight=false;S.w=cl((vel[0]*Math.cos(S.th)+vel[1]*Math.sin(S.th))/S.L,-1.45,1.45);
 PK.mode='ropeSwing';PK.sup=null;PK.rope=null;PK.inh=[0,0,0];PK.assist=null;H.air=true;H.vx=H.vy=H.vz=0;IN.jump=0;
 go('hang',.15);SND.whoosh();PK.grabs++;PK.log.push(['swing-grab',+PK.t.toFixed(1)]);return true
}
function swingRelease(drop,ix,iz){
 const S=SWING,v=swingVelocity(),hand=swingHand();S.held=false;S.cool=.85;S.flight=true;
 // Preserve tangent momentum, add only an intentional jump impulse.
 PK.mode='air';PK.sup=null;PK.assist=null;PK.inh=[v[0],0,0];H.vx=drop?0:ix*1.2;H.vz=drop?0:iz*4.7;H.vy=v[1]+(drop?0:5.55);H.air=true;PK.ropeCool=.75;
 IN.jump=IN.roll=0;go(drop?'ja':'js',.12);if(!drop)SND.jump();PK.log.push(['swing-release',+PK.t.toFixed(1),v.slice()]);}
MODES.ropeSwing=(dt,J,R,A)=>{
 const S=SWING,I=PK.lastI||[0,0,CAM.yaw],c=Math.cos(I[2]),s=Math.sin(I[2]),ix=I[0]*c+I[1]*s,iz=-I[0]*s+I[1]*c;
 swingAdvance(S,dt,ix);S.catchT+=dt;
 const B=swingHand(),p=[B[0],B[1]-2.02,B[2]],u=ss(cl(S.catchT/.17,0,1));
 H.p=S.start.map((v,i)=>mix(v,p[i],u));H.vx=H.vy=H.vz=0;H.air=true;H.yaw+=angD(Math.PI/2,H.yaw)*(1-Math.exp(-dt*7));H.lean=damp(H.lean,-S.th*.24,5,dt);
 if(S.catchT>.18&&(J||R))swingRelease(R,ix,iz);
};
// Existing airborne controller and normal landing resolve both branches.
{const a0=airMove;airMove=function(dt){const p=H.p.slice(),origin=PK.lastSup&&(TRSUP.includes(PK.lastSup)||PK.lastSup===OTS||SWROOFS.includes(PK.lastSup)),v=[H.vx+PK.inh[0],H.vy,H.vz+PK.inh[2]];a0(dt);
 if(PK.mode==='air')swingGrab(p,origin,v);
 if(SWING.flight&&PK.mode==='run'){SWING.flight=false;SWING.last=PK.sup?.tag||'street';PK.log.push(['swing-land',SWING.last,+PK.t.toFixed(1)])}
}}
{const h0=heroTick;heroTick=function(dt){const p=H.p.slice(),early=!PK.on,origin=H.on>=0||H.on===-2,v=[H.vx,H.vy,H.vz-TV.v];SWING.cool=Math.max(0,SWING.cool-dt);
 if(!SWING.held)swingAdvance(SWING,dt,0);h0(dt);
 if(early&&!PK.on&&H.on===-2)swingGrab(p,origin,v);
 if(SWING.held&&PK.mode!=='ropeSwing'){SWING.held=false;SWING.cool=.8}
}}
{const d0=v6Draw;v6Draw=function(mirror){d0(mirror);if(mirror||Math.abs(CAM.eye[2]-SA[2])>75)return;
 FD(P_W,()=>draw(SWBUILD,I4),SA);
 const m=ropeMat(SA,swingHand());FD(P_W,()=>{gl.uniform4f(P_W.U.uAnim,0,0,0,0);draw(SWMESH,m)},SA)}}
{const d0=deathCheck;deathCheck=function(){if(PK.mode==='run'&&!PK.sup&&H.p[1]<1&&H.p[2]>-153&&H.p[2]<-135&&Math.abs(H.p[0])<SX)return;d0()}}
{const h0=hints;hints=function(){h0();if(PK.mode==='ropeSwing'){bJ.classList.add('hint');bR.classList.add('hint')}}}
{const r0=restart;restart=function(sc){SWING.held=false;SWING.th=SWING.w=SWING.cool=0;SWING.flight=false;SWING.last=null;return r0(sc)}}
if(QA)window.SwingRuntime={state:SWING,roofs:SWROOFS,hand:swingHand,velocity:swingVelocity,advance:swingAdvance,contact:swingContact};
"""
dst.write_text(s.replace(marker,code+'\n'+marker))
