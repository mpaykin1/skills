#!/usr/bin/env python3
"""v16 -> v17: bounded streaming district grid, original route preserved."""
from pathlib import Path
import sys
a,b=map(Path,sys.argv[1:3]);s=a.read_text();mark='})().catch(e=>'
assert s.count(mark)==1 and 'META PARKOUR air-water transfer v16' in s and 'META PARKOUR stream city v17' not in s
code=r"""
// ===== META PARKOUR stream city v17: deterministic, bounded XZ districts =====
const SC={size:64,z0:34,active:false,origin:null,tiles:new Map(),serial:0,built:0,freed:0,gateways:[],lastSafe:null,frame:0};
function scCell(x,z){return [Math.floor((x+32)/64),Math.floor((z-SC.z0)/64)]}
function scKey(i,j){return i+':'+j}
function scAllowed(i,j){
 // The original street, harbour and hill are reserved, never regenerated.
 return j>=0||j>=-5&&i!==0||j< -5&&Math.abs(i)>=4
}
function scRand(i,j,k){let h=Math.imul(i,0x45d9f3b)^Math.imul(j,0x119de1f3)^Math.imul(k+73,0x27d4eb2d);h=Math.imul(h^(h>>>16),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35);return ((h^(h>>>16))>>>0)/4294967296}
function scUpload(g){const b=gl.createBuffer(),va=gl.createVertexArray(),f=new Float32Array(g.v);gl.bindVertexArray(va);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW);let o=0;[3,3,3,2,1,1].forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,STRIDE*4,o*4);o+=n});gl.bindVertexArray(null);return{va,b,n:f.length/STRIDE}}
function scSup(C,o){const s=sup6(o);C.sups.push(s);registerParkour('stream:'+C.id+':s'+C.sups.length,'surface',s);return s}
function scRope(C,o){const s=rope6(o);C.ropes.push(s);registerParkour('stream:'+C.id+':r'+C.ropes.length,'rope',s);return s}
function scLight(C,p,c){const l={p,c};C.lights.push(l);LIGHTS.push(l)}
function scWalk(C,A,B,w=1.75){
 const dx=B[0]-A[0],dz=B[2]-A[2],D=Math.hypot(dx,dz),dy=B[1]-A[1];if(D<.15)return;
 const fx=dx/D,fz=dz/D,rx=fz,rz=-fx,yaw=Math.atan2(dx,dz),half=D/2+.11,g=C.g;
 const p=(t,u,h=0)=>[mix(A[0],B[0],t)+rx*u,mix(A[1],B[1],t)+h,mix(A[2],B[2],t)+rz*u];
 const s=scSup(C,{x:(A[0]+B[0])/2,z:(A[2]+B[2])/2,hx:w/2,hz:half,top:(A[1]+B[1])/2,ramp:-dy*half/D,yaw,y0:Math.min(A[1],B[1])-.2,noWall:true,tag:'streamWalk'});
 const n=Math.ceil(D/.36);
 for(let k=0;k<n;k++){const t=k/n,u=(k+1)/n,col=mul(WOOD,.78+.38*scRand(C.i,C.j,k+C.sups.length*71));g.quad(p(t,-w/2),p(u,-w/2),p(u,w/2),p(t,w/2),col);g.quad(p(t,-w/2,-.10),p(t,-w/2),p(t,w/2),p(t,w/2,-.10),mul(col,.64))}
 for(const side of[-1,1]){const a=w/2*side;bamboo(g,p(0,a,-.12),p(1,a,-.12),.066);const m=Math.ceil(D/2.0);
 for(let k=1;k<m;k++){const t=k/m;if(t*D<.75||(1-t)*D<.75)continue;bamboo(g,p(t,a,-.1),p(t,a,.87),.036);lash(g,p(t,a,.78),.053);if(k+1<m)bamboo(g,p(t,a,.77),p((k+1)/m,a,.77),.03)}}
 return s
}
function scLadder(C,x,z,y,face,roof,exit){
 const g=C.g,s=Math.sin(face),c=Math.cos(face),r=[c,0,-s],P=(h,u)=>[x+r[0]*u,h,z+r[2]*u];
 for(const d of[-.22,.22])bamboo(g,P(.05,d),P(y+1.95,d),.035);
 for(let h=.29;h<y+1.92;h+=.32)g.cyl(P(h,-.22),P(h,.22),.026,BAMB,5,0);
 const L=scRope(C,{a:[x,2.02,z],b:[x,y+2.02,z],face,off:.33,walkGrab:true,speed:2.65,tag:'streamLadder',exit:()=>({p:exit.slice(),s:roof})});
 L.streamBottom=[x-s*.33,0,z-c*.33];L.streamTop=exit.slice();return L
}
function scBuilding(C,n,x,z,w,d,h,side){
 const g=C.g,q=k=>scRand(C.i,C.j,n*107+k),c0=[.67+q(1)*.16,.7+q(2)*.11,.73+q(3)*.09],fac=LAY['fac'+Math.floor(q(4)*4)],y=.03;
 g.box(x,y,z,w,h-y,d,c0,fac,2,4.8);
 const roof=scSup(C,{x,z,hx:w/2,hz:d/2,top:h,y0:0,tag:'streamRoof'});C.buildings.push({x,z,w,d,h,roof,side});
 // Layered façade: uneven cornices, inset illuminated shopfront, windows, awning and rain gutters.
 const edge=x-side*w/2,front=edge-side*.034;
 for(let fy=3.05;fy<h-.5;fy+=2.6){g.box(edge,fy,z,.16,.12,d-.18,mul(c0,.62),-1,5);
 for(let k=0;k<Math.floor(d/2.9);k++){const zz=z-d/2+1.45+k*2.9,hw=.55+.15*q(30+k);g.box(front-side*.035,fy+.27,zz,.12,1.42,hw*2+.16,[.16,.19,.21],-1,5);
 g.quad([front-side*.102,fy+.37,zz-hw],[front-side*.102,fy+.37,zz+hw],[front-side*.102,fy+1.54,zz+hw],[front-side*.102,fy+1.54,zz-hw],q(k+40)>.42?[.82,.58,.31]:[.20,.30,.34],-1,q(k+40)>.42?12:0);
 g.box(front-side*.14,fy+.31,zz,.22,.06,hw*2+.24,TIN,-1,5);g.box(front-side*.14,fy+.34,zz,.045,1.18,.045,WOOD2,-1,0)}}
 const zz=z+d*.13,shop=LAY['shop'+n%3],ww=Math.min(4,d*.38);
 g.quad([front,.15,zz-ww/2],[front,.15,zz+ww/2],[front,2.85,zz+ww/2],[front,2.85,zz-ww/2],[1,1,1],shop,2);
 g.box(front-side*.06,.2,zz,.14,.12,ww+.2,WOOD2);
 const col=q(10)>.5?[.59,.18,.16]:[.24,.43,.39],outer=edge-side*1.45;
 for(let k=0;k<6;k++){const a=zz-ww/2+ww*k/6,b=zz-ww/2+ww*(k+1)/6;g.quad([edge,3.24,a],[outer,2.95,a],[outer,2.95,b],[edge,3.24,b],k%2?mul(col,.68):col,-1,0)}
 bamboo(g,[outer,.05,zz-ww/2],[outer,2.95,zz-ww/2],.032);bamboo(g,[outer,.05,zz+ww/2],[outer,2.95,zz+ww/2],.032);
 scSup(C,{x:(edge+outer)/2,z:zz,hx:.72,hz:ww/2,top:3.14,y0:2.89,noWall:true,tag:'streamAwning'});
 const sz=z-d*.23;g.quad([front,3.5,sz-1.1],[front,3.5,sz+1.1],[front,4.24,sz+1.1],[front,4.24,sz-1.1],[1,1,1],LAY['signh'+Math.floor(q(12)*10)],1);
 g.box(front,3.48,sz,.10,.05,2.3,WOOD2);g.box(front,4.25,sz,.10,.05,2.3,WOOD2);
 for(const dz of[-1.3,1.3]){const p=[outer-side*.18,2.55,zz+dz];g.cyl([p[0],3.05,p[2]],[p[0],2.78,p[2]],.012,ROPE,4,0);g.ell(p,.19,.29,.19,LANT,6,6);g.ring([p[0],2.55,p[2]],[0,1,0],.17,.19,WOOD2,0,9);scLight(C,p,[1,.42,.17])}
 const lx=edge-side*.42,lz=z-d*.28;scLadder(C,lx,lz,h,side*Math.PI/2,roof,[edge+side*.48,h,lz]);
 // Weathered roof details away from the main crossing lanes.
 const tankX=x+side*w*.23,tankZ=z+d*.23,rad=.48+q(7)*.35;
 g.cylc([tankX,h,tankZ],[tankX,h+1.25,tankZ],rad,[.27,.31,.32],10,5);g.ring([tankX,h+.20,tankZ],[0,1,0],rad,rad+.04,TIN,5,10);
 scSup(C,{x:tankX,z:tankZ,hx:rad,hz:rad,top:h+1.25,y0:h,tag:'streamTank'});
 for(let k=0;k<3;k++){const p=[x-side*w*.24,h,z+d*.24+k*.38];g.cylc(p,[p[0],h+.42+q(60+k)*.42,p[2]],.09,TIN,6,5)}
 g.cyl([edge-side*.12,.25,z+d/2-.18],[edge-side*.12,h+.08,z+d/2-.18],.045,[.27,.29,.28],5,5);
 const l0=[x-side*w*.21,h+.06,z-d*.26],l1=[x+side*w*.12,h+.06,z-d*.26];bamboo(g,l0,[l0[0],h+1.75,l0[2]],.035);bamboo(g,l1,[l1[0],h+1.8,l1[2]],.035);
 g.cyl([l0[0],h+1.6,l0[2]],[l1[0],h+1.6,l1[2]],.012,ROPE,4,0);for(let k=0;k<2;k++){const a=mix(l0[0],l1[0],.2+k*.35);windQuad(g,[a,h+.7,l0[2]],[a+.38,h+.7,l0[2]],[a+.38,h+1.6,l0[2]],[a,h+1.6,l0[2]],k?[.65,.32,.24]:[.48,.61,.62])}
 return C.buildings[C.buildings.length-1]
}
function scBuild(i,j,upload=true){
 const C={id:scKey(i,j),i,j,x:i*64,z:SC.z0+j*64,g:new Geo(),sups:[],ropes:[],lights:[],buildings:[],mesh:null};
 const g=C.g,x=C.x,z=C.z,q=k=>scRand(i,j,k);
 // Ground and continuous cross-street ports; no holes between independently generated neighbours.
 g.quad([x-32,0,z+64],[x+32,0,z+64],[x+32,0,z],[x-32,0,z],[.40,.41,.43],LAY.road,3,0,0,12,12);
 for(const side of[-1,1]){
  const xx=x+side*8.5;g.box(xx,.015,z+32,3.2,.085,52,[.36,.34,.38],LAY.road,3,3.5)
 }
 // Different heights, footprints, shops and roofs per coordinate; maintain ground lanes.
 const row=[];
 for(const side of[-1,1]){const rr=[];for(let k=0;k<2;k++){
  const n=(side===1?2:0)+k,xx=x+side*(16.0+q(n*7+1)*2),zz=z+17+k*28+(q(n*7+2)-.5)*2.2,w=11+q(n*7+3)*2.5,d=15+q(n*7+4)*4,h=6.7+q(n*7+5)*4.5;
  rr.push(scBuilding(C,n,xx,zz,w,d,h,side))
 }
 const A=rr[0],B=rr[1];scWalk(C,[A.x,A.h,A.z+A.d/2-.45],[B.x,B.h,B.z-B.d/2+.45],1.65);row.push(rr)}
 // One transverse bridge is always present, with a seed-selected end of the block.
 const k=q(60)>.5?1:0,A=row[0][k],B=row[1][k];
 scWalk(C,[A.x+A.w/2-.48,A.h,A.z],[B.x-B.w/2+.48,B.h,B.z],1.88);
 // Wet paving, posts and street lanterns using the original palette.
 for(const side of[-1,1]){const xx=x+side*6.4,zz=z+7+q(side+75)*3;g.cylc([xx,0,zz],[xx,3.4,zz],.055,[.27,.3,.3],6,5);g.cyl([xx,3.3,zz],[xx-side*.42,3.3,zz],.035,TIN,5,5);g.ell([xx-side*.42,3.05,zz],.17,.26,.17,LANT,6,6);scLight(C,[xx-side*.42,3.05,zz],[.9,.55,.23])}
 // The reserved original harbour/street boundary is visible and solid at ground height.
 for(const [di,dj] of[[-1,0],[1,0],[0,-1],[0,1]])if(!scAllowed(i+di,j+dj)){
  const alongZ=di!==0,xx=x+di*31.85,zz=z+32+dj*31.85;
  for(let k=0;k<2;k++){
   const lo=k===0?-31.8:6.2,hi=k===0?-6.2:31.8,mid=(lo+hi)/2;
   // North portal remains open at the original road; all other reserved boundaries have a continuous rail.
   const a=i===0&&j===0&&dj===-1?lo:-31.8+k*31.8,b=i===0&&j===0&&dj===-1?hi:-.02+k*31.82;
   if(b-a<.1)continue;const P=(t,h)=>[xx+(alongZ?0:t),h,zz+(alongZ?t:0)];
   bamboo(g,P(a,.22),P(b,.22),.07);bamboo(g,P(a,1.02),P(b,1.02),.05);
   for(let t=a;t<=b+.01;t+=3)bamboo(g,P(t,.03),P(t,1.12),.065);
   scSup(C,{x:xx+(alongZ?0:(a+b)/2),z:zz+(alongZ?(a+b)/2:0),hx:alongZ?.10:(b-a)/2,hz:alongZ?(b-a)/2:.10,top:1.15,y0:0,noStand:true,tag:'streamBoundary'})
  }
 }
 if(upload){C.mesh=scUpload(g);C.g=null;SC.built++}
 return C
}
function scDrop(C){
 if(C.mesh){gl.deleteVertexArray(C.mesh.va);gl.deleteBuffer(C.mesh.b)}
 for(const [list,objs] of [[SUPS,C.sups],[ROPES,C.ropes],[LIGHTS,C.lights]])for(const o of objs){const k=list.indexOf(o);if(k>=0)list.splice(k,1);const reg=ParkourIds.get(o);if(reg){ParkourRegistry.delete(reg.id);ParkourIds.delete(o)}}
 SC.tiles.delete(C.id);SC.freed++
}
function scEnsure(i,j){if(!scAllowed(i,j))return null;const id=scKey(i,j);let C=SC.tiles.get(id);if(!C){C=scBuild(i,j);SC.tiles.set(id,C)}return C}
function scSync(){
 const [i,j]=scCell(H.p[0],H.p[2]),wanted=new Set(),pending=[];
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const x=i+a,z=j+b;if(!scAllowed(x,z))continue;const id=scKey(x,z);wanted.add(id);if(!SC.tiles.has(id))pending.push([x,z])}
 // Always finish current tile and tiles whose boundary is within safe running distance.
 pending.sort((a,b)=>Math.hypot(a[0]*64-H.p[0],SC.z0+a[1]*64+32-H.p[2])-Math.hypot(b[0]*64-H.p[0],SC.z0+b[1]*64+32-H.p[2]));
 let budget=1;
 for(const [x,z] of pending){const dx=Math.max(0,Math.abs(x*64-H.p[0])-32),dz=Math.max(0,Math.abs(SC.z0+z*64+32-H.p[2])-32);if(dx<11&&dz<11||budget>0){scEnsure(x,z);budget--}}
 for(const C of SC.tiles.values()){if(wanted.has(C.id)||C.sups.includes(PK.sup)||C.ropes.includes(PK.rope)||SC.lastSafe&&C.id===scKey(...scCell(SC.lastSafe[0],SC.lastSafe[2])))continue;scDrop(C)}
}
// Two permanent, physically connected side entrances to the original roof graph.
const SCGate={id:'gate',i:0,j:0,g:new Geo(),sups:[],ropes:[],lights:[],buildings:[]};
for(const row of [RNRows.left,RNRows.right]){
 const r=row.find(r=>r.b.z< -148&&r.b.z> -167)||row[0];if(!r)continue;
 const A=r.rear.p.slice(),side=r.b.s,z=A[2],B=[side*35.0,A[1],z];
 const bridge=scWalk(SCGate,A,B,1.85),platform=scSup(SCGate,{x:B[0],z,hx:1.75,hz:1.65,top:B[1],y0:B[1]-.23,noWall:true,tag:'streamGateway'});
 SCGate.g.box(B[0],B[1]-.2,z,3.5,.2,3.3,WOOD,-1,0);
 for(const dx of[-1.45,1.45])for(const dz of[-1.32,1.32])bamboo(SCGate.g,[B[0]+dx,0,z+dz],[B[0]+dx,B[1]-.15,z+dz],.09);
 scLadder(SCGate,B[0]+side*1.95,z,B[1],-side*Math.PI/2,platform,[B[0]+side*1.1,B[1],z]);SC.gateways.push({side,z,bridge,platform})
}
SCGate.mesh=scUpload(SCGate.g);SCGate.g=null;
function scEnter(source){
 SC.active=true;SC.origin={source,on:PK.on,stage:PK.stage,phase:GAME.phase,cp:PK.cp,node:PK.node,route:PK.route,auto:PK.auto};
 PK.on=true;PK.stage='free';GAME.phase='free';PK.auto=false;PK.mode=H.air?'air':'run';H.on=-1;PK.att=null;PK.rope=null;PK.inh=[0,0,0];PK.assist=null;PK.mk=null;RN.active=false;
 CAM6.yaw=CAM.yaw;CAM.off=0;SC.lastSafe=H.p.slice();setCP({p:()=>SC.lastSafe.slice(),yaw:H.yaw});scSync();unlockMsg('Свободный город. Крыши, мостики и лестницы; путь назад открыт.')
}
function scExit(source){
 const o=SC.origin;SC.active=false;SC.origin=null;PK.mk=null;PK.assist=null;PK.rope=null;PK.auto=!!o?.auto;
 if(source==='north'){PK.on=false;PK.stage='';PK.mode='run';PK.sup=null;H.on=-1;H.air=false;H.p[1]=ground(H.p[0],H.p[2]);GAME.phase=CAR.passed&&TV.on?'tram':'street'}
 else{PK.on=true;PK.stage='s4';GAME.phase='pk_s4';PK.mode='run';if(!PKN.length)buildRoute();PK.node=o?.on?o.node:NI.s4;PK.route=o?.route||'';if(o?.cp&&o.on)PK.cp=o.cp;else{const p=H.p.slice();setCP({p:()=>p.slice(),node:NI.s4,yaw:H.yaw})}RN.active=true;RN.guide=null}
 for(const C of [...SC.tiles.values()])scDrop(C)
}
function scGateAt(p){return SC.gateways.find(g=>Math.sign(p[0])===g.side&&Math.abs(p[2]-g.z)<1.5&&p[1]>4&&Math.abs(p[0])>21&&Math.abs(p[0])<35)}
{const h0=heroTick;heroTick=function(dt){
 if(!SC.active){
  if(!PK.on&&H.on===-1&&!H.air&&H.p[2]>=Z0-1.35&&H.vz>.75&&Math.abs(H.p[0])<5.9){scEnter('north');PK.sup=null}
  else if(PK.on&&PK.mode==='run'&&scGateAt(H.p)&&Math.abs(H.p[0])>26&&Math.sign(H.p[0])*H.vx>.4)scEnter('side')
  else if(H.p[2]>24&&!PK.on){scEnsure(0,0)} // preload the original entrance
 }
 if(SC.active){
  scSync();
  if(PK.mode==='run'&&IN.roll>0&&PK.ropeCool<=0){for(const R of ROPES){if(!R.streamTop)continue;const t=R.streamTop;if(dist6(H.p,t)<.8){IN.roll=0;grabRope(R,1);break}}}
 }
 h0(dt);
 if(SC.active&&PK.mode==='run'&&!H.air){
  if(H.p[2]<33.4&&Math.abs(H.p[0])<5.9&&H.p[1]<.7&&H.vz<-.5){scExit('north');return}
  if(scGateAt(H.p)&&Math.abs(H.p[0])<25.7&&Math.sign(H.p[0])*H.vx<-.4){scExit('side');return}
  // A real, stable contact becomes the recovery point. Do not save a moving or midair root.
  const p=H.p;if(PK.sup||floorY(p[0],p[2])>=-.01){if(!SC.lastSafe||dist6(p,SC.lastSafe)>6)SC.lastSafe=p.slice()}
 }
}}
{const f0=floorY;floorY=function(x,z){const [i,j]=scCell(x,z);if(scAllowed(i,j)&&(SC.active||j===0&&i===0&&SC.tiles.has('0:0')))return 0;if(SC.active&&!(Math.abs(x)<6&&z>=31&&z<SC.z0))return -60;return f0(x,z)}}
{const d0=deathCheck;deathCheck=function(){if(SC.active){if(PK.rsp<0&&H.p[1]<-8)respawn('streamFall');return}d0()}}
{const n0=navTick;navTick=function(){if(SC.active){PK.mk=null;PK.hintJ=false;return null}return n0()}}
{const c0=climbMove;climbMove=function(dt,up,J){const R=PK.rope;c0(dt,up,J);
 if(SC.active&&R?.streamBottom&&PK.mode==='climb'&&PK.u<=.001&&up<0){H.p=R.streamBottom.slice();H.air=false;H.vx=H.vz=H.vy=0;PK.mode='run';PK.rope=null;PK.sup=null;PK.ropeCool=.8;go('land',.12)}
}}
{const r0=restart;restart=function(sc){SC.active=false;SC.origin=null;for(const C of [...SC.tiles.values()])scDrop(C);return r0(sc)}}
{const d0=v6Draw;v6Draw=function(mirror){d0(mirror);const U=P_W.U;gl.uniform4f(U.uAnim,0,0,0,0);
 if(Math.abs(CAM.eye[2]+156)<100)draw(SCGate.mesh,I4);
 for(const C of SC.tiles.values())if(Math.abs(C.x-CAM.eye[0])<124&&Math.abs(C.z+32-CAM.eye[2])<124)draw(C.mesh,I4)
}}
{const c0=pkCam;pkCam=function(dt){if(SC.active){CAM6.yaw+=IN.camDX;IN.camDX=0;CAM.off=0}c0(dt);
 if(SC.active&&!(QA&&window.QAVIEW))for(const C of SC.tiles.values())for(const b of C.buildings){if(Math.abs(CAM.eye[0]-b.x)<b.w/2+.25&&Math.abs(CAM.eye[2]-b.z)<b.d/2+.25&&CAM.eye[1]<b.h+.8)CAM.eye[1]=b.h+.95}
}}
{const m0=minimap;minimap=function(){if(!SC.active)return m0();const S=192,c=96,k=1.5,X=x=>c+(x-H.p[0])*k,Y=z=>c+(z-H.p[2])*k;
 mc.clearRect(0,0,S,S);mc.save();mc.beginPath();mc.arc(c,c,c-4,0,Math.PI*2);mc.clip();mc.fillStyle='#0b0814e0';mc.fillRect(0,0,S,S);
 for(const C of SC.tiles.values()){mc.fillStyle='#272238';mc.fillRect(X(C.x-32),Y(C.z),64*k,64*k);mc.strokeStyle='#4d4359';mc.lineWidth=12*k;mc.beginPath();mc.moveTo(X(C.x),Y(C.z));mc.lineTo(X(C.x),Y(C.z+64));mc.moveTo(X(C.x-32),Y(C.z));mc.lineTo(X(C.x+32),Y(C.z));mc.stroke();
 for(const b of C.buildings){mc.fillStyle='#786470';mc.beginPath();mc.moveTo(X(b.x-b.w/2),Y(b.z));mc.lineTo(X(b.x),Y(b.z-b.d/2));mc.lineTo(X(b.x+b.w/2),Y(b.z));mc.lineTo(X(b.x+b.w/2),Y(b.z+b.d/2));mc.lineTo(X(b.x-b.w/2),Y(b.z+b.d/2));mc.closePath();mc.fill()}}
 mc.save();mc.translate(c,c);mc.rotate(-H.yaw+Math.PI);mc.fillStyle='#fff6e4';mc.beginPath();mc.moveTo(0,-10);mc.lineTo(7,8);mc.lineTo(0,4);mc.lineTo(-7,8);mc.closePath();mc.fill();mc.restore();mc.restore();mc.strokeStyle='#ff9be8aa';mc.lineWidth=3;mc.beginPath();mc.arc(c,c,c-4,0,Math.PI*2);mc.stroke()
}}
if(QA)window.StreamCityRuntime={state:SC,cell:scCell,allowed:scAllowed,rand:scRand,ensure:scEnsure,enter:scEnter,exit:scExit,sync:scSync};
"""
b.write_text(s.replace(mark,code+'\n'+mark))
