// ===== Игра: 9 сцен, бой, переходы. Мир живёт слоями: пыль, свет, щупальца, шарф догоняют движение =====
const SCENES=['Арена среди руин','Компас ожил: глыбы из песка','Колонна','Щупальца-крылья','Площадь наклонилась','Мосты над воронкой','Карта орбит','Шар из обломков','Круги на бумаге'];
const G={stage:'arena',t:0,rt:0,slow:1,hitstop:0,impact:0,flash:0,shake:0,glitch:0,msgT:0,open:new Set([0]),unl:{dash:false,ring:false,col:false},column:null,holdT:0,rocks:[],chunks:[],marks:[],puffs:[],sc:0,seed:SEED,over:0,check:'arena',dist:0,win:false,ringT:0};
const BASE={arena:buildArena,slope:buildSlope,bridges:buildBridges,map:buildMapIsles,sky:buildSky};
let H,B;
function say(s,dur=3.2){if(G.msgT>.8&&G.msgQ){G.msgQ.push([s,dur]);return}const m=$('msg');m.textContent=s;m.classList.add('on');G.msgT=dur}           // короткая подсказка — сама исчезает; вторая ждёт очереди           // короткая подсказка — сама исчезает
function unlockScene(i){if(G.open.has(i))return;G.open.add(i);menuFill()}
function menuFill(){$('mScenes').innerHTML=SCENES.map((s,i)=>`<p>${G.open.has(i)?'●':'○'} ${i+1}. ${G.open.has(i)?s:'закрыто'}</p>`).join('');
 const o=['Кулак: серия из трёх ударов и удар ногой.','Прыжок.'];if(G.unl.dash)o.push('Рывок: проскочить сквозь удар или глыбу.');if(G.unl.ring)o.push('Компас: держи кнопку — время замедляется, глыбы встают из песка и кружат вокруг тебя. Отпусти — они летят в существо. Летящие в тебя глыбы кольца ловят. Заряд — от твоих ударов.');if(G.unl.col)o.push('Колонна: при полном заряде коротко нажми компас — из песка встаёт колонна и падает на существо.');$('mOpen').innerHTML=o.map(s=>`<p>${s}</p>`).join('')}
function newHero(x){return{x,y:0,vx:0,vy:0,face:1,ground:true,st:'idle',ut:0,atk:0,combo:0,comboT:0,hp:100,dashCd:0,inv:0,ph:0,energy:0,coyote:0,gy:0}}
function newBeast(x){const b={x,y:0,h:1.75,face:-1,hp:100,st:'idle',ut:0,vx:0,tilt:0,headA:.25,arm:[[-.5,-1.2],[-.6,-1.1]],glare:0,cool:1.5,nextT:0,fan:0,atkK:0,hitT:0,
  feet:[0,1,2,3].map(i=>({p:[x+(i<2?.9:-.7)+(i%2?.3:-.2),0],home:i<2?.9+(i%2?.3:-.2):-.7+(i%2?.3:-.2),lift:0,from:[0,0],to:[0,0]})),tent:[]};
 for(let i=0;i<8;i++)b.tent.push(new Chain(12,.2,[x,2]));return b}
function reset(stage){G.stage=stage;G.msgQ=[];G.msgT=0;G.rocks=[];G.column=null;G.holdT=0;G.chunks=[];G.marks=[];G.ringT=0;G.slow=1;G.over=0;G.win=false;$('again').classList.remove('on');G.sc=0;G.dist=0;G.check=stage;
 if(stage==='bridge')G.gaps=bridgeGaps();
 const geo=BASE[{arena:'arena',slide:'slope',bridge:'bridges',map:'map',sky:'sky',end:'arena'}[stage]](G.seed,G.gaps);R.setGeo('world',geo);
 H=newHero(stage==='slide'?2:stage==='end'?0:-3);B=newBeast(stage==='arena'?4.5:stage==='slide'?10:4);
 if(stage==='arena'){B.y=14;B.st='drop';say('Победи существо. Бей кулаком.')}
 if(stage==='slide'){H.st='slide';H.vx=10;B.st='tumble';B.hp=100;unlockScene(4);say('Компас наклонил площадь. Существо скользит вниз. Догони и бей, камни перепрыгивай.')}
 if(stage==='bridge'){B.st='fly';B.y=4;unlockScene(5);say('Беги по мосту. Дыры перепрыгивай.')}
 if(stage==='map'){unlockScene(6);say('Нажми на светящийся остров.')}
 if(stage==='sky'){H.x=-6;B.x=1;B.y=3.6;B.st='sphere';B.hp=100;unlockScene(7);G.sphere=sphereMake();say('Шар из обломков. Держи компас — куски шара полетят к тебе. Отпусти — в существо.')}
 if(stage==='end'){unlockScene(8);G.msgQ=[];$('msg').classList.remove('on');G.msgT=0}
 const cam=CAMS[stage](0);CAM.eye=cam.e.slice();CAM.tgt=cam.t.slice();CAM.roll=cam.roll||0;menuFill()}
// ---------- камеры: тяжёлые, с запаздыванием ----------
const VIEW={asp:1.7,fov:.72};const fit=(w,base)=>Math.max(base,w/(2*Math.tan(VIEW.fov/2)*VIEW.asp));   // расстояние, чтобы ширина w влезла
const CAMS={
 arena(){const d=Math.min(14,Math.abs(H.x-B.x)),port=VIEW.asp<1;const mid=port?mix(H.x,B.x,.42):(H.x+B.x)/2;const z=fit(d+(port?3.4:3.4),4.6+d*.4);return{e:[mid,1.35+z*.05,z],t:[mid,1.45+Math.max(0,B.y)*.2+(port?.6:0),0]}},
 slide(){const z=fit(9,9.2),o=VIEW.asp<1?2:3.6;return{e:[H.x+o,2.3,z],t:[H.x+o,1.2,0],roll:-.38}},
 bridge(){const z=fit(10,9.5),o=VIEW.asp<1?2.2:3;return{e:[H.x+o,5.6,z],t:[H.x+o,-1.2,-3]}},
 map(){return{e:[0,10,fit(30,17)],t:[0,0,-4]}},
 sky(){const z=fit(15.5,13.5);return{e:[0,3.4+(VIEW.asp<1?2:0),z],t:[0,3.3+(VIEW.asp<1?1.5:0),0]}},
 end(){return{e:[0,1.6,9],t:[0,1.1,0]}}};
// ---------- герой ----------
function groundAt(x){if(G.stage==='bridge'){for(const g of G.gaps)if(x>g[0]&&x<g[1])return -99;return 0}if(G.stage==='sky')return Math.abs(x)<10.8?0:-99;return 0}
function heroTick(dt){const h=H;h.ut+=dt;h.comboT-=dt;h.dashCd-=dt;h.inv-=dt;if(h.comboT<0)h.combo=0;
 const ix=G.stage==='slide'?0:inputX();const busy=h.st==='atk'||h.st==='dash'||h.st==='hurt'||h.st==='down'||h.st==='cast'||h.st==='hold';
 if(G.stage==='slide'){h.vx=damp(h.vx,11+inputX()*4,2,dt);h.face=1}
 else if(!busy){h.vx=damp(h.vx,ix*6.2,h.ground?10:3,dt);if(Math.abs(ix)>.15)h.face=Math.sign(ix)}
 else if(h.st==='atk'||h.st==='cast'||h.st==='hold')h.vx=damp(h.vx,0,8,dt);
 if(IN.jump&&(h.ground||h.coyote>0)&&h.st!=='down'){h.vy=G.stage==='slide'?7.6:8.2;h.ground=false;h.coyote=0;if(h.st!=='slide')h.st='air';AUD.whoosh();puff(h.x,0,.5)}
 if(IN.dash&&G.unl.dash&&h.dashCd<0&&h.st!=='down'){h.st='dash';h.ut=0;h.dashCd=.75;h.inv=.32;h.vx=(G.stage==='slide'?16:h.face*15);AUD.whoosh();puff(h.x,h.y,.6)}
 if(IN.hit&&h.st!=='down'&&h.st!=='hurt'){if(h.st!=='atk'||h.ut>.22){h.atk=h.combo%4;h.combo++;h.comboT=.75;h.st='atk';h.ut=0;h.hitDone=false;AUD.whoosh()}}
 compassTick(h,dt);
 // атака попадает
 if(h.st==='atk'&&!h.hitDone&&h.ut>.07){h.hitDone=true;const reach=h.atk===3?1.7:1.45,dmg=[4,4,6,9][h.atk]*(G.ringT>0?1.5:1);
  const tx=B.x-h.x;if(Math.sign(tx)===h.face&&Math.abs(tx)<reach+.8&&Math.abs((B.y+B.h)-(h.y+1.2))<1.8&&B.st!=='dead'&&B.st!=='flee'&&B.st!=='sphere'&&G.stage!=='map')beastHurt(dmg,h.atk===3||h.atk===2);
  // кулак отбивает летящие куски
  for(const r of G.rocks)if(r.k==='shot'&&Math.hypot(r.x-(h.x+h.face),r.y-(h.y+1.1))<1.6){const T=.8,ty=B.y+B.h+.3;r.vx=(B.x-r.x)/T;r.vy=(ty-r.y+12*T*T)/T;r.g=24;r.k='back';h.energy=Math.min(100,h.energy+(G.unl.ring?25:0));AUD.punch();G.impact=.06}}
 const dur={atk:h.atk===3?.48:.36,dash:.3,hurt:.45,cast:.55};if(dur[h.st]&&h.ut>dur[h.st])h.st=h.ground?(G.stage==='slide'?'slide':'idle'):'air';
 // движение
 h.vy-=24*dt;h.x+=h.vx*dt;h.y+=h.vy*dt;const gy=groundAt(h.x);
 if(h.y<=gy&&h.vy<=0&&gy>-50){if(!h.ground&&h.vy<-6){puff(h.x,gy,.5);AUD.thump(90,35,.2,.4)}h.y=gy;h.vy=0;h.ground=true;h.coyote=.1;if(h.st==='air')h.st=G.stage==='slide'?'slide':'idle'}
 else if(h.y>gy+.02||gy<-50){if(h.ground)h.coyote=.12;h.ground=false;h.coyote-=dt;if(h.st==='idle'||h.st==='run'||h.st==='slide')h.st='air'}
 if(h.y<-12){heroHurt(15,0);if(G.stage==='bridge'){let x=h.x-6;while(groundAt(x)<-50)x-=1;h.x=x;}else h.x=0;h.y=2;h.vy=0}
 if(G.stage==='arena')h.x=cl(h.x,-20,20);if(G.stage==='sky')h.x=cl(h.x,-12,12);
 if(h.ground&&Math.abs(h.vx)>.6&&h.st==='idle')h.st='run';if(h.st==='run'&&Math.abs(h.vx)<.4)h.st='idle';
 h.ph+=dt*Math.abs(h.vx)*1.55;
 // поза течёт к цели (инерция), атаки быстрее
 h.gy=groundAt(h.x)>-50?groundAt(h.x):-99;heroAnim(h,dt,G.t);scarfTick(h,dt,G.t);
}
function jointW(h,k){const j=h.joints;if(!j)return[h.x,h.y+1.3];const p=j[k];return[p[0],p[1]]}
function heroHurt(d,dir){if(H.inv>0||G.over)return;H.hp-=d;H.inv=.7;H.st='hurt';H.ut=0;H.vx=dir*7;H.vy=3;H.ground=false;AUD.hurt();G.shake=.5;G.glitch=.9;
 if(H.hp<=0){H.hp=0;H.st='down';G.over=1;setTimeout(()=>{reset('end');G.win=false},1300)}}
// ---------- существо ----------
function beastHurt(d,big){B.hp-=d;B.hitT=.25;H.energy=Math.min(100,H.energy+(G.unl.ring?14:0));G.hitstop=big?.09:.05;G.shake=big?.45:.22;AUD.punch();if(big){AUD.heavy();G.impact=.07}
 puff(B.x-B.face*.3,B.y+1.2,big?.9:.5);B.vx+=-B.face*(big?4:1.5)*-1;
 if(G.stage==='slide'&&B.hp<=0){B.hp=0;toStage('bridge')}
 if(G.stage==='sky'&&B.hp<=0&&B.st!=='dead'){B.st='dead';B.ut=0;G.impact=.12;AUD.heavy();setTimeout(()=>{reset('end');G.win=true},2200)}}
function beastTick(dt){const b=B;b.ut+=dt;b.cool-=dt;b.hitT-=dt;b.glare=Math.max(0,b.glare-dt*2);const t=G.t;
 const toH=H.x-b.x,dist=Math.abs(toH);if(b.st!=='fly'&&b.st!=='sphere'&&b.st!=='dead'&&b.st!=='tumble')b.face=Math.sign(toH)||1;
 // фазы арены
 if(G.stage==='arena'){
  if(b.st==='drop'){b.y=Math.max(0,b.y-dt*16);if(b.y<=0&&b.ut>.3){b.st='idle';b.ut=0;puff(b.x,0,1.4);AUD.rock();G.shake=.6}}
  const ph=b.hp>70?1:b.hp>40?2:3;if(ph!==b.phase){b.phase=ph;
   if(ph===2){G.unl.dash=true;$('bDash').classList.remove('off');$('bDash').classList.add('hint');setTimeout(()=>$('bDash').classList.remove('hint'),6000);say('Глыбы летят! Жми рывок, чтобы проскочить сквозь них.');AUD.creak()}
   if(ph===3){unlockScene(3);say('Щупальца бьют сверху. Уходи с тёмного круга.');AUD.creak();b.fan=0}}
  if(ph>=2&&!G.unl.ring){G.unl.ring=true;H.energy=100;$('bRing').classList.remove('off');$('bRing').classList.add('hint');unlockScene(1);say('Компас на руке ожил. Держи кнопку компаса: глыбы встанут из песка. Отпусти — полетят в существо.',4.5);AUD.chime();menuFill()}
  if(ph>=3&&!G.unl.col){G.unl.col=true;unlockScene(2);say('Заряд полный — коротко нажми компас: колонна упадёт на существо.',4);menuFill()}
  if(b.st==='idle'||b.st==='walk'){const want=ph===3?3.2:ph===2&&b.cool<.4&&dist<5?5.5:2.1;const dir=Math.sign(toH)*(dist>want?1:-1)*(Math.abs(dist-want)>.4?1:0);
   b.vx=damp(b.vx,dir*(ph===3?2.4:2.9),3,dt);b.st=Math.abs(b.vx)>.3?'walk':'idle';
   if(b.cool<0){const r=Math.random();
    if(ph>=2&&(dist>4||r<.35)&&ph<3||ph===3&&r<.25){b.st='throw';b.ut=0;b.cool=2.1}
    else if(ph===3&&r<.75){b.st='lash';b.ut=0;b.cool=2.2;b.lashX=H.x+H.vx*.4;b.lashN=2+Math.floor(Math.random()*2)}
    else if(dist<3.4){b.st='swipe';b.ut=0;b.cool=1.4;b.glare=1}
    else if(dist<7){b.st='lunge';b.ut=0;b.cool=1.8;b.glare=1}}}
  if(b.st==='swipe'){b.vx=damp(b.vx,0,6,dt);if(b.ut>.42&&!b.didHit){b.didHit=true;AUD.whoosh();if(dist<3.1&&Math.abs(H.y)<1.5)heroHurt(10,Math.sign(toH))}if(b.ut>.8){b.st='idle';b.didHit=false}}
  if(b.st==='lunge'){if(b.ut<.35)b.vx=damp(b.vx,0,8,dt);else if(b.ut<.65){b.vx=b.face*13;if(!b.didHit&&dist<1.6&&Math.abs(H.y)<1.4){b.didHit=true;heroHurt(12,b.face)}}else{b.vx=damp(b.vx,0,6,dt);if(b.ut>1){b.st='idle';b.didHit=false}}}
  if(b.st==='throw'){b.vx=damp(b.vx,0,6,dt);if(b.ut>.55&&!b.thrown){b.thrown=true;const T=.95+dist*.04;const tx=H.x+H.vx*T*.6;const sx=b.x+b.face*.6,sy=b.h+1.6;
    G.rocks.push({k:'shot',x:sx,y:sy,vx:(tx-sx)/T,vy:(.9-sy+12*T*T)/T,r:.55+Math.random()*.4,a:0,va:(Math.random()-.5)*6,seed:Math.random()*999|0,g:24});AUD.rock()}
   if(b.ut>1.1){b.st='idle';b.thrown=false}}
  if(b.st==='lash'){b.vx=damp(b.vx,0,5,dt);b.fan=damp(b.fan,1,3,dt);const T=b.ut;if(!b.lMark){b.lMark=true;G.marks.push({x:b.lashX,t:0,T:.75,r:1})}
   if(T>.75&&!b.didHit){b.didHit=true;AUD.heavy();G.shake=.5;puff(b.lashX,0,1);if(Math.abs(H.x-b.lashX)<1.1&&H.y<1.3)heroHurt(16,Math.sign(H.x-b.lashX)||1)}
   if(T>1.25){b.lashN--;b.didHit=false;b.lMark=false;b.ut=0;b.lashX=H.x+H.vx*.35;if(b.lashN<=0){b.st='idle';b.ut=0}}}
  if(ph<3)b.fan=damp(b.fan,0,2,dt);
  if(b.hp<=0&&b.st!=='flee'){b.hp=0;b.st='flee';b.ut=0;b.face=1;say('Существо прыгает с края. За ним!');G.impact=.1}
  if(b.st==='flee'){b.vx=b.face*-1*0+8;b.y=Math.max(0,Math.sin(Math.min(b.ut,1.2)/1.2*Math.PI)*4);if(b.ut>1.6)toStage('slide')}
  b.x+=b.vx*dt;b.x=cl(b.x,-21,b.st==='flee'?99:21)}
 if(G.stage==='slide'){b.st='tumble';b.face=1;const want=H.x+8+Math.sin(t*.7)*1.5-(b.hitT>0?2:0);b.x=damp(b.x,want,1.2,dt);b.tilt=Math.sin(t*3)*.3;b.y=Math.abs(Math.sin(t*2.6))*.4;
  if(Math.random()<dt*.5)G.rocks.push({k:'ob',x:H.x+22,y:0,r:.4+Math.random()*.6,vx:0,vy:0,a:0,va:0,seed:Math.random()*999|0,g:0});
  if(Math.random()<dt*.22)G.rocks.push({k:'slab',x:H.x+16+Math.random()*4,y:12,vx:-2,vy:0,r:.9,a:.3,va:1.5,seed:Math.random()*999|0,g:16,mark:1})}
 if(G.stage==='bridge'){b.x=damp(b.x,H.x+7.5,1.2,dt);b.y=2+Math.sin(t*1.6)*.5;b.fan=.85+Math.sin(t*3.2)*.15;b.face=1;b.tilt=-.15}
 if(G.stage==='sky')skyBeast(dt);
 if(G.stage==='end'){b.x=99}
 // ноги шагают сами: стопа держится, пока тело не ушло далеко, потом дугой переступает
 const onGround=G.stage==='arena'&&b.y<.2&&b.st!=='flee';
 b.feet.forEach((f,i)=>{const home=b.x+f.home*b.face*-1*-1+b.vx*.12;
  if(!onGround){f.p[0]=damp(f.p[0],b.x+f.home*.6,8,dt);f.p[1]=damp(f.p[1],b.y+.3+Math.sin(t*4+i)*.15,8,dt);f.lift=0;return}
  if(f.lift>0){f.lift-=dt*4.5;const u=1-Math.max(0,f.lift);f.p[0]=mix(f.from[0],f.to[0],ss(u));f.p[1]=Math.sin(u*Math.PI)*.35}
  else{f.p[1]=0;const other=b.feet[(i+2)%4].lift>0;if(Math.abs(f.p[0]-home)>.75&&!other){f.lift=1;f.from=f.p.slice();f.to=[home+Math.sign(home-f.p[0])*.35,0];if(Math.random()<.4)AUD.noiseHit(260,.06,.12,2)}}});
 // тело дышит, наклон за скоростью; руки-клинки по действию
 const br=Math.sin(t*1.8)*.05;b.h=damp(b.h,(b.st==='lash'?2.25:b.fan>.5?2.1:1.75)+br,4,dt);if(G.stage==='arena')b.tilt=damp(b.tilt,-b.vx*.04*b.face+(b.st==='lunge'&&b.ut>.35?-.35:0),5,dt);
 let a0=[-.5+Math.sin(t*1.3)*.1,-1.2],a1=[-.65+Math.sin(t*1.3+1)*.1,-1.1];
 if(b.st==='swipe'){const u=b.ut;const w=u<.38?ss(u/.38):1-ss(cl((u-.42)/.3,0,1));a0=[mix(-.5,1.9,w),mix(-1.2,.2,w)];if(u>.38&&u<.55)a0=[mix(1.9,-1.1,(u-.38)/.17),-.2]}
 if(b.st==='throw'){const u=b.ut;a0=u<.55?[mix(-.5,2.4,ss(u/.55)),-.3]:[mix(2.4,-.3,ss(cl((u-.55)/.2,0,1))),-.2]}
 if(b.st==='lunge'&&b.ut>.3){a0=[.2,-.2];a1=[.1,-.3]}
 b.arm[0]=a0.map((v,i)=>damp(b.arm[0][i],v,14,dt));b.arm[1]=a1.map((v,i)=>damp(b.arm[1][i],v,10,dt));
 b.headA=damp(b.headA,.25+Math.sin(t*.9)*.12+(b.st==='swipe'||b.st==='lunge'?-.3:0),5,dt);
 // щупальца: волна бежит от корня к кончику (каждый сегмент со своим запаздыванием); в фазе 3 раскрываются веером
 const root=[b.x-b.face*.55,b.y+b.h+.35];
 b.tent.forEach((c,i)=>{const k=i/(b.tent.length-1);const loc=mix(Math.PI-.55+k*1.0,.15+k*2.85,b.fan)+Math.sin(t*1.4+i*.8)*.16;const ang=b.face>0?loc:Math.PI-loc;
  const dir=[Math.cos(ang),Math.sin(ang)];const anchor=[root[0]+dir[0]*.1,root[1]+dir[1]*.1];
  let stiff=mix(.12,.24,b.fan),dx=dir[0],dy=dir[1];
  if(b.st==='lash'&&i===(b.lashN%4)*2+1&&b.ut>.5){const tx=b.lashX,ty=0;const v=[tx-anchor[0],ty-anchor[1]];const l=Math.hypot(...v);dx=v[0]/l;dy=v[1]/l;stiff=.55}
  c.step(anchor,dt,b.fan>.5?0:1.5,[Math.sin(t*2+i)*6-b.face*3,Math.cos(t*1.7+i*1.3)*6],stiff,dx,dy,.96);for(const q of c.p)if(q[1]<B.y+.05&&G.stage!=='bridge'&&G.stage!=='sky')q[1]=B.y+.05;
  if(b.fan>.3)for(let j=1;j<c.n;j++){const w=Math.sin(t*3-j*.55+i)*.035*b.fan;c.p[j][0]+=-dy*w;c.p[j][1]+=dx*w}})}
// ---------- шар из обломков (финал в небе) ----------
function sphereMake(){const s={n:84,parts:[],R:5.5,int:1};for(let i=0;i<s.n;i++){const u=hash(i,G.seed),v=hash(i+50,G.seed);s.parts.push({th:u*TAU,ph:Math.acos(2*v-1),w:.4+hash(i,7)*.6,shell:1+(i%3)*.18,seed:i*7+1,r:.22+hash(i,3)*.22,alive:true})}return s}
function skyBeast(dt){const b=B,S=G.sphere,t=G.t;b.face=Math.sign(H.x-b.x)||1;
 if(b.st==='sphere'){b.x=damp(b.x,Math.sin(t*.4)*2.5,1,dt);b.y=3.6+Math.sin(t*.9)*.35;b.fan=.7+Math.sin(t*1.1)*.2;S.R=damp(S.R,3.1,.35,dt);
  if(b.cool<0&&S.int>.2){b.cool=1.0+S.int*.6;const live=S.parts.filter(p=>p.alive);if(live.length){const p=live[Math.floor(Math.random()*live.length)];p.alive=false;const c=spherePos(p);
   const T=1.15;G.rocks.push({k:'shot',x:c[0],y:c[1],vx:(H.x-c[0])/T,vy:(1-c[1]+12*T*T)/T,r:p.r*2.2,a:0,va:3,seed:p.seed,g:24,sph:1});AUD.rock()}}
  const alive=S.parts.filter(p=>p.alive).length;S.int=alive/S.n;
  if(S.int<.3){b.st='fall';b.ut=0;G.impact=.12;AUD.heavy();AUD.tapeStop();G.shake=1;say('Шар разбит! Добей существо.');for(const p of S.parts)if(p.alive){p.alive=false;const c=spherePos(p);G.rocks.push({k:'debris',x:c[0],y:c[1],vx:(c[0]-b.x)*3,vy:(c[1]-b.y)*3+4,r:p.r*2,a:0,va:6,seed:p.seed,g:18})}}}
 if(b.st==='fall'){b.y=Math.max(0,b.y-dt*7);b.fan=damp(b.fan,0,3,dt);if(b.y<=0&&b.ut>.4){b.st='ground';b.ut=0;puff(b.x,0,1.5);G.shake=.7}}
 if(b.st==='ground'){b.fan=damp(b.fan,.3,2,dt);b.y=0;const d=Math.abs(H.x-b.x);b.vx=damp(b.vx,d>2.4?Math.sign(H.x-b.x)*2.4:0,3,dt);b.x+=b.vx*dt;
  if(b.cool<0&&d<3.3){b.st='swipe2';b.ut=0;b.cool=1.4;b.glare=1}}
 if(b.st==='swipe2'){if(b.ut>.42&&!b.didHit){b.didHit=true;AUD.whoosh();if(Math.abs(H.x-b.x)<3.1&&H.y<1.5)heroHurt(9,Math.sign(H.x-b.x))}if(b.ut>.8){b.st='ground';b.didHit=false}}
 if(b.st==='dead'){b.fan=damp(b.fan,0,1,dt);b.h=damp(b.h,.6,1.5,dt);b.tilt=damp(b.tilt,-.9*b.face,2,dt)}}
function spherePos(p){const S=G.sphere,t=G.t;const th=p.th+t*p.w*.6,ph=p.ph;const R=S.R*p.shell;return[B.x+Math.sin(ph)*Math.cos(th)*R,B.y+B.h+.3+Math.cos(ph)*R,Math.sin(ph)*Math.sin(th)*R]}
// ---------- летящие глыбы и камни ----------
function rocksTick(dt){columnTick(dt);for(const r of G.rocks){r.vy-=r.g*dt;r.x+=r.vx*dt;r.y+=r.vy*dt;r.z=(r.z||0)+(r.vz||0)*dt;r.a+=r.va*dt;
  if(H.st==='hold'&&(r.k==='shot')&&Math.hypot(r.x-H.x,r.y-(H.y+1.1))<2.8){r.k='orb';r.oa=Math.atan2(r.y-H.y-1.1,r.x-H.x);r.orR=1.9+Math.random()*.6;r.oz=(Math.random()-.5)*1.2;AUD.punch();G.impact=.04;puff(r.x,r.y,.4)}
  if(r.k==='orb'){orbStep(r,dt);continue}
  if(r.k==='rise'){r.ut=(r.ut||0)+dt;r.y=mix(r.y0,r.y1,ss(cl(r.ut/.45,0,1)));if(r.ut>.45){r.k='orb';r.oa=Math.atan2(r.y-H.y-1.1,r.x-H.x)}continue}
  if(r.k==='shot'&&Math.hypot(r.x-H.x,r.y-(H.y+1))<r.r+.45){heroHurt(r.sph?10:14,Math.sign(r.vx)||1);r.dead=true;puff(r.x,r.y,.9)}
  if(r.k==='back'){if(G.stage==='sky'&&B.st==='sphere'){for(const p of G.sphere.parts){if(!p.alive)continue;const c=spherePos(p);if(Math.hypot(c[0]-r.x,c[1]-r.y)<1.6){p.alive=false;r.hits=(r.hits||0)+1;AUD.punch();G.rocks.push({k:'debris',x:c[0],y:c[1],vx:(Math.random()-.5)*8,vy:4,r:p.r*2,a:0,va:7,seed:p.seed,g:18})}}
    if(Math.hypot(r.x-B.x,r.y-(B.y+B.h))<1.2){r.dead=true;puff(r.x,r.y,1);G.shake=.4;AUD.heavy();for(let k=0,n=0;k<G.sphere.parts.length&&n<9;k++){const p=G.sphere.parts[k];if(p.alive){p.alive=false;n++}}}}
   else if(Math.hypot(r.x-B.x,r.y-(B.y+B.h*.8))<1.3&&B.st!=='dead'){r.dead=true;beastHurt(12,true);puff(r.x,r.y,1)}}
  if(r.k==='ob'&&!r.hit&&Math.abs(r.x-H.x)<r.r+.3&&H.y<r.r*1.3){r.hit=true;heroHurt(8,-1);H.vx=4}
  if(r.k==='slab'){if(r.y<=r.r*.6){r.y=r.r*.6;r.vy=0;r.vx=0;r.va=0;if(!r.landed){r.landed=true;AUD.rock();puff(r.x,0,1);G.shake=.35;if(Math.abs(r.x-H.x)<1.6&&H.inv<=0)heroHurt(14,-1)}}}
  if((r.k==='shot'||r.k==='back'||r.k==='debris')&&r.y<-1+(groundAt(r.x)>-50?r.r*.5:-30)){r.dead=true;if(groundAt(r.x)>-50){puff(r.x,0,.8);AUD.rock();G.shake=Math.max(G.shake,.25)}}
  if(Math.abs(r.x-H.x)>60)r.dead=true}
 G.rocks=G.rocks.filter(r=>!r.dead);
 for(const m of G.marks)m.t+=dt;G.marks=G.marks.filter(m=>m.t<m.T+.2)}
function puff(x,y,s){G.puffs.push({x,y,age:0,s});if(G.puffs.length>12)G.puffs.shift()}
// ---------- переходы сцен: мягкий занавес пылью, без чёрного экрана ----------
function toStage(s){if(G.trans)return;G.trans={to:s,t:0};AUD.whoosh()}
function stageTick(dt){
 if(G.stage==='slide'){G.dist=H.x;if(H.x>232)toStage('bridge')}
 if(G.stage==='bridge'&&H.x>128)toStage('map');
 if(G.stage==='map'){if(IN.hit||IN.jump||(IN.tapX>=0&&IN.tapY>=0)){const tgt=G.mapTgt;if(tgt&&(IN.hit||IN.jump||Math.hypot(IN.tapX*FX.dpr-tgt[0],IN.tapY*FX.dpr-tgt[1])<70*FX.dpr))toStage('sky')}}
 if(G.trans){G.trans.t+=dt;if(G.trans.t>.55&&!G.trans.done){G.trans.done=true;reset(G.trans.to)}if(G.trans.t>1.1)G.trans=null}}
// ---------- мост: дыры по seed, после прохода обломки падают в облака ----------
function bridgeGaps(){const r=rng(G.seed+77),g=[];let x=10;while(x<120){x+=7+r()*9;const w=1.6+r()*1.4;g.push([x,x+w]);x+=w}return g}
G.gaps=[];G.msgQ=[];

// ---------- песчаный компас: держишь — кольца раскрыты, время ×0,45, глыбы встают из песка на орбиты; отпустил — летят ----------
function compassTick(h,dt){if(!G.unl.ring)return;const held=IN.held.ring;
 if(IN.ring&&h.st!=='down'&&h.st!=='hurt'){G.holdT=0;G.pressAt=G.rt}
 if(held&&h.st!=='down'&&h.st!=='hurt'&&h.energy>0){G.holdT+=dt;
  if(G.holdT>.18&&h.st!=='hold'){h.st='hold';h.ut=0;AUD.chime();AUD.tapeStop&&AUD.tapeStop();G.lifted=0;unlockScene(1)}
  if(h.st==='hold'){G.ringT=Math.max(G.ringT,.15);h.energy=Math.max(0,h.energy-dt*16);
   // каждые 0,28 с из песка встаёт новая глыба (до 6), в небе — кусок шара срывается к герою
   G.liftCd=(G.liftCd||0)-dt;if(G.liftCd<=0&&(G.lifted||0)<6&&G.rocks.filter(r=>r.k==='orb'||r.k==='rise').length<7){G.liftCd=.28;G.lifted=(G.lifted||0)+1;liftRock(h)}
   if(h.energy<=0)throwOrbit(h)}}
 else if(h.st==='hold')throwOrbit(h);
 else if(!held&&G.pressAt!=null&&G.rt-G.pressAt<.4&&G.holdT<.18&&G.unl.col&&h.energy>=99&&!G.column&&h.st!=='down'){G.pressAt=null;columnStart(h)}
 if(!held)G.pressAt=G.pressAt!=null&&G.rt-G.pressAt>.5?null:G.pressAt;
 compassBones(h,G.t,dt,h.st==='hold'?1:h.st==='cast'?.8:0,h.st==='hold'?cl(G.holdT/1.5,0,1)*.6:0)}
function liftRock(h){const sky=G.stage==='sky';const side=(G.lifted%2?1:-1);
 if(sky&&G.sphere&&B.st==='sphere'){const live=G.sphere.parts.filter(p=>p.alive);if(live.length){const p=live[Math.floor(Math.random()*live.length)];p.alive=false;const c=spherePos(p);
   G.rocks.push({k:'orb',x:c[0],y:c[1],z:c[2],vx:0,vy:0,r:p.r*2.4,a:0,va:2,seed:p.seed,g:0,oa:Math.atan2(c[1]-h.y-1.1,c[0]-h.x),orR:2+Math.random()*.6,oz:(Math.random()-.5)*1.2});AUD.rock();return}}
 const x=h.x+side*(1.2+Math.random()*1.6),gy=groundAt(x);if(gy<-50)return;
 G.rocks.push({k:'rise',x,y0:gy-.7,y:gy-.7,y1:gy+1.2+Math.random()*.8,z:(Math.random()-.5)*1.4,vx:0,vy:0,r:.45+Math.random()*.4,a:Math.random()*3,va:(Math.random()-.5)*3,seed:Math.random()*999|0,g:0,orR:1.7+Math.random()*.9,oz:(Math.random()-.5)*1.3});
 puff(x,gy,.8);AUD.noiseHit&&AUD.noiseHit(140,.18,.25,1);G.shake=Math.max(G.shake,.18)}
function orbStep(r,dt){const h=H,cx=h.x,cy=h.y+1.25;r.oa+=dt*(1.6+(r.seed%7)*.12);const R=r.orR||2;
 const tx=cx+Math.cos(r.oa)*R,ty=cy+Math.sin(r.oa)*R*.55+.25,tz=(r.oz||0)+Math.sin(r.oa)*R*.6;r.x=damp(r.x,tx,6,dt);r.y=damp(r.y,ty,6,dt);r.z=damp(r.z||0,tz,6,dt);r.a+=dt*(r.va||1.5)}
function throwOrbit(h){h.st='cast';h.ut=0;G.ringT=0;let n=0;
 for(const r of G.rocks){if(r.k!=='orb'&&r.k!=='rise')continue;n++;const T=.55+n*.06;const tx=B.x,ty=B.y+B.h*.8+.2;r.k='back';r.vx=(tx-r.x)/T;r.vy=(ty-r.y+12*T*T)/T;r.vz=-(r.z||0)/T;r.g=24}
 if(n){AUD.whoosh();AUD.heavy&&AUD.heavy();G.impact=.06;G.shake=.35}}
// колонна: встаёт из песка за спиной героя, кренится и падает на существо (как в эталоне — огромный цилиндр летит в тварь)
function columnStart(h){h.energy=0;h.st='cast';h.ut=0;const x=h.x-h.face*1.6;G.column={x,y:-3,z:-1.2,a:0,ph:0,t:0,dir:Math.sign(B.x-h.x)||1,hit:false,s:1};unlockScene(2);AUD.creak&&AUD.creak();AUD.chime();G.shake=.6;puff(x,0,1.4)}
function columnTick(dt){const c=G.column;if(!c)return;c.t+=dt;
 if(c.t<.7){c.y=damp(c.y,3.1,5,dt);c.a=0;c.x=damp(c.x,H.x-c.dir*1.6,3,dt)}
 else if(c.t<1.5){const u=ss((c.t-.7)/.8);c.a=-c.dir*u*Math.PI/2;c.y=mix(3.1,2.2,u);c.x=mix(c.x,c.x+c.dir*.2,u)}
 else{c.x+=c.dir*20*dt;c.spin=(c.spin||0)+dt*6;c.y=damp(c.y,B.y+B.h*.7,4,dt);c.z=damp(c.z,0,4,dt);
  if(!c.hit&&Math.abs(c.x-B.x)<2.8){c.hit=true;beastHurt(22,true);G.impact=.12;G.shake=1;AUD.heavy();AUD.rock();puff(B.x,B.y+1,1.6);B.vx+=c.dir*6;c.dir=-c.dir*.0}
  if(c.hit){c.y-=dt*6;c.a-=c.dir*dt}
  if(c.t>3.2||c.y<-4){puff(c.x,0,1.3);AUD.rock();G.column=null}}}
