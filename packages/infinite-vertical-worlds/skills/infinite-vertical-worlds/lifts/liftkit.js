// ===== IVW LIFT KIT (Infinite Vertical Worlds): ship lift with counterweights, high aqueduct canal, water lock, people lift =====
// Each moving part is real XYZ geometry. One route state drives the boat, caisson, counterweights, cables, sheaves, gates
// and water levels together, so everything agrees. No teleports; speeds ease in and out (inertia).
const DESC=-4-(lip(levels-1)-3),YB=Y(levels-1),SHEAVE_Y=CANAL_Y+5.5,CAGE_X=13.2,CAGE_Z=-16.3,CAGE_TOP=6.0,CAGE_LO=Y(1)+.9,CAGE_HI=1.2;
const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
const bez=(a,b,d,e,u)=>{let v=1-u;return [0,1,2].map(i=>v*v*v*a[i]+3*v*v*u*b[i]+3*v*u*u*d[i]+u*u*u*e[i])};
function descentPath(s){let z=-4.0-s,y=0;for(let i=0;i<levels-1;i++){let l=lip(i);if(z<l){let u=clamp((l-z)/2.8,0,1);y-=DROP*u*u;}}let x=3.25*Math.sin(s*.38)*Math.exp(-s*.055)+.9*Math.sin(s*.15);return [x,y,z];}
const ROUTE=(()=>{const E=descentPath(DESC),Lp=[0,YB,LIFT_Z],T=[0,CANAL_Y,LIFT_Z],C0=[CX,CANAL_Y,LIFT_Z+10],C1=[CX,CANAL_Y,LOCK_A-1.4],K=[CX,CANAL_Y,LOCK_MID],K0=[CX,0,LOCK_MID],S0=descentPath(0);
const seg=[
 {n:'descent',len:DESC,f:u=>descentPath(u*DESC)},
 {n:'toLift',len:9,sp:1.5,f:u=>bez(E,add(E,[0,0,-3]),add(Lp,[0,0,3.5]),Lp,u)},
 {n:'liftWait',len:1.6,sp:1,f:()=>Lp},
 {n:'liftUp',len:CANAL_Y-YB,sp:4.6,f:u=>[0,mix(YB,CANAL_Y,smooth(u)),LIFT_Z]},
 {n:'liftTop',len:1.3,sp:1,f:()=>T},
 {n:'bridge',len:22,sp:2.4,f:u=>bez(T,[-8,CANAL_Y,LIFT_Z],[CX,CANAL_Y,LIFT_Z+3],C0,u)},
 {n:'canal',len:C1[2]-C0[2],sp:3.8,f:u=>[CX,CANAL_Y,mix(C0[2],C1[2],u)]},
 {n:'lockIn',len:LOCK_MID-C1[2],sp:1.2,f:u=>[CX,CANAL_Y,mix(C1[2],LOCK_MID,u)]},
 {n:'lockClose',len:1.8,sp:1,f:()=>K},
 {n:'lockLower',len:CANAL_Y,sp:.7,f:u=>[CX,mix(CANAL_Y,0,smooth(u)),LOCK_MID]},
 {n:'lockOpen',len:1.8,sp:1,f:()=>K0},
 {n:'exit',len:30,sp:2.2,f:u=>bez(K0,[CX,0,-1],[0,0,3],S0,u)}];
let start=[],acc=0;for(let s of seg){start.push(acc);acc+=s.len;}
function at(pos){pos=((pos%acc)+acc)%acc;let k=seg.length-1;while(k>0&&start[k]>pos)k--;let u=clamp((pos-start[k])/seg[k].len,0,1);return {p:seg[k].f(u),k,n:seg[k].n,u,pos,s:pos-start[k]};}
function speed(pos){let a=at(pos);if(a.k===0){let q=descentPath(a.s+.025),slope=Math.abs(q[1]-a.p[1])/.025;return 2.55/(1+slope*.13);}return seg[a.k].sp;}
return {at,speed,total:acc,start};})();
const ST={pos:0,vel:0,lap:0,time:0,yaw:0,pitch:0,roll:0,boat:[0,0,-4],seg:ROUTE.at(0)};
{let a=ROUTE.at(0).p,b=ROUTE.at(.12).p;ST.yaw=Math.atan2(b[2]-a[2],b[0]-a[0]);}
function routeStep(dt){let tgt=ROUTE.speed(ST.pos);ST.vel+=(tgt-ST.vel)*Math.min(1,dt*1.6);ST.pos+=ST.vel*dt;if(ST.pos>=ROUTE.total){ST.pos-=ROUTE.total;ST.lap++;}}
function routePose(dt){let a=ROUTE.at(ST.pos),b=ROUTE.at(ST.pos+.12),d=sub(b.p,a.p),hz=Math.hypot(d[0],d[2]);ST.seg=a;ST.boat=[a.p[0],a.p[1]+.08*Math.sin(ST.time*2.3),a.p[2]];if(hz>.004){let ty=Math.atan2(d[2],d[0]),df=Math.atan2(Math.sin(ty-ST.yaw),Math.cos(ty-ST.yaw));ST.yaw+=df*Math.min(1,dt*5);}ST.pitch=mix(ST.pitch,hz>.004?clamp(Math.atan2(d[1],hz),-1.14,.12):0,Math.min(1,dt*6));ST.roll=.055*Math.sin(ST.time*1.8);}
// Mechanism camera: while the ship is lifted or locked the camera turns to show the whole machine, then eases back.
function mechView(){let a=ST.seg,k=a.k,L=[7,6,22],K=[9,14+Math.max(0,CANAL_Y-a.p[1])*1.3,1.5];return k===1?[smooth(a.u),L]:k>=2&&k<=4?[1,L]:k===5?[1-smooth(a.u*1.4),L]:k===7?[smooth(a.u),K]:k>=8&&k<=10?[1,K]:k===11?[1-smooth(a.u*2),K]:[0,L];}
function mech(){let a=ST.seg,k=a.k,u=a.u,s=a.s,t=ST.time;
 let cy=k<=2?YB:k===3?a.p[1]:k===4?CANAL_Y:mix(CANAL_Y,YB,smooth((ST.pos-ROUTE.start[5]-5)/55));
 let lockY=k===0?mix(0,CANAL_Y,smooth((s-6)/18)):k<=8?CANAL_Y:k===9?a.p[1]:0;
 let gUp=k===8?1-smooth(u):k>=9?0:k===0?smooth((s-26)/5):1;
 let gDown=k===10?smooth(u):k===11?1:k===0?1-smooth(s/5):0;
 let c=t%17,cs=c<3?0:c<8.5?smooth((c-3)/5.5):c<11.5?1:1-smooth((c-11.5)/5.5),cageY=mix(CAGE_LO,CAGE_HI,cs);
 return {cy,cw:CANAL_Y+YB-cy+2,lockY,gUp,gDown,spin:(cy-YB)/.5,cageY,cageSpin:(cageY-CAGE_LO)/.6};}
const mechStatic=[],caissonM=[],cwM=[],cableM=[],cwCableM=[],wheelM=[],cageWheelM=[],lockWaterM=[],gateM=[],cageM=[],ropeM=[];
function wheel(r,m){for(let j=0;j<16;j++){let a=j*Math.PI/8,b=(j+1)*Math.PI/8;limb([0,Math.sin(a)*r,Math.cos(a)*r],[0,Math.sin(b)*r,Math.cos(b)*r],.1*r,.1*r,m);}for(let j=0;j<6;j++){let a=j*Math.PI/3;limb([0,0,0],[0,Math.sin(a)*r*.93,Math.cos(a)*r*.93],.05*r,.04*r,'wood');}ell(0,0,0,.3*r,.22*r,.22*r,m,7);}
mesh=wheelM;wheel(.5,'gold');mesh=cageWheelM;wheel(.6,'gold');
// Caisson (water surface at local y=0). Low +z end and low -x side let the boat sail in at the bottom and out at the top.
mesh=caissonM;box(0,-1.15,0,2.95,.25,6.3,'wood');box(1.35,-1.15,0,.25,1.7,6.3,'wood');box(-1.35,-1.15,0,.25,.8,6.3,'wood');for(let s of [-1,1])box(0,-1.15,s*3.05,2.95,.8,.25,'gold');
for(let s of [-1,1])for(let t of [-1,1])limb([s*1.3,-1.15,t*2.6],[s*1.3,4.1,t*2.6],.07,.07,'gold');for(let t of [-1,1])box(0,3.9,t*2.6,2.9,.3,.3,'wood');
quad([-1.2,0,-2.9],[-1.2,0,2.9],[1.2,0,2.9],[1.2,0,-2.9],'waterLight');
mesh=cwM;for(let t of [-1,1]){box(0,0,t*3.6,2.6,2.4,.7,'rockDark');for(let y of [.3,1.9])box(0,y,t*3.6,2.7,.18,.8,'gold');}
mesh=cableM;for(let s of [-1,1])for(let t of [-1,1])limb([s,0,t*2.6],[s,-1,t*2.6],.035,.035,'shadow');
mesh=cwCableM;for(let s of [-1,1])for(let t of [-1,1])limb([s,0,t*3.6],[s,-1,t*3.6],.035,.035,'shadow');
mesh=lockWaterM;quad([CX-1.75,0,LOCK_A],[CX-1.75,0,LOCK_B],[CX+1.75,0,LOCK_B],[CX+1.75,0,LOCK_A],'waterLight');
mesh=gateM;box(0,-1.4,0,3.5,5,.3,'wood');for(let y of [-.6,1.2,3.0])box(0,y,0,3.6,.14,.38,'gold');limb([0,3.6,0],[0,4.6,0],.06,.06,'shadow');
mesh=ropeM;limb([0,0,0],[0,-1,0],.03,.03,'shadow');
// People lift: open cage with a lantern-carrying passenger.
mesh=cageM;box(0,0,0,1.9,.15,1.9,'wood');box(0,2.35,0,2.0,.15,2.0,'wood');for(let s of [-1,1])for(let t of [-1,1])limb([s*.85,0,t*.85],[s*.85,2.35,t*.85],.05,.05,'gold');for(let s of [-1,1]){box(s*.88,1.0,0,.06,.08,1.8,'gold');box(0,1.0,s*.88,1.8,.08,.06,'gold');}
ell(0,.62,0,.2,.36,.17,'hero');ell(0,1.18,0,.14,.17,.14,'skin');ell(0,1.29,0,.15,.07,.15,'shadow');for(let s of [-1,1])limb([0,.4,s*.09],[0,.02,s*.11],.07,.05,'hero');limb([0,.85,.17],[.28,.62,.28],.05,.04,'hero');limb([0,.85,-.17],[-.1,.5,-.25],.05,.04,'hero');limb([.3,.62,.3],[.3,.42,.3],.015,.015,'gold');ell(.3,.32,.3,.09,.12,.09,'gold',7);
mesh=mechStatic;
// Ship-lift tower: four masonry columns, timber rings and braces, guide rails, sheave axles, roof with torches.
for(let sx of [-4.6,4.6])for(let sz of [-3.8,3.8])box(sx,YB-2.5,LIFT_Z+sz,.9,13.1-YB,.9,'wall');
for(let y=YB+1;y<10;y+=6){for(let sz of [-3.8,3.8])box(0,y,LIFT_Z+sz,9.2,.35,.35,'wood');for(let sx of [-4.6,4.6])box(sx,y,LIFT_Z,.35,.35,7.6,'wood');}
for(let y=YB+1;y<4;y+=6)for(let sx of [-4.6,4.6]){if(sx<0&&y>-7)continue;limb([sx,y,LIFT_Z-3.8],[sx,y+6,LIFT_Z+3.8],.07,.07,'wood');limb([sx,y,LIFT_Z+3.8],[sx,y+6,LIFT_Z-3.8],.07,.07,'wood');}
for(let sx of [-1.75,1.75])for(let sz of [-2.95,2.95])box(sx,YB-1,LIFT_Z+sz,.18,SHEAVE_Y-YB,.18,'gold');
for(let sz of [-3.1,3.1])box(0,SHEAVE_Y-.15,LIFT_Z+sz,9.2,.3,.3,'gold');
box(0,10.6,LIFT_Z,10.2,.3,8.6,'rockDark');for(let s of [-1,1])quad([s*5.1,10.9,LIFT_Z-4.3],[0,12.7,LIFT_Z-4.3],[0,12.7,LIFT_Z+4.3],[s*5.1,10.9,LIFT_Z+4.3],'roof');
for(let sx of [-4.6,4.6])for(let sz of [-3.8,3.8])torch(sx*1.08,10.9,LIFT_Z+sz*1.1);
box(0,YB-3,LIFT_Z-5.6,26,3.3,4.6,'rockDark');for(let x=-20;x<=20;x+=5)ridgeRock(x,YB-1,LIFT_Z-9.5+Math.sin(x)*.8,3+hash(x,1)*1.5,7+hash(x,2)*8,x*13+5);
// High aqueduct canal: closed trough profile swept along the route, brass copings, flowing water, masonry piers.
const B5=[[0,CANAL_Y,LIFT_Z],[-8,CANAL_Y,LIFT_Z],[CX,CANAL_Y,LIFT_Z+3],[CX,CANAL_Y,LIFT_Z+10]];let pts=[];for(let j=1;j<=12;j++)pts.push(bez(...B5,j/12));for(let z=LIFT_Z+13;z<LOCK_A-.2;z+=4)pts.push([CX,CANAL_Y,z]);pts.push([CX,CANAL_Y,LOCK_A-.2]);
const prof=[[-1.85,3.45],[-1.85,1.8],[1.85,1.8],[1.85,3.45],[1.6,3.45],[1.6,2.2],[-1.6,2.2],[-1.6,3.45]];
const nrm=pts.map((p,i)=>{let q=pts[Math.min(i+1,pts.length-1)],o=pts[Math.max(i-1,0)],t=unit([q[0]-o[0],0,q[2]-o[2]]);return [-t[2],0,t[0]];});
const secs=pts.map((p,i)=>prof.map(([l,y])=>[p[0]+nrm[i][0]*l,y,p[2]+nrm[i][2]*l]));
for(let i=0;i<secs.length-1;i++){for(let j=0;j<8;j++){let k=(j+1)%8;quad(secs[i][j],secs[i+1][j],secs[i+1][k],secs[i][k],j===3||j===7?'gold':'wall');}let w=(q,l)=>[pts[q][0]+nrm[q][0]*l,CANAL_Y,pts[q][2]+nrm[q][2]*l];quad(w(i,-1.6),w(i+1,-1.6),w(i+1,1.6),w(i,1.6),'waterLight');}
function groundY(z){for(let i=0;i<levels;i++){if(z<=back(i)+.01&&z>=front(i))return Y(i)-2.5;if(i<levels-1&&z<lip(i)&&z>lip(i)-2.8)return Y(i+1)-2.5;}return YB-2.5;}
pts.forEach((p,i)=>{if(i%2||(Math.abs(p[0])<5.5&&Math.abs(p[2]-LIFT_Z)<4.5))return;let g=groundY(p[2]);box(p[0],g,p[2],1.1,1.8-g,1.1,'wall');box(p[0],1.45,p[2],1.8,.35,1.8,'gold');for(let y=g+4;y<0;y+=7)box(p[0],y,p[2],1.4,.3,1.4,'rockDark');});
// Water lock: chamber walls, floor, two vertical-lift gates in tall frames with winch drums and torches.
{const LZ=(LOCK_A+LOCK_B)/2,LL=LOCK_B-LOCK_A+1;for(let s of [-1,1]){box(CX+s*2.05,-1.6,LZ,.6,5.3,LL,'wall');box(CX+s*2.05,3.7,LZ,.9,.2,LL,'gold');}box(CX,-1.75,LZ,4.7,.25,LL,'rockDark');
for(let zg of [LOCK_A,LOCK_B]){for(let s of [-1,1]){box(CX+s*2.05,3.7,zg,.55,8.7,.55,'wall');torch(CX+s*2.5,12.4,zg);}box(CX,12.2,zg,4.9,.45,.6,'wood');ell(CX+1.3,12.95,zg,.35,.35,.5,'gold',8);}}
// People-lift frame between the village shore and the first lower reservoir.
for(let s of [-1,1])box(CAGE_X+s*1.2,Y(1)-2,CAGE_Z,.3,6.6-(Y(1)-2),.3,'wood');box(CAGE_X,6.6,CAGE_Z,2.8,.35,.4,'wood');box(CAGE_X,CAGE_TOP-.15,CAGE_Z-.6,2.6,.3,.3,'gold');
box(CAGE_X,Y(1)-3,CAGE_Z-1.1,3.4,CAGE_LO-(Y(1)-3),3.8,'rockDark');box(CAGE_X,-1.5,-14.3,3.4,CAGE_HI+1.5,1.8,'rock');torch(CAGE_X+1.7,6.6,CAGE_Z+.3);
// ===== FAR VALLEYS: no void beyond the cascade. Both sides get valleys that step down with the cascade, a river, lakes, forests, mountains and gothic ruins =====
mesh=mechStatic;
const yStep=z=>{let y=0;for(let i=0;i<levels-1;i++)y-=DROP*smooth((lip(i)-z+1)/7);return y;};
const riverD=z=>34+9*Math.sin(z*.045)+4*Math.sin(z*.11+1.3);
const lakes=[];for(let i=0;i<levels;i++)for(let s of [-1,1]){let z=(i===0?-6:(lip(i-1)+(i===levels-1?front(i):lip(i)))/2)+hash(i,s)*6-3;lakes.push([s,z,6+hash(s,i)*4]);}
function farH(s,d,z){let base=yStep(z)+1.2,n=Math.sin(d*.21+z*.07+s)*Math.sin(z*.13-d*.09)*.5+.5,rise=smooth((d-6)/40),h=base+rise*(4+n*16)+(d>55?(d-55)*.9:0);let rv=Math.exp(-Math.pow((d-riverD(z))/5,2));h=mix(h,base-1.6,rv*.9);for(let [ls,lz,lr] of lakes)if(ls===s){let k=Math.hypot(d-riverD(lz),(z-lz)*.7)/lr;if(k<1.4)h=mix(base-1.8,h,smooth((k-.7)/.7));}return h;}
for(let s of [-1,1]){const D=3,Z=3,nd=25,z0=-168,nz=73,H=[];for(let a=0;a<=nd;a++){H.push([]);for(let b=0;b<=nz;b++)H[a].push(farH(s,a*D,z0+b*Z));}
 for(let a=0;a<nd;a++)for(let b=0;b<nz;b++){let d=a*D,z=z0+b*Z;if(z>3&&22+d<56)continue;let x0=s*(22+d),x1=s*(22+d+D),base=yStep(z)+1.2,hh=(H[a][b]+H[a+1][b]+H[a][b+1]+H[a+1][b+1])/4,slope=Math.abs(H[a+1][b]-H[a][b])+Math.abs(H[a][b+1]-H[a][b]),m=hh>base+13||slope>5?(hash(a,b,s)>.5?'rock':'rockDark'):hh<base-.6?'riverbed':Math.exp(-Math.pow((d-riverD(z))/7,2))>.5?'grassLit':hash(a,b)>.45?'grass':'forest';quad([x0,H[a][b],z],[x0,H[a][b+1],z+Z],[x1,H[a+1][b+1],z+Z],[x1,H[a+1][b],z],m);}
 // river: a ribbon of flowing water that steps down with the cascade
 for(let z=z0;z<50;z+=2){let x=v=>s*(22+riverD(v)),y=v=>yStep(v)+.4;quad([x(z)-3,y(z),z],[x(z+2)-3,y(z+2),z+2],[x(z+2)+3,y(z+2),z+2],[x(z)+3,y(z),z],'waterLight');}
 for(let [ls,lz,lr] of lakes)if(ls===s){let cx=s*(22+riverD(lz)),cy=yStep(lz)+.42;for(let j=0;j<14;j++){let a=j*Math.PI/7,b=(j+1)*Math.PI/7,r=lr*1.15;tri([cx,cy,lz],[cx+Math.cos(a)*r,cy,lz+Math.sin(a)*r/.7],[cx+Math.cos(b)*r,cy,lz+Math.sin(b)*r/.7],'waterLight');}}
 // forests of dark firs on the slopes
 for(let j=0;j<95;j++){let d=4+hash(j,s,3)*50,z=-165+hash(s,j,7)*210;if(z>3&&22+d<56)continue;let h=farH(s,d,z),base=yStep(z)+1.2;if(h<base+.7||Math.exp(-Math.pow((d-riverD(z))/6,2))>.35)continue;let x=s*(22+d),t=1.6+hash(j,s)*2.2;limb([x,h,z],[x,h+t*.35,z],.12,.1,'wood');for(let k=0;k<7;k++){let a=k*Math.PI*2/7,b=(k+1)*Math.PI*2/7,r=t*.38;tri([x+Math.cos(a)*r,h+t*.3,z+Math.sin(a)*r],[x+Math.cos(b)*r,h+t*.3,z+Math.sin(b)*r],[x,h+t*1.25,z],k%2?'forest':'grass');}}
}
function spire(x,y,z,w,h){box(x,y,z,w,h,w,'wall');let t=y+h,a=[x-w/2,t,z-w/2],b=[x+w/2,t,z-w/2],c=[x+w/2,t,z+w/2],e=[x-w/2,t,z+w/2],p=[x,t+w*2.6,z];tri(a,b,p,'roof');tri(b,c,p,'rockDark');tri(c,e,p,'roof');tri(e,a,p,'rockDark');}
function gothicRuin(x,y,z,k,seed){let L=6*k,W=3.2*k;box(x,y-2,z,W+1,2.2,L+1,'rockDark');
 for(let side of [-1,1])for(let j=0;j<4;j++){let zz=z-L/2+L*(j+.5)/4,hh=(3.2+2.4*hash(seed,j,side))*k;box(x+side*W/2,y,zz,.45*k,hh,L/4*.8,'wall');box(x+side*(W/2+.25*k),y+hh*.35,zz,.12*k,hh*.4,.5*k,'window');}
 spire(x-W*.3,y,z-L/2-.8*k,1.3*k,(9+4*hash(seed,1))*k);box(x+W*.3,y,z-L/2-.8*k,1.2*k,(4+3*hash(seed,2))*k,1.2*k,'wall');
 arch(x,y,z+L/2,W,4.5*k,.7*k);for(let q=0;q<3;q++)box(x+(hash(seed,q+5)-.5)*W*2,y-.2,z+L/2+1.5*k+q*.8*k,.6*k,.5*k,.9*k,'rock');}
// back valley behind the ship lift: lake, slopes rising into mountains, ruins on the shore
{const backH=(x,z)=>{let t=-152-z,n=Math.sin(x*.13+z*.09)*Math.sin(z*.17-x*.05)*.5+.5,h=YB+1.2+smooth((t-4)/45)*(6+n*24)+Math.max(0,Math.abs(x)-60)*.5;let k=Math.hypot(x*.8,(z+176)*1.1)/13;if(k<1.5)h=mix(YB-1.5,h,smooth((k-.75)/.75));return h;};
 for(let x=-96;x<96;x+=3)for(let z=-236;z<-152;z+=3){if(z>=-168&&Math.abs(x)>=22)continue;let a=backH(x,z),b=backH(x,z+3),c=backH(x+3,z+3),e=backH(x+3,z),hh=(a+b+c+e)/4,sl=Math.abs(e-a)+Math.abs(b-a),m=hh>YB+15||sl>5?(hash(x,z)>.5?'rock':'rockDark'):hh<YB-.4?'riverbed':hash(x,z,2)>.5?'grass':'forest';quad([x,a,z],[x,b,z+3],[x+3,c,z+3],[x+3,e,z],m);}
 for(let j=0;j<16;j++){let a=j*Math.PI/8,b=(j+1)*Math.PI/8,r=15;tri([0,YB+.42,-176],[Math.cos(a)*r/.8,YB+.42,-176+Math.sin(a)*r/1.1],[Math.cos(b)*r/.8,YB+.42,-176+Math.sin(b)*r/1.1],'waterLight');}
 for(let [x,z,k] of [[-24,-190,1.7],[22,-196,1.4],[-6,-205,2.1],[40,-178,1.2]])gothicRuin(x,backH(x,z),z,k,Math.round(x+z));}
for(let s of [-1,1])for(let j=0;j<7;j++){let z=-158+j*26+hash(j,s)*8,d=riverD(z)+(hash(s,j,4)>.5?11:-10)+hash(j,s,5)*3;if(z>3&&22+d<56)continue;gothicRuin(s*(22+d),farH(s,d,z),z,1.1+hash(s,j,6)*.7,j*7+(s>0?3:0));}
function mechParts(){let m=mech(),S=SHEAVE_Y;return [
 [caissonM,[0,m.cy,LIFT_Z],0,1],[cwM,[0,m.cw,LIFT_Z],0,1],
 [cableM,[0,S,LIFT_Z],0,Math.max(.05,S-(m.cy+4.2))],[cwCableM,[0,S,LIFT_Z],0,Math.max(.05,S-(m.cw+2.4))],
 [wheelM,[1,S,LIFT_Z+3.1],m.spin,1],[wheelM,[-1,S,LIFT_Z+3.1],m.spin,1],[wheelM,[1,S,LIFT_Z-3.1],-m.spin,1],[wheelM,[-1,S,LIFT_Z-3.1],-m.spin,1],
 [lockWaterM,[0,m.lockY,0],0,1],[gateM,[CX,m.gUp*8,LOCK_A],0,1],[gateM,[CX,m.gDown*8,LOCK_B],0,1],
 [cageM,[CAGE_X,m.cageY,CAGE_Z],0,1],[ropeM,[CAGE_X,CAGE_TOP,CAGE_Z],0,Math.max(.05,CAGE_TOP-(m.cageY+2.5))],[cageWheelM,[CAGE_X,CAGE_TOP,CAGE_Z-.6],m.cageSpin,1]];}
try{window.__ivwLift={ST,ROUTE,mech};}catch(e){}
