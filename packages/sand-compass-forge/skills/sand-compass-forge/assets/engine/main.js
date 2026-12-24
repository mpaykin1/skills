// ===== Кадр: мир ASCII + полное разрешение поверх. Камера тяжёлая, всё течёт =====
const STG={
 arena:{haze:[.91,.80,.74],sky:[.85,.71,.65],sun:[1.02,.95,.9],fog:.007,fogY:1.2,paper:[.95,.87,.81],dust:520,wind:1.6},
 slide:{haze:[.9,.79,.73],sky:[.84,.7,.64],sun:[1.05,.96,.9],fog:.016,fogY:.6,paper:[.94,.86,.8],dust:600,wind:-6},
 bridge:{haze:[.92,.83,.78],sky:[.86,.74,.69],sun:[1.03,.97,.92],fog:.01,fogY:-20,paper:[.95,.89,.85],dust:380,wind:2.5},
 map:{haze:[.13,.1,.1],sky:[.1,.08,.08],sun:[.62,.5,.42],fog:.004,fogY:-99,paper:[.12,.09,.09],dust:0,wind:0,skyK:1},
 sky:{haze:[.92,.83,.78],sky:[.84,.72,.68],sun:[1.03,.97,.92],fog:.009,fogY:-30,paper:[.95,.89,.85],dust:300,wind:1.2},
 end:{haze:[.95,.92,.87],sky:[.95,.92,.87],sun:[1,1,1],fog:.02,fogY:-99,paper:[.97,.94,.9],dust:0,wind:0,skyK:2}};
const I4=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
const PUFF=new Float32Array(48);
function camTick(dt){VIEW.asp=innerWidth/innerHeight;VIEW.fov=VIEW.asp<1?.95:.72;const c=CAMS[G.stage]();const k=G.stage==='slide'?5:3;for(let i=0;i<3;i++){CAM.eye[i]=damp(CAM.eye[i],c.e[i],k,dt);CAM.tgt[i]=damp(CAM.tgt[i],c.t[i],k*1.3,dt)}CAM.roll=damp(CAM.roll,c.roll||0,2,dt);
 G.shake=Math.max(0,G.shake-dt*1.6);const s=G.shake*G.shake*.35,t=G.t;                       // тряска — гармоники, не случайные скачки
 const e=[CAM.eye[0]+Math.sin(t*37)*s+Math.sin(t*.31)*.12,CAM.eye[1]+Math.sin(t*41+1)*s+Math.sin(t*.23)*.08,CAM.eye[2]],tg=[CAM.tgt[0]+Math.sin(t*29)*s*.5,CAM.tgt[1]+Math.sin(t*33)*s*.5,CAM.tgt[2]];
 const asp=VIEW.asp,fov=VIEW.fov;
 const P=M4.persp(fov,asp,.1,700),V=M4.look(e,tg,[Math.sin(CAM.roll),Math.cos(CAM.roll),0]);CAM.vp=M4.mul(P,V);CAM.e=e;CAM.ivp=M4.inv(CAM.vp)}
function worldFrame(){const st=STG[G.stage];G.puffs.forEach((p,i)=>{PUFF[i*4]=p.x;PUFF[i*4+1]=p.y;PUFF[i*4+2]=p.age;PUFF[i*4+3]=p.s});for(let i=G.puffs.length;i<12;i++)PUFF[i*4+3]=0;
 const S={vp:CAM.vp,ivp:CAM.ivp,eye:CAM.e,light:[-.45,.8,.4],haze:st.haze,skyTop:st.sky,sun:st.sun,fog:st.fog,fogY:st.fogY,skyK:st.skyK||0,paper:st.paper,draw:G.stage==='end'?[]:[{g:'world',m:I4}],
  dust:Math.round(st.dust*(R.q>0?1:.4)),puff:PUFF,wind:st.wind,tgt:CAM.tgt,glitch:G.glitch,ca:.012+G.glitch*.02,flash:G.impact>0?.85:Math.max(0,G.flash),heroX:H.x};
 R.frame(S,G.t)}
// ---------- полное разрешение ----------
function placeChar(x,p,face){const a=proj([p[0],p[1],0]),b=proj([p[0]+1,p[1],0]);const s=Math.hypot(b[0]-a[0],b[1]-a[1]);const ang=Math.atan2(b[1]-a[1],b[0]-a[0]);
 x.setTransform(1,0,0,1,0,0);x.translate(a[0],a[1]);x.rotate(ang);x.scale(s*face,-s);LW=2.1*FX.dpr/s;return s}
let SAVE=null;function inkMode(on){if(on&&!SAVE){SAVE={...COL};for(const k in COL)if(k!=='ink')COL[k]=COL.ink}else if(!on&&SAVE){Object.assign(COL,SAVE);SAVE=null}}
function draw2d(){const x=FX.x;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,FX.w,FX.h);if(!CAM.vp)return;const st=G.stage;
 if(st==='end'){endDraw(x);return}
 if(st==='map'){mapDraw(x);return}
 inkMode(G.impact>0);
 // метки удара щупальцем: тёмный круг на песке
 for(const m of G.marks){placeChar(x,[m.x,0],1);const k=cl(m.t/m.T,0,1);x.save();x.scale(1,.28);x.beginPath();x.arc(0,0,1.1*(.4+.6*k),0,TAU);x.fillStyle=`rgba(43,26,23,${.18+.3*k})`;x.fill();x.lineWidth=LW;x.strokeStyle=COL.ink;x.stroke();x.restore()}
 // компас на земле
 if(G.compass){placeChar(x,[G.compass.x,G.compass.y],1);ringsDraw(x,[0,0],.28,G.t*2,.8,false);ringsDraw(x,[0,0],.28,G.t*2,.8,true)}
 const rocksAt=(front)=>{for(const r of G.rocks){if(!!r.front!==front)continue;placeChar(x,[r.x,r.y],1);x.rotate(r.a);const shp=r.shape||(r.shape=rockShape(r.seed,r.r));rockDraw(x,shp,r.seed)}};
 // шар из обломков: дальняя половина за существом
 const sph=st==='sky'&&G.sphere&&B.st==='sphere';const sp=[];if(sph)for(const p of G.sphere.parts)if(p.alive){const c=spherePos(p);sp.push([c,p])}
 const drawSph=(back)=>{for(const[c,p]of sp){if((c[2]<0)!==back)continue;const a=proj(c);const s=pxPerM(c);x.setTransform(1,0,0,1,0,0);x.translate(a[0],a[1]);x.rotate(G.t*p.w+p.seed);x.scale(s,-s);LW=1.8*FX.dpr/s;const shp=p.shape||(p.shape=rockShape(p.seed,p.r));rockDraw(x,shp,p.seed)}};
 if(sph)drawSph(true);
 rocksAt(false);
 if(st!=='slide'||true){if(B&&B.x<90){placeChar(x,[B.x,B.y],B.face);if(B.hitT>0){x.translate((Math.random()-.5)*.06,0)}beastDraw(x,B,G.t)}}
 if(sph)drawSph(false);
 // кольца позади героя, герой, кольца спереди
 const ring=G.ringT>0;const hc=H.joints?jointW(H,'ch'):[H.x,H.y+1.2];
 if(ring){placeChar(x,hc,1);ringsDraw(x,[0,0],1.25,G.t*1.3,cl(G.ringT,0,1),false)}
 placeChar(x,[H.x,H.y],H.face);if(H.inv>0&&H.st!=='dash'&&Math.sin(G.t*40)>.3)x.globalAlpha=.55;
 if(H.st==='dash'){x.globalAlpha=.35;x.translate(-.5,0);heroDraw(x,H,G.t);x.translate(.25,0);x.globalAlpha=.6;heroDraw(x,H,G.t);x.translate(.25,0);x.globalAlpha=1}   // шлейф рывка
 heroDraw(x,H,G.t);x.globalAlpha=1;
 if(ring){placeChar(x,hc,1);ringsDraw(x,[0,0],1.25,G.t*1.3,cl(G.ringT,0,1),true)}
 if(H.st==='cast'&&H.hand){placeChar(x,[H.x,H.y],H.face);ringsDraw(x,H.hand,.32,G.t*4,1,false);ringsDraw(x,H.hand,.32,G.t*4,1,true)}
 rocksAt(true);
 // кадр удара: линии скорости из точки контакта
 if(G.impact>0){const c=proj([(H.x+B.x)/2,1.3,0]);x.setTransform(1,0,0,1,0,0);speedLines(x,c,46,60*FX.dpr,Math.max(FX.w,FX.h),G.seed+Math.floor(G.t*30),1.6*FX.dpr)}
 inkMode(false);
 // занавес перехода: пыльная завеса цвета бумаги (не чёрная)
 if(G.trans||G.t<1.2){const k=G.trans?Math.sin(Math.min(1,G.trans.t/1.1)*Math.PI):1-ss(G.t/1.2);x.setTransform(1,0,0,1,0,0);x.fillStyle=`rgba(236,214,201,${k})`;x.fillRect(0,0,FX.w,FX.h)}
 hud(x)}
// ---------- интерфейс без текста: шарф — жизнь героя, кость — жизнь существа, компас — заряд колец ----------
function hud(x){const d=FX.dpr;x.setTransform(d,0,0,d,0,0);const top=12+(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat'))||0);
 const rib=(x0,y0,len,col,col2,wave)=>{x.beginPath();const n=24;for(let i=0;i<=n;i++){const t=i/n;x.lineTo(x0+t*len,y0+Math.sin(t*9+G.t*3*wave)*2.5*t)}for(let i=n;i>=0;i--){const t=i/n;x.lineTo(x0+t*len,y0+9-t*2+Math.sin(t*9+G.t*3*wave+.6)*2.5*t)}x.closePath();x.fillStyle=col;x.fill();x.lineWidth=1.6;x.strokeStyle=COL.ink;x.stroke();
  if(col2){x.beginPath();x.moveTo(x0+3,y0+6);x.lineTo(x0+len-2,y0+5);x.strokeStyle=col2;x.lineWidth=2;x.stroke()}};
 const RW=Math.min(150,(innerWidth-170)/2);if(G.stage!=='map'){rib(62,top+8,Math.max(2,H.hp/100*RW),COL.scarf,COL.scarfS,1);
  // лицо-значок героя
  x.save();x.translate(36,top+16);x.beginPath();x.arc(0,0,15,0,TAU);x.fillStyle='#ecdccf';x.fill();x.lineWidth=1.6;x.strokeStyle=COL.ink;x.stroke();x.beginPath();x.arc(0,-3,9,Math.PI*.95,Math.PI*2.05);x.lineTo(9,4);x.lineTo(4,-1);x.lineTo(-2,3);x.lineTo(-9,1);x.closePath();x.fillStyle=COL.hair;x.fill();x.restore();
  if(B&&B.x<90&&G.stage!=='bridge'){const w=Math.max(2,B.hp/100*RW),x0=innerWidth-70-RW;rib(x0+RW-w,top+8,w,COL.bone,COL.flesh,-1);
   x.save();x.translate(innerWidth-70+16,top+16);x.beginPath();x.moveTo(-12,4);x.lineTo(10,-6);x.lineTo(14,2);x.lineTo(0,8);x.closePath();x.fillStyle=COL.bone;x.fill();x.lineWidth=1.6;x.strokeStyle=COL.ink;x.stroke();x.beginPath();x.arc(6,0,2,0,TAU);x.fillStyle='#d9a441';x.fill();x.restore()}
  if(G.unl.ring){const e=H.energy/100;x.save();x.translate(36,top+50);x.beginPath();x.arc(0,0,12,-Math.PI/2,-Math.PI/2+TAU*e);x.lineWidth=4;x.strokeStyle=e>=1?COL.goldH:COL.gold;x.stroke();x.beginPath();x.arc(0,0,7,0,TAU);x.lineWidth=1.4;x.strokeStyle=COL.goldS;x.stroke();x.beginPath();x.ellipse(0,0,7,2.6,G.t,0,TAU);x.stroke();x.restore();
   $('bRing').classList.toggle('hint',e>=1&&G.ringT<=0)}}}
// ---------- карта: тонкие орбиты на тёмном, острова ASCII, путь героя ----------
function mapDraw(x){const t=G.t;x.setTransform(1,0,0,1,0,0);const d=FX.dpr;
 for(let i=0;i<6;i++){const R=7+i*1.6;x.beginPath();for(let k=0;k<=72;k++){const a=k/72*TAU;const p=proj([Math.cos(a)*R,0,Math.sin(a)*R*.5-4]);k?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])}x.lineWidth=(i===5?1.6:1)*d;x.strokeStyle=i===5?'rgba(226,170,80,.9)':'rgba(200,150,90,.45)';x.stroke()}
 // наклонная большая орбита-эллипс (как в эталоне)
 x.beginPath();for(let k=0;k<=90;k++){const a=k/90*TAU;const p=proj([Math.cos(a)*15,Math.sin(a)*3+Math.cos(a)*2,Math.sin(a)*6-4]);k?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])}x.lineWidth=1.2*d;x.strokeStyle='rgba(235,225,205,.7)';x.stroke();
 const isle=i=>{const a=i/6*TAU,R=7+i*1.6;return proj([Math.cos(a)*R,.8,Math.sin(a)*R*.5-4])};
 const h=isle(0),g=isle(5);G.mapTgt=g;
 // путь: пунктир от героя к цели
 x.setLineDash([6*d,6*d]);x.beginPath();x.moveTo(h[0],h[1]);x.quadraticCurveTo((h[0]+g[0])/2,Math.min(h[1],g[1])-80*d,g[0],g[1]);x.strokeStyle='rgba(226,170,80,.8)';x.lineWidth=1.4*d;x.stroke();x.setLineDash([]);
 // маленький герой (белый силуэт со шарфом) и светящийся остров-цель с шаром из обломков
 x.save();x.translate(h[0],h[1]-6*d);x.scale(d,d);x.fillStyle='#efe4d6';x.fillRect(-2,-14,4,10);x.beginPath();x.arc(0,-17,3,0,TAU);x.fill();x.fillStyle=COL.scarf;x.fillRect(-1,-13,9,2);x.restore();
 const pulse=.6+.4*Math.sin(t*3);x.globalCompositeOperation='lighter';const gr=x.createRadialGradient(g[0],g[1]-20*d,0,g[0],g[1]-20*d,60*d);gr.addColorStop(0,`rgba(255,200,120,${.5*pulse})`);gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(g[0]-60*d,g[1]-80*d,120*d,120*d);x.globalCompositeOperation='source-over';
 for(let i=0;i<22;i++){const a=hash(i,3)*TAU+t*(.5+hash(i)*.6),r=(10+hash(i,9)*8)*d;x.save();x.translate(g[0]+Math.cos(a)*r,g[1]-22*d+Math.sin(a)*r*.8);x.scale(d*3.2,-d*3.2);LW=.4;rockDraw(x,rockShape(i,.9),i);x.restore()}
 if(G.trans||G.t<1.2){const k=G.trans?Math.sin(Math.min(1,G.trans.t/1.1)*Math.PI):1-ss(G.t/1.2);x.fillStyle=`rgba(236,214,201,${k})`;x.fillRect(0,0,FX.w,FX.h)}}
// ---------- финал: чёрный силуэт в кругах на бумаге ----------
function endDraw(x){const t=G.t,d=FX.dpr;x.setTransform(1,0,0,1,0,0);const c=[FX.w/2,FX.h*.55];
 x.strokeStyle='rgba(43,26,23,.75)';for(let i=1;i<9;i++){x.beginPath();x.arc(c[0],c[1],i*i*7*d+Math.sin(t*.8+i)*2*d,0,TAU);x.lineWidth=(i%3?1:1.8)*d;x.stroke()}
 x.beginPath();x.moveTo(0,c[1]);x.lineTo(FX.w,c[1]);x.moveTo(c[0],0);x.lineTo(c[0],FX.h);x.lineWidth=d;x.stroke();
 for(let i=0;i<160;i++){const a=hash(i,1)*TAU,r=hash(i,2)*Math.max(FX.w,FX.h)*.6;x.fillStyle='rgba(43,26,23,.55)';x.fillRect(c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r*.7,(1+hash(i,4)*3)*d,(1+hash(i,5)*2)*d)}
 // силуэт героя: та же модель, все цвета — тушь
 H.x=0;H.y=0;H.face=1;H.ground=true;H.st=G.win?'win':'down';H.pose=lerpPose(H.pose,heroPose(H,t),.08);
 const wind=[-16+Math.sin(t*1.7)*8,Math.sin(t*2.3)*3],nk=jointW(H,'neck'),wl=jointW(H,'hip');H.scarf[0].step(nk,1/60,9,wind);H.scarf[1].step(nk,1/60,9,[wind[0]*1.1,2]);H.coat[0].step([wl[0]-.18,wl[1]],1/60,14,[wind[0]*.6,0],.12,-.25,-1);H.coat[1].step([wl[0]+.14,wl[1]],1/60,14,[wind[0]*.5,0],.15,.15,-1);
 const s=Math.min(FX.w,FX.h)*.3;x.translate(c[0],c[1]+s*.35);x.scale(s,-s);LW=1.5*d/s;inkMode(true);heroDraw(x,H,t);inkMode(false);
 if(G.t>1.4)$('again').classList.add('on')}
// ---------- главный цикл ----------
let last=performance.now(),hidden=false;
document.addEventListener('visibilitychange',()=>{hidden=document.hidden;last=performance.now()});
function tick(now){requestAnimationFrame(tick);if(hidden)return;let raw=Math.min(.05,(now-last)/1000);last=now;R.tune(raw);
 try{
 G.rt+=raw;if(G.hitstop>0){G.hitstop-=raw;raw*=.08}
 G.ringT=Math.max(0,G.ringT-raw);const slow=G.ringT>0?.45:1;const dt=raw*slow;G.t+=raw;
 G.impact=Math.max(0,G.impact-raw);G.glitch=Math.max(0,G.glitch-raw*1.4);G.flash=Math.max(0,G.flash-raw*3);
 if(G.msgT>0){G.msgT-=raw;if(G.msgT<=0)$('msg').classList.remove('on')}
 for(const p of G.puffs)p.age+=raw;G.puffs=G.puffs.filter(p=>p.age<1.6);
 if(G.stage!=='end'&&G.stage!=='map'&&!G.over){const sub=raw>1/45?2:1;for(let i=0;i<sub;i++){heroTick(raw/sub);beastTick(dt/sub);rocksTick(dt/sub)}}
 if(G.over&&G.stage!=='end'){heroTick(raw)}
 stageTick(raw);
 AUD.musicTick(G.stage==='arena'?(B.phase||1)-1:G.stage==='sky'?2:G.stage==='slide'?1.2:.4);
 IN.hit=IN.jump=IN.dash=IN.ring=0;IN.tapX=IN.tapY=-1;
 camTick(raw);fxResize();worldFrame();draw2d();
 }catch(e){if(QA)console.error(e);window.__err=(window.__err||0)+1}                  // одна ошибка не замораживает игру
}
// ---------- меню и запуск ----------
$('menuB').addEventListener('click',()=>$('menu').classList.toggle('on'));
$('mSound').addEventListener('click',()=>{AUD.unlock();AUD.toggle()});
$('mRestart').addEventListener('click',()=>{$('menu').classList.remove('on');G.seed=(G.seed*16807+11)%2147483647;G.open=new Set([0]);G.unl={dash:false,ring:false};$('bDash').classList.add('off');$('bRing').classList.add('off');reset('arena');G.t=0});
$('again').addEventListener('click',()=>{G.seed=(G.seed*16807+11)%2147483647;const s=G.win?'arena':G.lastCheck||'arena';if(s==='arena'){G.unl={dash:false,ring:false};$('bDash').classList.add('off');$('bRing').classList.add('off')}reset(s);G.t=0});
addEventListener('resize',()=>{if(R.ok)R.resize(false)});
R.baseCell=matchMedia('(pointer:coarse)').matches?3.6:3.0;R.cellW=R.baseCell;{const m=location.search.match(/cell=([\d.]+)/);if(m){R.baseCell=R.cellW=+m[1];R.lockCell=1}const q=location.search.match(/[?&]q=(\d)/);if(q)R.qLock=+q[1]}
if(!R.init()){document.body.style.background='#e8cdbf'}
reset('arena');menuFill();
const _reset=reset;reset=function(s){if(s!=='end')G.lastCheck=s;_reset(s)};
if(QA){window.QA={G,get H(){return H},get B(){return B},R,go:s=>{if(s!=='arena'){G.unl.dash=true;G.unl.ring=true;H&&(H.energy=100)}reset(s)},lose(){const e=R.gl.getExtension('WEBGL_lose_context');e&&e.loseContext()},
 press:k=>press(k),setX:v=>{IN.x=v}}}
requestAnimationFrame(tick);
