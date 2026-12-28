// META Infinite Parkour v0.8: district transport; no alternate character controller.
const DRT=createDistrictRoutes(scAllowed,scRand,(()=>{try{return localStorage}catch(_){return null}})(),(i,j)=>{const c=SC.tiles.get(scKey(i,j));return c&&c.ropes.filter(r=>r.streamTop).length>=4&&c.sups.filter(s=>s.tag==='streamWalk').length>=3});
const DP={lines:new Map(),meshes:new Map(),clock:DRT.memory.clock,nextPlan:0,cell:'',plan:null,lastDock:null,run:null,events:[],archiveFlush:0,
 everBuilt:0,everFreed:0,peakLines:0,ped:null,contact:null};
function dpEvt(kind,obj){DP.events.push({kind,...obj,t:+DP.clock.toFixed(3)});if(DP.events.length>50)DP.events.shift()}
function dpSupport(C,o){return scSup(C,{...o,act:()=>SC.active})}
function dpStation(C,g,l,side){
 const p=(side?l.b:l.a),e=l.axis==='E',x=p[0]+(e?0:-2.38),z=p[2]+(e?2.20:0),h=l.h;
 const dock=dpSupport(C,{x,z,hx:e?2:.90,hz:e?.90:2,top:h,y0:h-.19,noWall:false,tag:'districtDock'});
 dock.dock={id:l.id,side};g.box(x,h-.19,z,dock.hx*2,.19,dock.hz*2,WOOD2,-1,0);
 const ax=e?1:0,az=e?0:1;for(let k=-3;k<=3;k++){const t=k*.52;g.box(x+ax*t,h+.001,z+az*t,e?.035:1.74,.012,e?1.74:.035,TIN,-1,5)}
 // Patched iron facing, lantern on outer edge and supporting piers, not in boarding lane.
 for(const t of [-1.64,1.64]){const a=[x+t*ax-(e?0:.74),h-.18,z+t*az+(e?.74:0)];g.cylc([a[0],0,a[2]],a,.08,TIN,6,5);if(h>2)dpSupport(C,{x:a[0],z:a[2],hx:.08,hz:.08,top:h-.19,y0:0,noStand:true,tag:'districtPier'})}
 const a=[x-1.65*ax-(e?0:.83),h,z-1.65*az+(e?.83:0)];dpSupport(C,{x:a[0],z:a[2],hx:.09,hz:.09,top:h+1.32,y0:h,noStand:true,tag:'districtLamp'});
 g.cyl(a,[a[0],h+1.12,a[2]],.035,TIN,5,5);g.ell([a[0],h+1.16,a[2]],.105,.15,.105,e?LANT:[.23,.66,.58],5,6);
 return dock;
}
function dpCarMesh(axis){if(DP.meshes.has(axis))return DP.meshes.get(axis);const g=new Geo(),rust=[.34,.21,.15],metal=[.32,.37,.36],livery=axis==='E'?[.45,.20,.14]:[.22,.40,.38];
 g.box(0,-.23,0,1.6,.23,3.4,WOOD2);g.box(0,-.25,0,1.38,.055,3.18,rust,-1,5);
 for(let j=-4;j<=4;j++)g.box(0,.001,j*.35,1.53,.012,.025,metal,-1,5);
 for(const end of[-1,1]){g.box(0,0,end*1.56,1.55,.23,.10,livery,-1,5);for(const side of[-1,1]){
 const x=side*.71,z=end*1.53;
 g.cyl([x,.18,z],[x,.71,z],.031,TIN,6,5);g.ell([x,.32,z+end*.055],.063,.073,.044,LANT,5,6);
 g.cylc([side*.55,-.15,end*1.1],[side*.74,-.15,end*1.1],.15,TIN,8,5)}
 g.cyl([-.73,.7,end*1.53],[.73,.7,end*1.53],.034,TIN,6,5)}
 const m=scUpload(g);DP.meshes.set(axis,m);return m;
}
function dpInstall(C){const g=new Geo(),i=C.i,j=C.j,x=i*64,z=34+j*64;
 C.transit={lines:[],draw:null};const solved=DRT.cellState(i,j);C.roofHistory=solved;for(const r of C.ropes)if(r.streamTop){r.districtId=[i,j];r.districtKey='ladder:'+C.ropes.indexOf(r);r.done=solved.ladders.includes(r.districtKey)}const add=(l)=>{if(!l)return;const p=DRT.pose(l,DP.clock),F=frame6(p,l.axis==='E'?Math.PI/2:0);
 const s=dpSupport(C,{F,x:0,z:0,hx:.8,hz:1.70,top:0,y0:-.25,tag:'districtFerry'});s.ferry=l;for(const end of [-1,1])dpSupport(C,{F,x:0,z:end*1.55,hx:.77,hz:.052,top:.74,y0:.01,noStand:true,tag:'districtEndRail'});
 const v={l,F,s};C.transit.lines.push(v);DP.lines.set(l.id,v);registerParkour('district:'+l.id,'frame',F);
 dpStation(C,g,l,0);dpStation(C,g,l,1);
 // End hubs own connectors; each line owns its non-overlapping track length.
 const e=l.axis==='E';for(const sign of[-1,1]){const dx=e?0:sign*.55,dz=e?sign*.55:0;
 g.box((l.a[0]+l.b[0])/2+dx,l.h-.36,(l.a[2]+l.b[2])/2+dz,e?Math.abs(l.b[0]-l.a[0])+3.5:.07,.085,e?.07:Math.abs(l.b[2]-l.a[2])+3.5,TIN,-1,5)}
 if(!e){for(let pos=4;pos<47;pos+=12){const zz=l.a[2]+pos;dpSupport(C,{x:l.a[0]+.61,z:zz,hx:.075,hz:.075,top:l.h-.34,y0:0,noStand:true,tag:'districtTrackPier'});g.cylc([l.a[0]+.61,.01,zz],[l.a[0]+.61,l.h-.34,zz],.075,metal18,6,5)}}
 DP.everBuilt++};
 const metal18=[.27,.31,.30];add(DRT.line(i,j,'E'));add(DRT.line(i,j,'N'));
 const north=scAllowed(i,j+1),south=scAllowed(i,j-1);
 if(north||south){
 // Keep the transfer landing clear of the east/west train below. Source runMove walks this ramp.
 const A=[x-9,.05,z+.10],B=[x+.35,3.50,z+.10],dx=B[0]-A[0],dy=B[1]-A[1],half=dx/2+.08;
 dpSupport(C,{x:(A[0]+B[0])/2,z:A[2],hx:.84,hz:half,yaw:Math.PI/2,top:(A[1]+B[1])/2,ramp:-dy*half/dx,y0:.01,noWall:true,tag:'districtRamp'});
 for(let k=0;k<24;k++){const t=k/24,u=(k+1)/24,x0=mix(A[0],B[0],t),x1=mix(A[0],B[0],u),y0=mix(A[1],B[1],t),y1=mix(A[1],B[1],u);
 g.quad([x0,y0,A[2]-.84],[x0,y0,A[2]+.84],[x1,y1,A[2]+.84],[x1,y1,A[2]-.84],k%4?WOOD:WOOD2)}
 const zp=z+(north?7.55:.8),zm=z-(south?7.55:.8);
 const q=dpSupport(C,{x:x+.42,z:(zp+zm)/2,hx:.90,hz:(zp-zm)/2,top:3.5,y0:3.29,noWall:false,tag:'districtMezzanine'});
 g.box(q.x,3.29,q.z,1.8,.21,zp-zm,WOOD2);
 }
 C.transit.draw=scUpload(g);DP.peakLines=Math.max(DP.peakLines,DP.lines.size)
}
{const before=scBuild;scBuild=function(i,j,upload=true){const C=before(i,j,upload);if(upload)dpInstall(C);return C}}
{const before=scDrop;scDrop=function(C){if(C.transit){const g=C.transit.draw;if(g){gl.deleteVertexArray(g.va);gl.deleteBuffer(g.b)}for(const v of C.transit.lines){
 const F=v.F,reg=ParkourIds.get(F);if(reg){ParkourRegistry.delete(reg.id);ParkourIds.delete(F)}const n=FR.indexOf(F);if(n>=0)FR.splice(n,1);DP.lines.delete(v.l.id);DP.everFreed++}}
 return before(C)}}
{const before=worldTick6;worldTick6=function(dt){const r=before(dt);DP.clock+=dt;for(const {l,F} of DP.lines.values()){const p=DRT.pose(l,DP.clock);
 // v17 saves frame previous poses before dynamics. Its ordinary carry(), supVel(), airMove(), land() own every displacement.
 for(let k=0;k<3;k++){F.p[k]=p[k];F.v[k]=dt>1e-6?(p[k]-F.pp[k])/dt:0}}
 return r}}
function dpEnd(ok,why){const u=DP.run;if(!u)return;const act=u.l.axis==='E'?(u.side?'W':'E'):(u.side?'S':'N');
 DRT.note(act,ok,Math.max(.01,DP.clock-u.t));if(ok){DRT.cellMark(u.l.i,u.l.j,'rides',u.l.id+':'+u.side);DRT.cellMark(u.l.i+u.l.di,u.l.j+u.l.dj,'rides',u.l.id+':'+u.side)}dpEvt(ok?'completed':'failed',{act,id:u.l.id,reason:why,travel:+u.distance.toFixed(2)});DP.run=null;DP.nextPlan=0}
function dpObserve(dt){
 const p=H.p,s=PK.sup,d=s?.dock,l=s?.ferry,now=DP.clock,live=PK.mode==='run'&&!H.air;
 if(!SC.active){if(DP.run)dpEnd(false,'left-district');DP.lastDock=null;DP.ped=null;DP.cell='';return}
 DRT.memory.clock=now;const [i,j]=scCell(p[0],p[2]),cell=scKey(i,j);
 if(cell!==DP.cell){DRT.visit(i,j);DP.cell=cell;DP.nextPlan=0}
 if(!DP.plan||now>=DP.nextPlan){DP.plan=DRT.plans(i,j,now,2,p)[0]||null;DP.nextPlan=now+2.0}
 if(PK.rsp>=0){if(DP.run)dpEnd(false,'respawn');DP.ped=null;DP.lastDock=null;return}
 if(l&&live&&!DP.run&&DP.lastDock&&DP.lastDock.id===l.id&&now-DP.lastDock.t<2.3){
 const side=DP.lastDock.side,pos=DRT.pose(l,now),end=side?l.b:l.a;if(Math.hypot(pos[0]-end[0],pos[2]-end[2])<=1.8){DP.run={l,side,t:now,last:p.slice(),distance:0};dpEvt('boarded',{id:l.id,side})}}
 if(DP.run){const u=DP.run,dp=Math.hypot(...p.map((v,k)=>v-u.last[k]));if(dp>Math.max(.38,dt*21+.1)){dpEnd(false,'discontinuity')}
 else {u.last=p.slice();const a=u.side?u.l.b:u.l.a;u.distance=Math.max(u.distance,Math.hypot(p[0]-a[0],p[2]-a[2]));
 if(live&&l?.id===u.l.id){}
 else if(live&&d?.id===u.l.id&&d.side!==u.side&&u.distance>41)dpEnd(true,'opposite-dock-contact');
 else if(live||now-u.t>u.l.cycle+5)dpEnd(false,'left-before-transfer')}}
 if(d&&live)DP.lastDock={...d,t:now};
 // Ground exploration is learned only on an uninterrupted walked hub-to-hub segment.
 const nearHub=Math.abs(p[0]-i*64)<5&&Math.abs(p[2]-(34+j*64+4))<6;
 if(l||PK.rsp>=0||p[1]>1)DP.ped=null;
 if(live&&nearHub&&p[1]<1&&!l){if(DP.ped&&cell!==DP.ped.id&&Math.abs(i-DP.ped.i)+Math.abs(j-DP.ped.j)===1&&now-DP.ped.t>=7){
 DRT.note('P',true,now-DP.ped.t);dpEvt('walked',{from:DP.ped.id,to:cell})}
 if(!DP.ped||cell!==DP.ped.id)DP.ped={id:cell,i,j,t:now}}
 if(now-DP.archiveFlush>14){DRT.save();DP.archiveFlush=now}
}
{const before=heroTick;heroTick=function(dt){const r=before(dt);dpObserve(dt);return r}}
{const before=v6Draw;v6Draw=function(mirror){before(mirror);if(!SC.active)return;
 const u=P_W.U;gl.uniform4f(u.uAnim,0,0,0,0);for(const C of SC.tiles.values()){if(C.transit&&Math.hypot(C.x-CAM.eye[0],C.z+32-CAM.eye[2])<113)draw(C.transit.draw,I4)}
 for(const {l,F} of DP.lines.values()){if(Math.hypot(F.p[0]-CAM.eye[0],F.p[2]-CAM.eye[2])>93)continue;draw(dpCarMesh(l.axis),M4.trs(F.p,F.yaw))}}}
{const before=minimap;minimap=function(){before();if(!SC.active)return;const X=x=>96+(x-H.p[0])*1.5,Y=z=>96+(z-H.p[2])*1.5;
 mc.save();mc.beginPath();mc.arc(96,96,91,0,Math.PI*2);mc.clip();const best=DP.plan?.steps[0];
 for(const {l,F} of DP.lines.values()){
 mc.strokeStyle=l.axis==='E'?'#ab8469':'#668d83';mc.lineWidth=1.6;mc.beginPath();mc.moveTo(X(l.a[0]),Y(l.a[2]));mc.lineTo(X(l.b[0]),Y(l.b[2]));mc.stroke();mc.fillStyle='#e7cb9a';mc.fillRect(X(F.p[0])-2,Y(F.p[2])-2,4,4)}
 if(best){const l=DP.lines.get(best.id)?.l;if(l){const c=SC.tiles.get(scKey(...best.from));const aim=best.mode==='roofs+walk'&&c?.ropes[0]?.streamBottom?c.ropes[0].streamBottom:best.mode==='ride'?(best.side?l.b:l.a):[64*best.to[0],0,34+64*best.to[1]+4];mc.strokeStyle='#ffdc9c';mc.beginPath();mc.arc(X(aim[0]),Y(aim[2]),5,0,Math.PI*2);mc.stroke()}}mc.restore()}}
if(QA)window.DistrictRouteQA={DP,DRT,observe:dpObserve,advance:(n,dt=1/60)=>{if(!Number.isInteger(n)||n<1||n>120||!Number.isFinite(dt)||dt<=0||dt>.05)throw RangeError("bounded input replay");for(let k=0;k<n;k++)advanceParkourWorld(dt)},getState:()=>({p:H.p.slice(),mode:PK.mode,support:PK.sup?.tag||'floor',ferry:PK.sup?.ferry?.id,dock:PK.sup?.dock,clock:DP.clock,events:DP.events.slice(),memory:DRT.memory})};

