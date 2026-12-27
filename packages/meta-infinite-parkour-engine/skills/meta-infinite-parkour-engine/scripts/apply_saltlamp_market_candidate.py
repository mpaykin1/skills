from pathlib import Path
import sys
src,dst=map(Path,sys.argv[1:])
assert src.resolve()!=dst.resolve()
s=src.read_text()
def rep(a,b):
 global s
 assert s.count(a)==1,(a[:80],s.count(a))
 s=s.replace(a,b)
# move actual canopy to shared deformable mesh; ladder at street-facing edge
rep(" for(let i=0;i<8;i++){const x0=-.98+i*.245,x1=x0+.245;g.quad([x0,2.46,-.72],[x1,2.46,-.72],[x1,2.2,.78],[x0,2.2,.78],i%2?WH:RD,-1,11);g.tri([x0,2.2,.78],[x1,2.2,.78],[(x0+x1)/2,2.05,.8],i%2?RD:WH)}"," marketLadderMesh(g);")
rep("g.quad([-.95,2.45,-.7],[.95,2.45,-.7],[.95,2.2,.75],[-.95,2.2,.75],[.75,.12,.12],-1,0);","marketLadderMesh(g);")
# function declaration hoisted, no late constants
rep("function buildStall(){",'''function marketLadderMesh(g){const wood=[.36,.25,.16],edge=[.47,.35,.23];
 for(const x of [.43,.91]){g.cyl([x,.08,.88],[x,2.38,.88],.032,wood,7);
  for(const y of [.38,1.17,2.06])g.cyl([x,y,.55],[x,y,.88],.026,edge,6)}
 for(let y=.31;y<2.39;y+=.28)g.cyl([.43,y,.88],[.91,y,.88],.028,edge,7);
}
function buildStall(){''')
rep("vec3 anim(vec3 p){float m=uAnim.x;if(m<.5)return p;","vec3 anim(vec3 p){float m=uAnim.x;if(m<.5)return p;\n if(m>8.5){float w=max(0.,1.-pow(p.x/.98,2.))*max(0.,1.-pow((p.z-.03)/.75,2.));p.y-=uAnim.y*w;return p;}")
# split cloth mesh with sufficient tessellation for local sag
rep("for(let si=0;si<stallSpots.length;si++){const s=stallSpots[si];if(vis(s[1])&&(!mirror||Math.abs(s[1]-H.p[2])<45))draw(Math.abs(s[1]-H.p[2])<38?STALLV[si%4]:stallLoB,M4.trs([s[0],.15,s[1]],s[2]>0?-Math.PI/2:Math.PI/2));}",'''for(let si=0;si<stallSpots.length;si++){const s=stallSpots[si];if(vis(s[1])&&(!mirror||Math.abs(s[1]-H.p[2])<45)){const M=M4.trs([s[0],.15,s[1]],s[2]>0?-Math.PI/2:Math.PI/2);draw(Math.abs(s[1]-H.p[2])<38?STALLV[si%4]:stallLoB,M);gl.uniform4f(P_W.U.uAnim,9,MARKET.sag[si]||0,0,0);draw(MARKET_CLOTH,M);gl.uniform4f(P_W.U.uAnim,0,0,0,0);}}''')
rep("else if(near==='tram')startBoard();else{go('js',.08);","else if(near==='tram')startBoard();else if(near==='market')marketBegin(marketCandidate(true));else{go('js',.08);")
rep("const ctrl=H.air?2:H.st==='roll'?", "const ctrl=H.air?(MARKET.flight?.35:2):H.st==='roll'?")
rep("if(H.st==='vault')vaultTick(dt);else if(H.st==='board')boardTick(dt);","if(H.st==='vault')vaultTick(dt);else if(H.st==='board')boardTick(dt);else if(H.st==='marketClimb')marketStep(dt);")
rep("else if(H.st==='board'){if(BA&&BA.grip)tramGripPose(P);","else if(H.st==='marketClimb'){sample('walk',(MARKET.climb?.t||0)*.8%CL.walk.d,P);armsUp(P,.85,.85,.25,.25);P.t=[0,0,0]}\n else if(H.st==='board'){if(BA&&BA.grip)tramGripPose(P);")
# explicit parentheses instead of ternary ambiguity
s=s.replace("MARKET.flight?.35:2","MARKET.flight ? .35 : 2")
code=r'''
// ===== META PARKOUR market traversal v13: physical ladder, cloth spring and dynamic landing =====
const MARKET={climb:null,flight:null,press:null,cool:0,events:[],sag:new Float32Array(stallSpots.length)};
const markets=stallSpots.map((st,i)=>({id:'market:'+i,i,x:st[0],z:st[1],side:st[2],yaw:st[2]>0?-Math.PI/2:Math.PI/2}));
for(const o of markets)registerParkour(o.id,'market',o);
const MARKET_CLOTH=(()=>{const g=new Geo(),c1=[.78,.14,.12],c2=[.9,.85,.75],y=z=>mix(2.46,2.2,(z+.72)/1.5);
 for(let i=0;i<8;i++){const a=-.98+i*.245,b=a+.245,c=i%2?c2:c1;
  for(let j=0;j<8;j++)for(let k=0;k<2;k++){const z0=-.72+j*1.5/8,z1=z0+1.5/8,x0=mix(a,b,k/2),x1=mix(a,b,(k+1)/2);g.quad([x0,y(z0),z0],[x1,y(z0),z0],[x1,y(z1),z1],[x0,y(z1),z1],c,-1,11)}
  g.tri([a,2.2,.78],[b,2.2,.78],[(a+b)/2,2.05,.8],i%2?c1:c2)}
 return g.vao()})();
function marketY(lz){return .15+mix(2.46,2.2,cl((lz+.72)/1.5,0,1))}
function marketMark(type,o,extra={}){MARKET.events.push({type,id:o.id,...extra});if(MARKET.events.length>100)MARKET.events.shift()}
function marketCandidate(manual=false){if(PK.on||H.on!==-1||H.air||H.st==='roll'||H.st==='vault'||MARKET.cool>0||MARKET.climb||MARKET.press||H.p[1]>.65)return null;
 let b=null;for(const o of markets){if(Math.abs(o.z-H.p[2])>2)continue;const [x,z]=toLocal(o,H.p[0],H.p[2]);if(Math.abs(x-.67)>(manual?.58:.40)||z<.89||z>(manual?1.65:1.40))continue;
  if(!manual&&(Math.hypot(H.vx,H.vz)<.6||H.vx*o.side<.45))continue;const score=(x-.67)**2+(z-1.2)**2;if(!b||score<b.score)b={o,score,x,z}}
 return b}
function marketBegin(c){if(!c)return false;MARKET.climb={o:c.o,t:0,phase:'catch',a:[c.x,H.p[1],c.z]};H.air=true;H.vx=H.vz=H.vy=0;IN.jump=0;go('marketClimb',.14);marketMark('ladder',c.o);return true}
function marketRoot(o,x,y,z){const p=fromLocal(o,x,z);H.p=[p[0],y,p[1]];H.yaw=o.side*Math.PI/2;H.vx=H.vy=H.vz=0}
function marketStep(dt){const b=MARKET.climb;if(!b)return;b.t+=dt;const o=b.o;
 if(IN.roll>0){IN.roll=0;MARKET.climb=null;MARKET.cool=.65;H.air=true;H.vy=0;H.vx=-o.side*2.3;go('ja',.12);return}
 if(b.phase==='catch'){const u=ss(cl(b.t/.25,0,1));marketRoot(o,mix(b.a[0],.67,u),mix(b.a[1],.15,u),mix(b.a[2],1.23,u));if(u>=1){b.phase='up';b.t=0}return}
 if(b.phase==='up'){const y=Math.min(2.15,.15+b.t*1.35);marketRoot(o,.67,y,1.23);if(y>=2.15){b.phase='pull';b.t=0}return}
 const u=ss(cl(b.t/.62,0,1)),z=mix(1.23,.36,ss(cl((b.t-.17)/.45,0,1)));marketRoot(o,mix(.67,.46,u),mix(2.15,marketY(.36)+.06,u),z);
 if(b.t>=.62){marketRoot(o,.46,marketY(.36),.36);MARKET.climb=null;MARKET.cool=.3;H.air=false;go('land',.12);marketMark('awning',o)}
}
function marketOn(){if(PK.on||H.on!==-1||MARKET.climb)return null;
 for(const o of markets){if(Math.abs(o.z-H.p[2])>1.3)continue;const [x,z]=toLocal(o,H.p[0],H.p[2]);if(Math.abs(x)<.94&&z>-.70&&z<.76&&Math.abs(H.p[1]-marketY(z))<.25)return o}return null}
function marketIntercept(p,vy,carriers){const disc=vy*vy-2*15.5*(ROOF-p[1]);if(disc<=0)return null;
 const t=(vy+Math.sqrt(disc))/15.5,eff=(1-Math.exp(-.35*t))/.35;let b=null;for(const c of carriers){if(!c.active())continue;const q=c.position(),v=c.velocity(),dx=q[0]-p[0],dz=q[2]+v[2]*t-p[2],z=cl(dz,-TRAM_L/2+.85,TRAM_L/2-.85),vx=dx/eff,vz=(dz-z)/eff;
  if(Math.hypot(vx,vz)>6.6||Math.abs(dx)<.5)continue;const d=Math.hypot(vx,vz);if(!b||d<b.d)b={c,vx,vz,t,d}}
 return b}
function marketBounce(o){const vy=10.35,b=marketIntercept(H.p,vy,TramCarriers.filter(c=>c.k<3));
 // Plan once at takeoff, never teleport or steer toward a train after launch.
 H.air=true;H.vy=vy;H.vx=b?b.vx:-o.side*4.8;H.vz=b?b.vz:cl(H.vz,-3.5,3.5);MARKET.flight={o,target:b?.c.id||null,t:0};MARKET.press=null;MARKET.sag[o.i]=.27;MARKET.cool=.65;IN.jump=0;go('js',.1);SND.jump();marketMark('bounce',o,{target:b?.c.id||null})}
function marketTouchdown(p0,p1,vy,carriers){if(vy>=0||p0[1]<ROOF||p1[1]>ROOF)return null;const f=cl((p0[1]-ROOF)/Math.max(.0001,p0[1]-p1[1]),0,1),x=mix(p0[0],p1[0],f),z=mix(p0[2],p1[2],f);
 for(const c of carriers){if(!c.active()||c.k>=3)continue;const q=c.position();if(Math.abs(x-q[0])<TRAM_W/2-.22&&Math.abs(z-q[2])<TRAM_L/2-.25)return {c,x,z,q}}return null}
{const n0=nearAction;nearAction=function(){const n=n0();return n||marketCandidate(true)&&'market'||null}}
{const s0=streetMove;streetMove=function(dt){const prev=H.p.slice(),wasAir=H.air,vy=H.vy;s0(dt);
 if(PK.on||H.st==='board'||MARKET.climb)return;
 if(MARKET.flight){const f=MARKET.flight;f.t+=dt;const hit=marketTouchdown(prev,H.p,vy-15.5*dt,TramCarriers);
  if(hit){H.on=hit.c.k;H.last=hit.c.k;H.lp=[hit.x-hit.q[0],hit.z-hit.q[2]];H.p=[hit.x,ROOF,hit.z];H.vz=cl(H.vz-hit.c.velocity()[2],-6.6,6.6);H.air=false;H.vy=0;MARKET.flight=null;GAME.phase='roof';GAME.marker=[TRACK,ROOF,0];go('land',.12);SND.land();marketMark('tram-roof',f.o,{tram:hit.c.id});return}
  if(!H.air){MARKET.flight=null;marketMark('safe-land',f.o)}return}
 if(wasAir&&!H.air&&vy< -2){const o=marketOn();if(o){MARKET.press={o,t:0};marketMark('awning-contact',o);return}}
 if(H.st==='loc'||H.st==='land')marketBegin(marketCandidate(false))
}}
{const h0=heroTick;heroTick=function(dt){MARKET.cool=Math.max(0,MARKET.cool-dt);for(let i=0;i<MARKET.sag.length;i++)MARKET.sag[i]*=Math.exp(-5*dt);
 if(!PK.on&&!H.air&&!MARKET.climb){const o=marketOn();if(o&&(IN.jump>0||MARKET.press)){if(!MARKET.press)MARKET.press={o,t:0};const P=MARKET.press;P.t+=dt;MARKET.sag[o.i]=.27*ss(cl(P.t/.12,0,1));if(P.t>=.12)marketBounce(o);else{IN.jump=0;H.vx=H.vz=0;worldTick6(dt);H.t+=dt;return}}else MARKET.press=null}
 h0(dt)}}
{const re0=restart;restart=function(sc){MARKET.climb=null;MARKET.flight=null;MARKET.press=null;MARKET.cool=0;MARKET.sag.fill(0);MARKET.events.length=0;return re0(sc)}}
if(QA)window.MarketRuntime={state:MARKET,markets,candidate:marketCandidate,intercept:marketIntercept,touchdown:marketTouchdown};
'''
end="\n})().catch(e=>";assert s.count(end)==1;s=s.replace(end,code+end)
dst.write_text(s)
