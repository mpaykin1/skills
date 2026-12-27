from pathlib import Path
import sys
if len(sys.argv)!=3: raise SystemExit('usage: python apply_saltlamp_tram_candidate.py INPUT_HTML OUTPUT_HTML')
source,target=map(Path,sys.argv[1:]);
if source.resolve()==target.resolve(): raise SystemExit('Preserve original: choose a new output HTML')
s=source.read_text()
# exact source insertion in tram model, before roof
mark=' // крыша: дуга кремовая, вентиляционные короба, поручни'
assert s.count(mark)==1
s=s.replace(mark,''' // Рабочие наружные поручни и ступеньки: точки контакта совпадают с ParkourGrip.
 for(const sd of [-1,1])for(const zz of [-4.3,-2.15,0,2.15,4.3]){
   const x=sd*(hw+.13),br=[.36,.32,.24],rim=[.69,.59,.40],w=.49;
   for(const dz of [-w,w]){g.cyl([x,.41,zz+dz],[x,4.32,zz+dz],.032,br,7,5);
    for(const yy of [.52,2.04,3.52,4.14]){g.cyl([sd*hw,yy,zz+dz],[x,yy,zz+dz],.03,rim,7,5);g.box(sd*(hw+.025),yy-.055,zz+dz,.055,.11,.095,[.28,.26,.21],-1,5)}}
   for(const yy of [.52,.91,1.29,1.67,2.05,2.43,2.81,3.19,3.57,3.95,4.32])g.cyl([x,yy,zz-w],[x,yy,zz+w],yy===2.05?.035:.025,rim,8,5);
   g.box(sd*(hw+.13),.46,zz,.27,.075,.98,[.25,.24,.21],-1,5);
 }
'''+mark)
# earlier pose branch uses original skeleton and existing jump/hold animations
old="else if(H.st==='board'){if(H.t<.4)sample('js',.02+H.t*1.05,P);else sample('ja',H.t-.4,P)}"
new="else if(H.st==='board'){if(BA&&BA.grip)tramGripPose(P);else if(H.t<.4)sample('js',.02+H.t*1.05,P);else sample('ja',H.t-.4,P)}"
assert s.count(old)==1;s=s.replace(old,new)
# apply arm contacts after original skeletal solve, prior to cloth
old="const gy=H.on>=0?ROOF:ground(H.p[0],H.p[2]);"
assert s.count(old)==1;s=s.replace(old,"if(BA&&BA.grip&&H.st==='board')tramGripIK();const gy=H.on>=0?ROOF:ground(H.p[0],H.p[2]);")
# manual fall from old roof: remove forced reset, preserve ground exit (stage 1/2 only)
old="if(H.p[1]<.2){H.p[1]=0;H.air=false;H.on=-1;GAME.fade=0;setTimeout(()=>{const k=Math.max(0,H.last);H.on=k;H.lp=[0,TRAM_L/2-1.2];H.p=[TRACK,ROOF,tramZ(k)+H.lp[1]];H.vx=H.vz=0;go('loc',.05);GAME.fade=1},500);go('land',.05)}"
assert s.count(old)==1;s=s.replace(old,"if(H.p[1]<.2){H.p[1]=ground(H.p[0],H.p[2]);H.air=false;H.on=-1;H.vy=0;H.vz-=TV.v;GAME.phase='tram';TRGR.cool=.65;go('land',.08);SND.land()}")
# preserve source blocks. add module before closing.
code=r'''
// ===== META INFINITE PARKOUR: local frame tram traversal =====
// Single source of truth: original H/PK, no second character controller.
const TRGR={cool:0,last:null,events:[],slots:[-4.3,-2.15,0,2.15,4.3]};
const ParkourRegistry=new Map(),ParkourIds=new WeakMap();
function registerParkour(id,kind,obj){if(ParkourIds.has(obj))return ParkourIds.get(obj);
 const entry={id,kind,obj};ParkourIds.set(obj,entry);ParkourRegistry.set(id,entry);return entry}
for(const [list,kind] of [[SUPS,'surface'],[ROPES,'rope'],[HANGS,'hang'],[FR,'frame']]){
 list.forEach((obj,i)=>registerParkour(kind+':'+(obj.tag||'object')+':'+i,kind,obj))}
const TramCarriers=TRF.map((F,k)=>({id:'tram:'+k,k,F,sup:TRSUP[k],active:()=>TV.on,position:()=>[TRAMS[k].x,0,tramZ(k)],velocity:()=>[0,0,-TV.v]}));
TramCarriers.push({id:'tram:other',k:3,F:OTF,sup:OTS,active:()=>OT.on,position:()=>[OTF.p[0],0,OT.z],velocity:()=>[0,0,-OT.v]});
for(const c of TramCarriers)registerParkour(c.id,'tram',c);
function tramCandidate(manual=false){
 if(!TV.on&&!OT.on||TRGR.cool>0||H.air||H.on>=0||H.st==='vault'||H.st==='roll'||BA&&BA.grip||H.p[1]>.65)return null;
 if(PK.on&&PK.mode!=='run')return null;
 const speed=Math.hypot(H.vx,H.vz),hw=TRAM_W/2;let best=null;
 for(const c of TramCarriers){if(!c.active())continue;
  const p=c.position(),v=c.velocity(),dx=H.p[0]-p[0],s=dx<0?-1:1,xgap=Math.abs(dx)-hw;
  if(xgap<.12||xgap>(manual?.87:.59))continue;
  if(!manual&&(speed<.68||-s*H.vx<.48))continue; // no passive grabs of a passing tram
  if(Math.hypot(H.vx-v[0],H.vz-v[2])>8)continue;
  const rel=H.p[2]-p[2];for(const z of TRGR.slots){
   const dz=Math.abs(z-rel);if(dz>(manual?.82:.57))continue;
   const score=dz*dz+xgap*xgap;
   if(!best||score<best.score)best={c,s,z,score};
  }
 }
 return best;
}
function gripEvent(type,b){TRGR.last={type,id:b.c.id,side:b.s};TRGR.events.push(TRGR.last);if(TRGR.events.length>80)TRGR.events.shift()}
function beginTramGrip(candidate){if(!candidate)return false;
 const {c,s,z}=candidate,p=c.position(),side=PK.on?'pk':'street';
 BA={grip:true,c,s,z,side,phase:'catch',t:0,d:.28,wait:0,age:0,
   start:[H.p[0]-p[0],H.p[1],H.p[2]-p[2]],lx:H.p[0]-p[0],ly:H.p[1],lz:H.p[2]-p[2]};
 H.air=true;H.on=-1;H.onCar=false;H.vy=0;H.vx=0;H.vz=0;
 if(side==='pk'){PK.mode='tramGrip';PK.sup=null;PK.inh=[0,0,0];PK.assist=null}
 IN.jump=0;IN.roll=0;go('board',.14);SND.whoosh();gripEvent('grab',BA);return true;
}
function gripPoseRoot(b){const p=b.c.position();H.p=[p[0]+b.lx,b.ly,p[2]+b.lz];H.vx=H.vz=0;H.vy=0;
 H.yaw+=angD(-b.s*Math.PI/2,H.yaw)*(1-Math.exp(-12*b.dt));H.lean=damp(H.lean,0,8,b.dt)}
function releaseTram(b){const vel=b.c.velocity();BA=null;TRGR.cool=.9;H.on=-1;H.air=true;H.vy=1.6;H.vx=b.s*2.7;H.vz=vel[2];const cx=b.c.position()[0];H.p[0]=cx+b.s*Math.max(b.s*(H.p[0]-cx),TRAM_W/2+.35);
 if(b.side==='pk'){PK.mode='air';PK.inh=vel.slice();H.vz=0;PK.sup=null;PK.ropeCool=.55}
 GAME.phase=b.side==='pk'?GAME.phase:'tram';go('js',.12);SND.jump();gripEvent('release',b)}
function endTramClimb(b){const p=b.c.position();H.p=[p[0]+b.s*(TRAM_W/2-.48),ROOF,p[2]+b.z];H.air=false;H.vx=H.vz=H.vy=0;
 if(b.side==='pk'){PK.mode='run';PK.sup=b.c.sup;PK.evt=true;PK.inh=[0,0,0]}
 else if(b.c.k<3){H.on=b.c.k;H.last=b.c.k;H.lp=[b.s*(TRAM_W/2-.48),b.z];GAME.phase='roof';GAME.marker=[TRACK,ROOF,0]}
 else{PK.on=true;PK.mode='run';PK.sup=b.c.sup}
 BA=null;TRGR.cool=.6;go('land',.13);SND.land();gripEvent('roof',b)}
function tramGripStep(dt,jump,roll,bot=false){
 const b=BA;if(!b||!b.grip)return;
 b.dt=dt;b.age+=dt;b.t+=dt;
 if(!b.c.active()){releaseTram(b);return}
 if(roll&&b.phase!=='pull'){IN.roll=0;releaseTram(b);return}
 const hw=TRAM_W/2;
 if(b.phase==='catch'){const u=ss(cl(b.t/b.d,0,1));b.lx=mix(b.start[0],b.s*(hw+.46),u);b.ly=mix(b.start[1],.52,u);b.lz=mix(b.start[2],b.z,u);
  if(b.t>=b.d){b.phase='ride';b.t=0;gripEvent('ride',b)}}
 else if(b.phase==='ride'){b.lx=b.s*(hw+.46);b.ly=.52;b.lz=b.z;b.wait+=dt;
  if(jump||bot&&b.wait>.65){IN.jump=0;b.phase='climb';b.t=0;gripEvent('climb',b)}}
 else if(b.phase==='climb'){b.ly=Math.min(ROOF-.45,.52+b.t*1.72);if(b.ly>=ROOF-.45){b.phase='pull';b.t=0;b.start=[b.lx,b.ly,b.lz]}}
 else if(b.phase==='pull'){const u=ss(cl(b.t/.72,0,1)),lift=ss(cl(b.t/.30,0,1)),cross=ss(cl((b.t-.23)/.49,0,1));b.ly=mix(b.start[1],ROOF+.12,lift)-.12*u;b.lx=mix(b.start[0],b.s*(hw-.48),cross);if(b.t>=.72){endTramClimb(b);return}}
 gripPoseRoot(b);
}
function tramGripPose(P){const b=BA,phase=b.phase;
 if(phase==='climb'){sample('walk',(b.t*.78)%CL.walk.d,P);armsUp(P,.85,.85,.3,.3)}
 else if(phase==='pull'){sample('jl',.1+cl(b.t/.72,0,1)*.25,P);armsUp(P,.5,.5,.3,.3)}
 else{sample('ja',.18,P);armsUp(P,.7,.7,.2,.2)}
 P.t=[0,0,0];}
function tramGripIK(){
 const b=BA;if(!b||!b.grip||b.phase==='catch'||b.phase==='pull'&&b.t>.35)return;
 const p=b.c.position(),x=p[0]+b.s*(TRAM_W/2+.13);
 const rungs=[.52,.91,1.29,1.67,2.05,2.43,2.81,3.19,3.57,3.95,4.32];
 // Two-bone contact solver from actual rig lengths; elbows point out of the body.
 for(const [h,k,a,sign] of [[7,8,9,-1],[15,16,17,1]]){
  const S=BP[h],l1=len(sub(J[k],J[h])),l2=len(sub(J[a],J[k])),z=p[2]+b.z+sign*.18;
  const ty=b.phase==='ride'?2.05:rungs.reduce((best,y)=>Math.abs(y-(S[1]+.10))<Math.abs(best-(S[1]+.10))?y:best,2.05);
  const T=[x,ty,z],d=sub(T,S),raw=len(d);if(raw<.01||raw>l1+l2+.09)continue;
  const n=nor(d),L=cl(raw,Math.abs(l1-l2)+.002,l1+l2-.002),along=(l1*l1-l2*l2+L*L)/(2*L),height=Math.sqrt(Math.max(0,l1*l1-along*along));
  let bend=[b.s, -.55,sign*.25];bend=nor(sub(bend,mul(n,dot(bend,n))));const E=add(add(S,mul(n,along)),mul(bend,height)),A=add(S,mul(n,L));
  BM[h]=qmul(qarc(qrot(BM[h],sub(J[k],J[h])),sub(E,S)),BM[h]);BM[k]=qmul(qarc(qrot(BM[k],sub(J[a],J[k])),sub(A,E)),BM[k]);
  BP[k]=E;BP[a]=A;BM[a]=BM[k].slice();
 }
}
{const near0=nearAction;nearAction=function(){const n=near0();if(n==='car')return n;return tramCandidate(true)?'tram':null}}
startBoard=function(){return beginTramGrip(tramCandidate(true))};
boardTick=function(dt){tramGripStep(dt,IN.jump>0,IN.roll>0,IN.idle>5)};
{const s0=streetMove;streetMove=function(dt){s0(dt);if(H.st==='loc'||H.st==='land')beginTramGrip(tramCandidate(false))}}
{const r0=runMove;runMove=function(dt){r0(dt);if(PK.mode==='run'&&H.st!=='roll')beginTramGrip(tramCandidate(false))}}
MODES.tramGrip=(dt,J,R,A)=>tramGripStep(dt,J,R,!!A);
{const h0=heroTick;heroTick=function(dt){TRGR.cool=Math.max(0,TRGR.cool-dt);h0(dt)}}
{const re0=restart;restart=function(sc){BA=null;TRGR.cool=0;TRGR.last=null;TRGR.events.length=0;return re0(sc)}}
if(QA)window.ParkourRuntime={registry:ParkourRegistry,carriers:TramCarriers,state:TRGR,candidate:tramCandidate,get grip(){return BA},step:tramGripStep};
'''
end="\n})().catch(e=>"
assert s.count(end)==1;s=s.replace(end,code+end)
target.write_text(s)
