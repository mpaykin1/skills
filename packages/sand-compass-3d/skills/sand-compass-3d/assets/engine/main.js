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
function camTick(dt){VIEW.asp=innerWidth/innerHeight;VIEW.fov=VIEW.asp<1?.95:.72;const c=G.camO||CAMS[G.stage]();const k=G.stage==='slide'?5:3;for(let i=0;i<3;i++){CAM.eye[i]=damp(CAM.eye[i],c.e[i],k,dt);CAM.tgt[i]=damp(CAM.tgt[i],c.t[i],k*1.3,dt)}CAM.roll=damp(CAM.roll,c.roll||0,2,dt);
 G.shake=Math.max(0,G.shake-dt*1.6);const s=G.shake*G.shake*.35,t=G.t;                       // тряска — гармоники, не случайные скачки
 const e=[CAM.eye[0]+Math.sin(t*37)*s+Math.sin(t*.31)*.12,CAM.eye[1]+Math.sin(t*41+1)*s+Math.sin(t*.23)*.08,CAM.eye[2]],tg=[CAM.tgt[0]+Math.sin(t*29)*s*.5,CAM.tgt[1]+Math.sin(t*33)*s*.5,CAM.tgt[2]];
 const asp=VIEW.asp,fov=VIEW.fov;
 const P=M4.persp(fov,asp,.1,700),V=M4.look(e,tg,[Math.sin(CAM.roll),Math.cos(CAM.roll),0]);CAM.vp=M4.mul(P,V);CAM.e=e;CAM.ivp=M4.inv(CAM.vp)}
const BLOB=new Float32Array(16);
function worldFrame(){const st=STG[G.stage];G.puffs.forEach((p,i)=>{PUFF[i*4]=p.x;PUFF[i*4+1]=p.y;PUFF[i*4+2]=p.age;PUFF[i*4+3]=p.s});for(let i=G.puffs.length;i<12;i++)PUFF[i*4+3]=0;
 // кости моделей этого кадра
 if(B)beastBones(B,G.t,G.frameDt||1/60);rockBones();chunkBones();
 const gy=G.stage==='end'?0:(H.gy>-50?H.gy:0);BLOB.fill(0);BLOB.set([H.x,0,.6,H.y-gy<3?.9*(1-(H.y-gy)/3):0],0);if(B&&B.x<90)BLOB.set([B.x,0,1.35,B.y<3?.8*(1-B.y/3):0],4);if(G.column)BLOB.set([G.column.x,G.column.z||0,1.6,.7],8);
 const fine=[];if(G.stage!=='map'){fine.push({k:'hero',out:1.5},{k:'scarf',out:1.2},{k:'compass',out:.9});if(B&&B.x<90&&G.stage!=='end')fine.push({k:'beast',out:1.6});if(G.rocks.length)fine.push({k:'rocks',out:1.4});if(G.column)fine.push({k:'column',out:1.6});if(G.stage==='sky'&&G.sphere&&B.st==='sphere')fine.push({k:'chunks',out:1.1})}
 const ink=G.stage==='end'?1:G.impact>0?1:0;
 const S={vp:CAM.vp,ivp:CAM.ivp,eye:CAM.e,light:[-.45,.8,.4],haze:st.haze,skyTop:st.sky,sun:st.sun,fog:st.fog,fogY:st.fogY,skyK:st.skyK||0,paper:st.paper,draw:G.stage==='end'?[]:[{g:'world',m:I4}],
  dust:Math.round(st.dust*(R.q>0?1:.4)),puff:PUFF,wind:st.wind,tgt:CAM.tgt,glitch:G.glitch,ca:.012+G.glitch*.02,flash:G.impact>0?.85:Math.max(0,G.flash),heroX:H.x,groundY:gy,blob:BLOB,fine,ink,inkC:[.17,.1,.09]};
 R.frame(S,G.t)}
// ---------- поверх: метки, орбиты компаса, свечение, линии скорости, занавес, значки ----------
function draw2d(){const x=FX.x;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,FX.w,FX.h);if(!CAM.vp)return;const st=G.stage,d=FX.dpr;
 if(st==='end'){endDraw(x);return}
 if(st==='map'){mapDraw(x);return}
 // тёмный круг на песке, куда ударит щупальце
 for(const m of G.marks){const k=cl(m.t/m.T,0,1),R0=1.1*(.4+.6*k);x.beginPath();for(let i=0;i<=32;i++){const a=i/32*TAU,p=proj([m.x+Math.cos(a)*R0,.02,Math.sin(a)*R0*.8]);i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])}x.fillStyle=`rgba(43,26,23,${.16+.3*k})`;x.fill();x.lineWidth=1.4*d;x.strokeStyle=COL.ink;x.stroke()}
 // компас: золотые орбиты вокруг героя, по ним бегут глыбы; свет сердцевины
 const o=CMP.open;if(o>.03&&H.joints){const c=[H.x,H.y+1.25,0];x.globalCompositeOperation='source-over';
  for(let i=0;i<4;i++)orbitDraw(x,c,1.7+i*.35,.5+i*.3+Math.sin(G.t*.3+i)*.1,0,.55*o*(i===3?1:.6),i===3?1.4:.9);
  x.globalCompositeOperation='lighter';glowAt(x,CMP.pos,.55+o*.5,.7*CMP.glow);glowAt(x,CMP.pos,1.6,.18*CMP.glow,'230,160,70');x.globalCompositeOperation='source-over'}
 if(G.column&&G.column.t<.8){x.globalCompositeOperation='lighter';glowAt(x,[G.column.x,.2,G.column.z],2.2,.35*(1-G.column.t/.8),'240,190,110');x.globalCompositeOperation='source-over'}
 if(B&&B.headP&&B.glare>0){x.globalCompositeOperation='lighter';glowAt(x,B.headP,.35,.6*B.glare,'255,200,90');x.globalCompositeOperation='source-over'}
 // кадр удара: линии скорости из точки контакта
 if(G.impact>0){const c=proj([(H.x+B.x)/2,1.3,0]);speedLines(x,c,46,60*d,Math.max(FX.w,FX.h),G.seed+Math.floor(G.t*30),1.6*d)}
 // занавес перехода: пыльная завеса цвета бумаги (не чёрная)
 if(G.trans||G.t<1.2){const k=G.trans?Math.sin(Math.min(1,G.trans.t/1.1)*Math.PI):1-ss(G.t/1.2);x.setTransform(1,0,0,1,0,0);x.fillStyle=`rgba(236,214,201,${k})`;x.fillRect(0,0,FX.w,FX.h)}
 hud(x)}
function hud(x){const d=FX.dpr;x.setTransform(d,0,0,d,0,0);if(hud.w!==innerWidth||hud.h!==innerHeight){hud.w=innerWidth;hud.h=innerHeight;hud.sat=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat'))||0}const top=12+hud.sat;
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
 x.beginPath();for(let k=0;k<=90;k++){const a=k/90*TAU;const p=proj([Math.cos(a)*15,Math.sin(a)*3+Math.cos(a)*2,Math.sin(a)*6-4]);k?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])}x.lineWidth=1.2*d;x.strokeStyle='rgba(235,225,205,.7)';x.stroke();
 const isle=i=>{const a=i/6*TAU,R=7+i*1.6;return proj([Math.cos(a)*R,.8,Math.sin(a)*R*.5-4])};
 const h=isle(0),g=isle(5);G.mapTgt=g;
 x.setLineDash([6*d,6*d]);x.beginPath();x.moveTo(h[0],h[1]);x.quadraticCurveTo((h[0]+g[0])/2,Math.min(h[1],g[1])-80*d,g[0],g[1]);x.strokeStyle='rgba(226,170,80,.8)';x.lineWidth=1.4*d;x.stroke();x.setLineDash([]);
 x.save();x.translate(h[0],h[1]-6*d);x.scale(d,d);x.fillStyle='#efe4d6';x.fillRect(-2,-14,4,10);x.beginPath();x.arc(0,-17,3,0,TAU);x.fill();x.fillStyle=COL.scarf;x.fillRect(-1,-13,9,2);x.restore();
 const pulse=.6+.4*Math.sin(t*3);x.globalCompositeOperation='lighter';const gr=x.createRadialGradient(g[0],g[1]-20*d,0,g[0],g[1]-20*d,60*d);gr.addColorStop(0,`rgba(255,200,120,${.5*pulse})`);gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(g[0]-60*d,g[1]-80*d,120*d,120*d);x.globalCompositeOperation='source-over';
 for(let i=0;i<22;i++){const a=hash(i,3)*TAU+t*(.5+hash(i)*.6),r=(10+hash(i,9)*8)*d;const cx=g[0]+Math.cos(a)*r,cy=g[1]-22*d+Math.sin(a)*r*.8;x.beginPath();const n=6+(i%3);for(let k=0;k<n;k++){const b=k/n*TAU+hash(i,k),rr=(2+hash(i+1,k)*1.6)*d;x.lineTo(cx+Math.cos(b)*rr*1.3,cy+Math.sin(b)*rr)}x.closePath();x.fillStyle=COL.rockS;x.fill();x.lineWidth=.8*d;x.strokeStyle=COL.ink;x.stroke()}
 if(G.trans||G.t<1.2){const k=G.trans?Math.sin(Math.min(1,G.trans.t/1.1)*Math.PI):1-ss(G.t/1.2);x.fillStyle=`rgba(236,214,201,${k})`;x.fillRect(0,0,FX.w,FX.h)}}
// ---------- финал: тушью силуэт героя (та же объёмная модель) в кругах на бумаге ----------
function endDraw(x){const t=G.t,d=FX.dpr;x.setTransform(1,0,0,1,0,0);const c=proj([0,0,0]);
 x.strokeStyle='rgba(43,26,23,.75)';for(let i=1;i<9;i++){x.beginPath();x.arc(c[0],c[1],i*i*7*d+Math.sin(t*.8+i)*2*d,0,TAU);x.lineWidth=(i%3?1:1.8)*d;x.stroke()}
 x.beginPath();x.moveTo(0,c[1]);x.lineTo(FX.w,c[1]);x.moveTo(c[0],0);x.lineTo(c[0],FX.h);x.lineWidth=d;x.stroke();
 for(let i=0;i<160;i++){const a=hash(i,1)*TAU,r=hash(i,2)*Math.max(FX.w,FX.h)*.6;x.fillStyle='rgba(43,26,23,.55)';x.fillRect(c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r*.7,(1+hash(i,4)*3)*d,(1+hash(i,5)*2)*d)}
 if(G.t>1.4)$('again').classList.add('on')}
// ---------- главный цикл ----------
let last=performance.now(),hidden=false;
document.addEventListener('visibilitychange',()=>{hidden=document.hidden;last=performance.now();const c=AUD.ctx;if(c){try{hidden?c.suspend():AUD.on&&c.resume()}catch(e){}}});   // свёрнутая вкладка — тишина
function tick(now){requestAnimationFrame(tick);if(hidden)return;let raw=Math.min(.05,(now-last)/1000);last=now;R.tune(raw);
 try{
 G.rt+=raw;if(G.hitstop>0){G.hitstop-=raw;raw*=.08}
 G.ringT=Math.max(0,G.ringT-raw);const slow=G.ringT>0?.45:1;const dt=raw*slow;G.t+=raw;G.frameDt=dt;
 G.impact=Math.max(0,G.impact-raw);G.glitch=Math.max(0,G.glitch-raw*1.4);G.flash=Math.max(0,G.flash-raw*3);
 if(G.msgT>0){G.msgT-=raw;if(G.msgT<=0){$('msg').classList.remove('on');const q=G.msgQ&&G.msgQ.shift();if(q)setTimeout(()=>say(q[0],q[1]),350)}}
 for(const p of G.puffs)p.age+=raw;G.puffs=G.puffs.filter(p=>p.age<1.6);
 if(G.stage!=='end'&&G.stage!=='map'&&!G.over){const sub=raw>1/45?2:1;for(let i=0;i<sub;i++){heroTick(raw/sub);beastTick(dt/sub);rocksTick(dt/sub)}}
 else if(G.over&&G.stage!=='end')heroTick(raw);
 else{H.x=0;H.y=0;H.vx=0;H.ground=true;H.gy=0;H.face=1;if(G.stage==='end')H.st=G.win?'win':'down';heroAnim(H,raw,G.t);scarfTick(H,raw,G.t);compassBones(H,G.t,raw,G.win?.6:0,0)}
 stageTick(raw);
 AUD.musicTick(G.stage==='arena'?(B.phase||1)-1:G.stage==='sky'?2:G.stage==='slide'?1.2:.4);
 IN.hit=IN.jump=IN.dash=IN.ring=0;IN.tapX=IN.tapY=-1;
 camTick(raw);fxResize();worldFrame();draw2d();
 }catch(e){if(QA)console.error(e);window.__err=(window.__err||0)+1}                  // одна ошибка не замораживает игру
}
// ---------- меню и запуск ----------
const UNL0=()=>({dash:false,ring:false,col:false});
$('menuB').addEventListener('click',()=>$('menu').classList.toggle('on'));
$('mSound').addEventListener('click',()=>{AUD.unlock();AUD.toggle()});
$('mRestart').addEventListener('click',()=>{$('menu').classList.remove('on');G.seed=(G.seed*16807+11)%2147483647;G.open=new Set([0]);G.unl=UNL0();$('bDash').classList.add('off');$('bRing').classList.add('off');reset('arena');G.t=0});
$('again').addEventListener('click',()=>{G.seed=(G.seed*16807+11)%2147483647;const s=G.win?'arena':G.lastCheck||'arena';if(s==='arena'){G.unl=UNL0();$('bDash').classList.add('off');$('bRing').classList.add('off')}reset(s);G.t=0});
addEventListener('resize',()=>{if(R.ok)R.resize(false)});
R.baseCell=matchMedia('(pointer:coarse)').matches?3.6:3.0;R.cellW=R.baseCell;{const m=location.search.match(/cell=([\d.]+)/);if(m){R.baseCell=R.cellW=+m[1];R.lockCell=1}const q=location.search.match(/[?&]q=(\d)/);if(q)R.qLock=+q[1]}
// сетки моделей: один раз (после потери видеокарты — из копий на процессоре)
FINE.set('hero',heroMesh());FINE.set('beast',beastMesh());FINE.set('compass',compassMesh());FINE.set('rocks',rocksMesh(G.seed));FINE.set('chunks',chunksMesh(G.seed));FINE.set('column',columnMesh(G.seed));FINE.set('scarf',new Float32Array(18*3),true);
if(!R.init()){document.body.style.background='#e8cdbf'}
reset('arena');menuFill();
const _reset=reset;reset=function(s){if(s!=='end')G.lastCheck=s;if(s==='arena'||s==='sky')FINE.set('rocks',rocksMesh(G.seed+s.length));_reset(s)};
if(QA){window.QA={bench(n=120){const t0=performance.now();for(let i=0;i<n;i++){heroAnim(H,1/60,G.t+i/60);scarfTick(H,1/60,G.t);beastBones(B,G.t,1/60);rockBones()}return (performance.now()-t0)/n},G,get H(){return H},get B(){return B},R,FINE,HP,BP,BM,HPP:()=>HP.pOut,go:s=>{if(s!=='arena'){G.unl.dash=true;G.unl.ring=true;G.unl.col=true;H&&(H.energy=100)}reset(s)},lose(){const e=R.gl.getExtension('WEBGL_lose_context');e&&e.loseContext()},
 press:k=>press(k),hold:(k,v)=>{IN.held[k]=v;if(v)press(k)},setX:v=>{IN.x=v}}}
requestAnimationFrame(tick);
