// ===== Полное разрешение: герой, существо, глыбы, кольца компаса, обломки. Canvas 2D, чернильный контур, два тона cel =====
const FX={cv:$('fx'),x:null,dpr:1,w:0,h:0};FX.x=FX.cv.getContext('2d');
function fxResize(){const d=Math.min(devicePixelRatio||1,2);const w=Math.round(innerWidth*d),h=Math.round(innerHeight*d);if(FX.cv.width!==w||FX.cv.height!==h){FX.cv.width=w;FX.cv.height=h}FX.dpr=d;FX.w=w;FX.h=h}
const COL={ink:'#2b1a17',coat:'#ece1d2',coatS:'#c7b2a1',scarf:'#9b2a24',scarfS:'#62150f',shirt:'#2f2628',pants:'#3f2d29',pantsS:'#291d1a',boot:'#4c3429',bootS:'#33221b',skin:'#f1d3bf',skinS:'#d3a690',hair:'#2a1d1c',hairH:'#54403b',
 bone:'#efe7dc',boneS:'#c9baa8',flesh:'#2c2e4c',fleshS:'#1b1c31',rock:'#cfae9c',rockS:'#a8857a',rockH:'#e2c7b8',gold:'#d49a32',goldS:'#8a5a12',goldH:'#ffe2a0'};
// проекция мира в экран (та же матрица, что у ASCII-мира) → пиксели canvas
const CAM={vp:null,eye:[0,3,13],tgt:[0,1.5,0],roll:0,fov:.73,shake:0};
function proj(p){const m=CAM.vp;const x=m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],y=m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];
 return[(x/w*.5+.5)*FX.w,(1-(y/w*.5+.5))*FX.h,w]}
function pxPerM(p){const a=proj(p),b=proj([p[0],p[1]+1,p[2]]);return Math.hypot(a[0]-b[0],a[1]-b[1])}
// ---------- рисовальные помощники (единицы — метры, y вверх) ----------
let LW=.02;                                                       // толщина чернил в метрах (пересчитывается из пикселей)
function capsule(x,a,b,ra,rb,fill,shade,ink=true){                  // конечность: конус с круглыми концами, тень с одной стороны
 const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1e-4,nx=-dy/L,ny=dx/L;
 const path=()=>{x.beginPath();x.moveTo(a[0]+nx*ra,a[1]+ny*ra);x.lineTo(b[0]+nx*rb,b[1]+ny*rb);x.arc(b[0],b[1],rb,Math.atan2(ny,nx),Math.atan2(-ny,-nx),true);x.lineTo(a[0]-nx*ra,a[1]-ny*ra);x.arc(a[0],a[1],ra,Math.atan2(-ny,-nx),Math.atan2(ny,nx),true);x.closePath()};
 path();x.fillStyle=shade||fill;x.fill();
 if(shade){x.beginPath();const s=.42;x.moveTo(a[0]+nx*ra,a[1]+ny*ra);x.lineTo(b[0]+nx*rb,b[1]+ny*rb);x.lineTo(b[0]-nx*rb*s,b[1]-ny*rb*s);x.lineTo(a[0]-nx*ra*s,a[1]-ny*ra*s);x.closePath();x.fillStyle=fill;x.fill()}
 if(ink){path();x.lineWidth=LW;x.strokeStyle=COL.ink;x.stroke()}}
function poly(x,pts,fill,inkW=1,close=true){x.beginPath();x.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)x.lineTo(pts[i][0],pts[i][1]);if(close)x.closePath();if(fill){x.fillStyle=fill;x.fill()}if(inkW){x.lineWidth=LW*inkW;x.strokeStyle=COL.ink;x.stroke()}}
function smoothPoly(x,pts,fill,inkW=1){x.beginPath();const n=pts.length;const m=(i)=>[(pts[i%n][0]+pts[(i+1)%n][0])/2,(pts[i%n][1]+pts[(i+1)%n][1])/2];let s=m(n-1);x.moveTo(s[0],s[1]);for(let i=0;i<n;i++){const q=m(i);x.quadraticCurveTo(pts[i][0],pts[i][1],q[0],q[1])}x.closePath();if(fill){x.fillStyle=fill;x.fill()}if(inkW){x.lineWidth=LW*inkW;x.strokeStyle=COL.ink;x.stroke()}}
// лента по цепочке точек (шарф, хвост плаща, щупальце): ширина от w0 к w1
function ribbon(x,ch,w0,w1,fill,shade,torn=0,seed=1){const n=ch.length,L=[],Rr=[];for(let i=0;i<n;i++){const p=ch[i],q=ch[Math.min(n-1,i+1)],o=ch[Math.max(0,i-1)];let dx=q[0]-o[0],dy=q[1]-o[1];const l=Math.hypot(dx,dy)||1e-4;const w=mix(w0,w1,i/(n-1));L.push([p[0]-dy/l*w,p[1]+dx/l*w]);Rr.push([p[0]+dy/l*w,p[1]-dx/l*w])}
 const tip=[];if(torn){const a=L[n-1],b=Rr[n-1];for(let k=1;k<4;k++){const t=k/4;tip.push([mix(a[0],b[0],t)+(hash(seed,k)-.5)*torn,mix(a[1],b[1],t)+(hash(seed+3,k)-.5)*torn])}}
 const pts=L.concat(tip,Rr.slice().reverse());
 const sp=(P,f,w)=>{x.beginPath();x.moveTo(P[0][0],P[0][1]);for(let i=1;i<P.length-1;i++){const m=[(P[i][0]+P[i+1][0])/2,(P[i][1]+P[i+1][1])/2];x.quadraticCurveTo(P[i][0],P[i][1],m[0],m[1])}x.lineTo(P[P.length-1][0],P[P.length-1][1]);x.closePath();if(f){x.fillStyle=f;x.fill()}if(w){x.lineWidth=LW*w;x.strokeStyle=COL.ink;x.stroke()}};
 if(shade){sp(pts,shade,0);const H=[];for(let i=0;i<n;i++)H.push([mix(L[i][0],Rr[i][0],.45),mix(L[i][1],Rr[i][1],.45)]);sp(L.concat(H.reverse()),fill,0)}
 else sp(pts,fill,0);sp(pts,null,1)}
// ---------- цепочки с инерцией (Верле): шарф, плащ, щупальца догоняют тело ----------
class Chain{constructor(n,len,p){this.n=n;this.len=len;this.p=[];this.o=[];for(let i=0;i<n;i++){this.p.push([p[0],p[1]-i*len]);this.o.push([p[0],p[1]-i*len])}}
 step(anchor,dt,grav,wind,stiff=0,dirx=0,diry=-1,damp_=.985){this.tt=(this.tt||0)+dt;const P=this.p,O=this.o;P[0][0]=anchor[0];P[0][1]=anchor[1];
  for(let i=1;i<this.n;i++){const p=P[i],o=O[i];const vx=(p[0]-o[0])*damp_,vy=(p[1]-o[1])*damp_;o[0]=p[0];o[1]=p[1];const fl=this.flut?Math.sin(this.tt*this.flut-i*.75)*Math.abs(wind[0])*.9:0;p[0]+=vx+wind[0]*dt*dt;p[1]+=vy+(wind[1]-grav+fl)*dt*dt;
   if(stiff){const tx=P[i-1][0]+dirx*this.len,ty=P[i-1][1]+diry*this.len;p[0]=mix(p[0],tx,stiff);p[1]=mix(p[1],ty,stiff)}}
  for(let it=0;it<3;it++)for(let i=1;i<this.n;i++){const a=P[i-1],b=P[i];const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1e-5,d=(l-this.len)/l;if(i===1){b[0]-=dx*d;b[1]-=dy*d}else{a[0]+=dx*d*.5;a[1]+=dy*d*.5;b[0]-=dx*d*.5;b[1]-=dy*d*.5}}}
 shift(dx,dy){for(const p of this.p){p[0]+=dx;p[1]+=dy}for(const o of this.o){o[0]+=dx;o[1]+=dy}}}
// ---------- ГЕРОЙ: молодой боец, тёмные лохматые волосы, длинный красный шарф, светлый плащ ----------
const POSE0=()=>({lean:0,hip:.92,th:[.15,-.2],kn:[.1,.35],sh:[.5,-.3],el:[-1.6,-1.4],head:0,squash:1,fist:[1,1]});
function heroPose(H,t){const P=POSE0(),f=H.face,st=H.st,u=H.ut;const sp=Math.abs(H.vx);
 const breath=Math.sin(t*2.1)*.015;P.hip+=breath;P.head=Math.sin(t*1.3)*.03;
 if(st==='run'||(st==='idle'&&sp>.5)){const ph=H.ph,k=cl(sp/6,0,1);P.lean=.32*k;P.hip=.9-Math.abs(Math.sin(ph))*.05*k+.03;
  P.th=[Math.sin(ph)*.9*k-.1,Math.sin(ph+Math.PI)*.9*k-.1];P.kn=[(.4+Math.max(0,Math.cos(ph))*1.2)*k+.1,(.4+Math.max(0,Math.cos(ph+Math.PI))*1.2)*k+.1];
  P.sh=[Math.sin(ph+Math.PI)*.9*k+.1,Math.sin(ph)*.9*k+.1];P.el=[-1.3-.3*k,-1.3-.3*k]}
 else if(st==='idle'){P.lean=.08;P.th=[.32,-.38];P.kn=[.25,.55];P.hip=.86+breath;P.sh=[.9+Math.sin(t*2.1)*.05,.45];P.el=[-1.9,-2.1]}            // боевая стойка, кулаки у лица
 if(st==='atk'){const k=H.atk,w=u<.12?ss(u/.12):u<.3?1:1-ss((u-.3)/.25);
  if(k===0){P.lean=.25*w+.08;P.sh=[mix(.9,1.55,w),.4];P.el=[mix(-1.9,-.05,w),-2.1];P.th=[.45,-.45];P.kn=[.3,.5];P.hip=.84}           // прямой
  if(k===1){P.lean=.35*w+.08;P.sh=[.6,mix(.45,1.6,w)];P.el=[-1.9,mix(-2.1,-.05,w)];P.th=[.5,-.55];P.kn=[.35,.3];P.hip=.82}           // второй рукой
  if(k===2){P.lean=-.1*w+.1;P.sh=[mix(.9,2.6,w),.3];P.el=[mix(-1.9,-.6,w),-1.8];P.th=[.3,-.3];P.kn=[.5,.6];P.hip=.8+.1*w}           // снизу вверх
  if(k===3){P.lean=-.35*w;P.th=[mix(.3,1.55,w),-.2];P.kn=[mix(.3,.05,w),.4];P.sh=[.4,-.6];P.el=[-1.2,-.6];P.hip=.92}}                // удар ногой
 if(st==='dash'){P.lean=.75;P.hip=.62;P.th=[.9,-.9];P.kn=[1.3,.6];P.sh=[-.9,-1.1];P.el=[-.3,-.3]}
 if(st==='air'){const up=H.vy>0;P.lean=up?.15:.05;P.th=[up?.9:.5,up?.2:-.1];P.kn=[up?1.4:.8,up?1.1:.6];P.sh=[up?2.4:1.2,up?-.5:-.8];P.el=[-.6,-.6];P.hip=.95}
 if(st==='hurt'){const w=1-ss(cl(u/.45,0,1));P.lean=-.5*w;P.sh=[-.6,-1];P.el=[-.5,-.4];P.head=-.4*w;P.th=[.1,-.5];P.kn=[.5,.3]}
 if(st==='cast'){P.lean=.12;P.sh=[1.5,.3];P.el=[-.15,-1.7];P.th=[.42,-.45];P.kn=[.3,.5];P.hip=.84;P.fist=[0,1]}
 if(st==='slide'){P.lean=-.2;P.hip=.55;P.th=[1.4,.6];P.kn=[1.5,2.2];P.sh=[2.1,-1.4];P.el=[-.7,-.2];P.head=.15;P.fist=[0,0]}
 if(st==='down'){P.lean=.55;P.th=[1.5,-.25];P.kn=[1.55,2.3];P.sh=[.35,-.15];P.el=[-.3,-.2];P.head=.45;P.fist=[0,0]}                  // на колене, голова опущена
 if(st==='win'){P.lean=.05;P.th=[.15,-.15];P.kn=[.05,.1];P.sh=[.25,-.2];P.el=[-.2,-.25];P.head=-.1;P.fist=[1,0]}
 if(st==='crouch'){P.hip=.6;P.lean=.3;P.th=[1.2,.1];P.kn=[2,1.9];P.sh=[.9,-.3];P.el=[-1.8,-1.2]}
 return P}
function lerpPose(a,b,k){const o={};for(const key in b){const v=b[key];if(Array.isArray(v))o[key]=v.map((q,i)=>mix(a[key][i],q,k));else o[key]=mix(a[key],v,k)}return o}
function heroDraw(x,H,t){const P=H.pose;
 // скелет в метрах от точки пола между ног, y вверх, взгляд вправо (+x)
 const lowA=i=>{const th=P.th[i],sb=th-P.kn[i];return -Math.cos(th)*.44-Math.cos(sb)*.44};
 const hip=[0,H.ground?.075-Math.min(lowA(0),lowA(1)):P.hip],ch=[hip[0]+Math.sin(P.lean)*.5,hip[1]+Math.cos(P.lean)*.5],neck=[ch[0]+Math.sin(P.lean)*.1,ch[1]+Math.cos(P.lean)*.1];
 const hd=[neck[0]+Math.sin(P.lean+P.head)*.14,neck[1]+Math.cos(P.lean+P.head)*.14];
 const leg=i=>{const th=P.th[i],sb=th-P.kn[i];const h=[hip[0]+(i?-.04:.04),hip[1]];const kn=[h[0]+Math.sin(th)*.44,h[1]-Math.cos(th)*.44];const an=[kn[0]+Math.sin(sb)*.44,kn[1]-Math.cos(sb)*.44];return[h,kn,an]};
 const arm=i=>{const s=[ch[0]-(i?.07:-.02),ch[1]-.03];const a=P.sh[i]+P.lean;const e=[s[0]+Math.sin(a)*.29,s[1]-Math.cos(a)*.29];const b=a-P.el[i];const w=[e[0]+Math.sin(b)*.27,e[1]-Math.cos(b)*.27];return[s,e,w]};
 const L=[leg(0),leg(1)],A=[arm(0),arm(1)];H.joints={hip,ch,neck,hd,L,A};
 // хвосты плаща и шарфа (физика идёт в мире, здесь только рисуем в локальных)
 const toL=p=>[(p[0]-H.x)*H.face,p[1]-H.y];
 const coatB=H.coat[0].p.map(toL),coatF=H.coat[1].p.map(toL),sc0=H.scarf[0].p.map(toL),sc1=H.scarf[1].p.map(toL);
 // 1) дальние: шарф-хвост, задний хвост плаща, дальняя рука и нога
 ribbon(x,sc1,.05,.04,COL.scarfS,null,.06,3);
 ribbon(x,coatB,.12,.17,COL.coatS,null,.05,7);
 const legDraw=(l,dark)=>{capsule(x,l[0],l[1],.105,.085,dark?COL.pantsS:COL.pants,dark?null:COL.pantsS);capsule(x,l[1],[mix(l[1][0],l[2][0],.55),mix(l[1][1],l[2][1],.55)],.085,.07,dark?COL.pantsS:COL.pants,null);
  // обмотки на голени
  x.lineWidth=LW*.7;x.strokeStyle=COL.ink;for(let k=0;k<3;k++){const t=.62+k*.11;const p=[mix(l[1][0],l[2][0],t),mix(l[1][1],l[2][1],t)];x.beginPath();x.moveTo(p[0]-.06,p[1]+.02);x.lineTo(p[0]+.06,p[1]-.02);x.stroke()}
  const dir=Math.sign(l[2][0]-l[1][0]+1e-3);const toe=[l[2][0]+.17,l[2][1]-.05];poly(x,[[l[2][0]-.07,l[2][1]+.06],[l[2][0]+.06,l[2][1]+.06],[toe[0],toe[1]+.03],[toe[0]+.01,toe[1]-.03],[l[2][0]-.08,l[2][1]-.05]],dark?COL.bootS:COL.boot)};
 const armDraw=(a,dark,fist)=>{capsule(x,a[0],a[1],.075,.065,dark?COL.coatS:COL.coat,dark?null:COL.coatS);capsule(x,a[1],[mix(a[1][0],a[2][0],.8),mix(a[1][1],a[2][1],.8)],.065,.07,dark?COL.coatS:COL.coat,dark?null:COL.coatS);
  // тёмный нарукавник и кулак
  capsule(x,[mix(a[1][0],a[2][0],.7),mix(a[1][1],a[2][1],.7)],a[2],.045,.04,COL.shirt,null);
  if(fist){x.beginPath();x.arc(a[2][0],a[2][1],.06,0,TAU);x.fillStyle=dark?COL.skinS:COL.skin;x.fill();x.lineWidth=LW;x.strokeStyle=COL.ink;x.stroke();x.beginPath();x.moveTo(a[2][0]-.02,a[2][1]+.05);x.lineTo(a[2][0]+.04,a[2][1]+.02);x.lineWidth=LW*.6;x.stroke()}
  else{const d=Math.atan2(a[2][1]-a[1][1],a[2][0]-a[1][0]);poly(x,[[a[2][0]-Math.sin(d)*.04,a[2][1]+Math.cos(d)*.04],[a[2][0]+Math.cos(d)*.12-Math.sin(d)*.03,a[2][1]+Math.sin(d)*.12+Math.cos(d)*.03],[a[2][0]+Math.cos(d)*.13+Math.sin(d)*.03,a[2][1]+Math.sin(d)*.13-Math.cos(d)*.03],[a[2][0]+Math.sin(d)*.045,a[2][1]-Math.cos(d)*.045]],dark?COL.skinS:COL.skin,.8)}};
 armDraw(A[1],true,P.fist[1]);legDraw(L[1],true);
 // 2) торс: тёмная рубаха, плащ поверх
 capsule(x,hip,ch,.16,.17,COL.shirt,null);
 const cw=.2;const cp=[[ch[0]-cw*.9,ch[1]+.02],[ch[0]+cw*.55,ch[1]+.04],[hip[0]+cw*.85,hip[1]-.05],[coatF[2][0],coatF[2][1]],[coatB[2][0],coatB[2][1]],[hip[0]-cw*1.05,hip[1]-.02]];
 smoothPoly(x,cp,COL.coatS,1);smoothPoly(x,[[ch[0]-cw*.4,ch[1]],[ch[0]+cw*.55,ch[1]+.03],[hip[0]+cw*.8,hip[1]-.05],[coatF[2][0],coatF[2][1]],[hip[0],hip[1]]],COL.coat,0);
 x.beginPath();x.moveTo(ch[0]+.06,ch[1]-.02);x.quadraticCurveTo(hip[0]+.12,hip[1]+.1,coatF[2][0]-.02,coatF[2][1]);x.lineWidth=LW*.7;x.strokeStyle=COL.ink;x.stroke();   // борт плаща
 x.beginPath();x.moveTo(hip[0]-.15,hip[1]+.02);x.lineTo(hip[0]+.17,hip[1]+.04);x.lineWidth=LW*2.4;x.strokeStyle=COL.pantsS;x.stroke();                                   // пояс
 ribbon(x,coatF,.08,.11,COL.coat,COL.coatS,.04,11);
 legDraw(L[0],false);
 // 3) голова: лицо в три четверти, лохматые тёмные волосы прядями (пряди отстают от движения)
 const hx=hd[0],hy=hd[1];x.save();x.translate(hx,hy);x.rotate(-(P.lean+P.head)*.6);
 smoothPoly(x,[[-.09,.09],[.05,.12],[.11,.05],[.115,-.01],[.1,-.07],[.05,-.125],[-.01,-.13],[-.08,-.07],[-.11,.01]],COL.skin,1);
 poly(x,[[-.11,.0],[-.08,-.07],[-.01,-.13],[-.04,-.04]],COL.skinS,0);                                           // тень на щеке и шее
 x.beginPath();x.moveTo(.045,.0);x.quadraticCurveTo(.07,.018,.095,.006);x.lineTo(.09,-.006);x.quadraticCurveTo(.065,-.008,.045,.0);x.fillStyle=COL.ink;x.fill();   // глаз
 x.beginPath();x.moveTo(.04,.035);x.lineTo(.1,.03);x.lineWidth=LW*1.3;x.strokeStyle=COL.ink;x.stroke();          // бровь
 x.beginPath();x.moveTo(.115,-.02);x.lineTo(.122,-.04);x.lineTo(.11,-.045);x.lineWidth=LW*.7;x.stroke();         // нос
 x.beginPath();x.moveTo(.07,-.085);x.lineTo(.095,-.083);x.stroke();                                              // рот
 const sw=-(H.vx||0)*.004,fl=Math.sin(t*5.3+H.x*2)*.008;
 const cap=[[-.125,.0],[-.12,.08],[-.05,.15],[.04,.155],[.11,.1],[.125,.05],[.05,.07],[-.04,.06]];
 smoothPoly(x,cap,COL.hair,1);
 const clump=(b0,b1,tp,k)=>{const T=[tp[0]+sw*k+fl*k,tp[1]+Math.abs(sw)*k*.5];x.beginPath();x.moveTo(b0[0],b0[1]);x.quadraticCurveTo((b0[0]+T[0])/2+.02,(b0[1]+T[1])/2+.02,T[0],T[1]);x.quadraticCurveTo((b1[0]+T[0])/2,(b1[1]+T[1])/2,b1[0],b1[1]);x.closePath();x.fillStyle=COL.hair;x.fill();x.lineWidth=LW;x.strokeStyle=COL.ink;x.stroke()};
 clump([-.11,.08],[-.13,-.01],[-.2,-.06],1.4);clump([-.1,.12],[-.12,.05],[-.22,.06],1.6);clump([-.06,.15],[-.11,.1],[-.15,.2],1.2);      // затылок
 clump([-.02,.16],[.04,.155],[-.03,.23],.8);clump([.03,.16],[.09,.12],[.1,.2],.8);                                                          // макушка
 clump([.05,.13],[.11,.1],[.15,-.0],.6);clump([.08,.12],[.125,.06],[.16,.03],.5);clump([.0,.13],[.07,.1],[.07,-.01],.5);clump([-.04,.12],[.02,.1],[-.0,.0],.4); // чёлка на лоб
 x.beginPath();x.moveTo(-.07,.12);x.quadraticCurveTo(0,.17,.06,.135);x.lineWidth=LW*1.5;x.strokeStyle=COL.hairH;x.stroke();
 x.restore();
 // 4) шарф: толстая петля на шее и передний хвост
 smoothPoly(x,[[neck[0]-.13,neck[1]-.03],[neck[0]-.1,neck[1]+.06],[neck[0]+.02,neck[1]+.08],[neck[0]+.12,neck[1]+.05],[neck[0]+.13,neck[1]-.03],[neck[0]+.04,neck[1]-.08],[neck[0]-.08,neck[1]-.08]],COL.scarfS,1);
 smoothPoly(x,[[neck[0]-.08,neck[1]+.0],[neck[0]-.06,neck[1]+.06],[neck[0]+.05,neck[1]+.07],[neck[0]+.11,neck[1]+.03],[neck[0]+.02,neck[1]-.02]],COL.scarf,0);
 x.beginPath();x.moveTo(neck[0]-.1,neck[1]+.01);x.quadraticCurveTo(neck[0],neck[1]-.02,neck[0]+.12,neck[1]+.0);x.lineWidth=LW*.7;x.strokeStyle=COL.ink;x.stroke();
 ribbon(x,sc0,.055,.045,COL.scarf,COL.scarfS,.07,9);
 armDraw(A[0],false,P.fist[0]);
 H.hand=A[0][2]}
// ---------- СУЩЕСТВО: белый костяной панцирь, тёмные мышцы, тонкие длинные ноги, клинки-руки, щупальца ----------
function ik2(a,b,l1,l2,bend){const dx=b[0]-a[0],dy=b[1]-a[1];let d=Math.hypot(dx,dy);d=Math.min(d,l1+l2-1e-3);const c=cl((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1);const base=Math.atan2(dy,dx),ang=base+bend*Math.acos(c);return[a[0]+Math.cos(ang)*l1,a[1]+Math.sin(ang)*l1]}
function beastDraw(x,B,t){const f=B.face;const toL=p=>[(p[0]-B.x)*f,p[1]-B.y];const body=[0,B.h],tilt=B.tilt;
 const rot=(p,a)=>[p[0]*Math.cos(a)-p[1]*Math.sin(a),p[0]*Math.sin(a)+p[1]*Math.cos(a)];const bp=(p)=>{const r=rot(p,tilt);return[body[0]+r[0],body[1]+r[1]]};
 // щупальца сзади (дальний план)
 for(let i=B.tent.length-1;i>=0;i--){if(i%2)continue;const ch=B.tent[i].p.map(toL);ribbon(x,ch,.075,.012,COL.flesh,COL.fleshS,0);boneTips(x,ch)}
 // дальние ноги
 const legs=B.feet.map((ft,i)=>{const hipP=bp([i<2?.45:-.35,-.15]),fl=toL(ft.p);const knee=ik2(hipP,fl,1.15,1.25,i<2?1:-1);return[hipP,knee,fl]});
 const legDraw=(l,dark)=>{capsule(x,l[0],l[1],.07,.05,dark?COL.fleshS:COL.flesh,null);capsule(x,l[1],l[2],.05,.018,dark?COL.boneS:COL.bone,dark?null:COL.boneS);
  poly(x,[[l[1][0]-.05,l[1][1]+.03],[l[1][0]+.02,l[1][1]+.16],[l[1][0]+.06,l[1][1]]],dark?COL.boneS:COL.bone,.8)};
 legDraw(legs[1],true);legDraw(legs[3],true);
 // клинок-рука дальняя
 const arm=(i)=>{const s=bp([.55,.2]);const a=B.arm[i];const e=[s[0]+Math.cos(a[0])*.7,s[1]+Math.sin(a[0])*.7];const w=[e[0]+Math.cos(a[0]+a[1])*1.25,e[1]+Math.sin(a[0]+a[1])*1.25];return[s,e,w]};
 const bl=(A,dark)=>{capsule(x,A[0],A[1],.09,.07,dark?COL.fleshS:COL.flesh,null);const d=Math.atan2(A[2][1]-A[1][1],A[2][0]-A[1][0]),n=[-Math.sin(d),Math.cos(d)];
  poly(x,[[A[1][0]+n[0]*.09,A[1][1]+n[1]*.09],[mix(A[1][0],A[2][0],.5)+n[0]*.16,mix(A[1][1],A[2][1],.5)+n[1]*.16],A[2],[mix(A[1][0],A[2][0],.6)-n[0]*.03,mix(A[1][1],A[2][1],.6)-n[1]*.03],[A[1][0]-n[0]*.08,A[1][1]-n[1]*.08]],dark?COL.boneS:COL.bone);
  x.beginPath();x.moveTo(A[1][0]+n[0]*.04,A[1][1]+n[1]*.04);x.lineTo(mix(A[1][0],A[2][0],.85),mix(A[1][1],A[2][1],.85));x.lineWidth=LW*.6;x.strokeStyle=COL.ink;x.stroke();return A};
 B.blades=[bl(arm(1),true)];
 // тело: панцирь как у богомола-птицы, тёмное брюхо
 const shell=[[-.75,.05],[-.55,.32],[-.1,.48],[.4,.45],[.78,.28],[.86,.02],[.6,-.18],[.1,-.28],[-.45,-.22]].map(bp);
 const belly=[[-.5,-.05],[.0,-.32],[.55,-.22],[.7,.0],[.2,-.08]].map(bp);
 smoothPoly(x,belly,COL.flesh,1);smoothPoly(x,shell,COL.boneS,1);smoothPoly(x,[[-.6,.1],[-.4,.33],[-.05,.46],[.4,.42],[.72,.25],[.35,.15],[-.2,.12]].map(bp),COL.bone,0);
 // пластины и щели панциря
 x.lineWidth=LW*.8;x.strokeStyle=COL.ink;for(const s of[[-.3,.4,-.15,.05],[.05,.47,.15,.1],[.4,.43,.45,.08]]){const a=bp([s[0],s[1]]),b=bp([s[2],s[3]]);x.beginPath();x.moveTo(a[0],a[1]);x.quadraticCurveTo((a[0]+b[0])/2+.05,(a[1]+b[1])/2,b[0],b[1]);x.stroke()}
 // шея и голова: длинный гребень-клинок назад, узкий глаз
 const nk=bp([.8,.2]),hd=[nk[0]+Math.cos(B.headA)*.35,nk[1]+Math.sin(B.headA)*.35];capsule(x,nk,hd,.09,.08,COL.flesh,COL.fleshS);
 x.save();x.translate(hd[0],hd[1]);x.rotate(B.headA*.4);
 poly(x,[[-.12,.05],[.08,.14],[.32,.06],[.38,-.02],[.2,-.08],[-.05,-.1]],COL.bone);                               // морда
 poly(x,[[-.05,.08],[-.25,.3],[-.75,.42],[-.35,.2],[-.12,.0]],COL.boneS);poly(x,[[-.02,.1],[-.2,.26],[-.6,.38],[-.25,.18]],COL.bone,0);  // гребень назад
 poly(x,[[.12,.03],[.28,.01],[.14,-.005]],COL.flesh,.6);x.fillStyle='#d9a441';x.beginPath();x.arc(.2,.015,.012+(B.glare||0)*.01,0,TAU);x.fill();
 x.restore();
 // ближние ноги, щупальца, рука
 legDraw(legs[0],false);legDraw(legs[2],false);
 for(let i=0;i<B.tent.length;i++){if(!(i%2))continue;const ch=B.tent[i].p.map(toL);ribbon(x,ch,.085,.012,COL.flesh,COL.fleshS,0);boneTips(x,ch)}
 B.blades.push(bl(arm(0),false));B.headP=hd}
function boneTips(x,ch){const n=ch.length;for(let k=2;k<n-1;k+=3){const p=ch[k],q=ch[k+1];const d=Math.atan2(q[1]-p[1],q[0]-p[0]);const s=.05*(1-k/n)+.02;
 poly(x,[[p[0]-Math.sin(d)*s,p[1]+Math.cos(d)*s],[q[0]+Math.cos(d)*.04,q[1]+Math.sin(d)*.04],[p[0]+Math.sin(d)*s*.3,p[1]-Math.cos(d)*s*.3]],COL.bone,.6)}}
// ---------- глыба: плоские грани, трещины, у каждой своя форма ----------
function rockShape(seed,r){const n=7+Math.floor(hash(seed)*4),pts=[];for(let i=0;i<n;i++){const a=i/n*TAU+hash(seed,i)*.5;const rr=r*(.72+hash(seed+1,i)*.45);pts.push([Math.cos(a)*rr*1.35,Math.sin(a)*rr*.85])}return pts}
function rockDraw(x,pts,seed,shade=1){poly(x,pts,COL.rockS,1.1);
 const top=pts.filter(p=>p[1]>-.05).map(p=>[p[0]*.92,p[1]*.9+.04]);if(top.length>2)poly(x,top,COL.rock,0);
 const n=pts.length;x.lineWidth=LW*.7;x.strokeStyle=COL.ink;for(let k=0;k<3;k++){const a=pts[Math.floor(hash(seed,k+9)*n)],b=pts[Math.floor(hash(seed,k+19)*n)];x.beginPath();x.moveTo(a[0]*.85,a[1]*.85);x.lineTo(mix(a[0],b[0],.35)*.8+.03,mix(a[1],b[1],.35)*.8);x.lineTo(mix(a[0],b[0],.6)*.6,mix(a[1],b[1],.6)*.6);x.stroke()}
 x.beginPath();x.moveTo(pts[1][0]*.8,pts[1][1]*.8);x.lineTo(pts[2][0]*.6,pts[2][1]*.6);x.strokeStyle=COL.rockH;x.lineWidth=LW*1.3;x.stroke()}
// ---------- кольца компаса: три обода латуни вокруг центра, вращаются в 3D, свет в середине ----------
function ringsDraw(x,c,R,t,pow,front){x.save();x.translate(c[0],c[1]);const tilts=[[.3,t*1.7],[1.25,-t*1.2+.5],[.75,t*.9+2]];
 for(let r=0;r<3;r++){const[ax,ay]=tilts[r],rr=R*(1-r*.14);const pts=[];for(let i=0;i<=56;i++){const a=i/56*TAU;let p=[Math.cos(a)*rr,Math.sin(a)*rr,0];
   let y=p[1]*Math.cos(ax),z=p[1]*Math.sin(ax);p=[p[0],y,z];const X=p[0]*Math.cos(ay)+p[2]*Math.sin(ay),Z=-p[0]*Math.sin(ay)+p[2]*Math.cos(ay);pts.push([X,p[1],Z])}
  for(let i=0;i<56;i++){const p=pts[i],q=pts[i+1];if((p[2]>0)!==front)continue;x.beginPath();x.moveTo(p[0],p[1]);x.lineTo(q[0],q[1]);
   x.lineWidth=LW*3.4;x.strokeStyle=COL.ink;x.stroke();x.lineWidth=LW*2.2;x.strokeStyle=i%7===0?COL.goldH:(p[2]>0?COL.gold:COL.goldS);x.stroke()}}
 if(front){x.globalCompositeOperation='lighter';const g=x.createRadialGradient(0,0,0,0,0,R*.6);g.addColorStop(0,`rgba(255,226,160,${.85*pow})`);g.addColorStop(.35,`rgba(220,150,60,${.35*pow})`);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.beginPath();x.arc(0,0,R*.6,0,TAU);x.fill();x.globalCompositeOperation='source-over'}
 x.restore()}
// линии скорости и вспышка удара (кадр-аниме)
function speedLines(x,c,n,r0,r1,seed,w){x.lineWidth=w;x.strokeStyle=COL.ink;for(let i=0;i<n;i++){const a=hash(seed,i)*TAU,q=hash(seed+2,i);x.beginPath();x.moveTo(c[0]+Math.cos(a)*r0*(1+q),c[1]+Math.sin(a)*r0*(1+q));x.lineTo(c[0]+Math.cos(a)*r1*(1+q*.5),c[1]+Math.sin(a)*r1*(1+q*.5));x.stroke()}}
