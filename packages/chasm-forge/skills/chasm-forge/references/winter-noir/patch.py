import re
s=open('base.html',encoding='utf8').read()
def R(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n,(c,a[:90]); s=s.replace(a,b)
lib=open('cf/chasm-forge.min.js',encoding='utf8').read().strip()
assert '</script' not in lib
lib='/* Кузница пропастей. Внутри: delaunator, earcut (Mapbox, ISC); simplex-noise (Jonas Wagner), alea, poisson-disk-sampling (Kevin Chapelier), easystarjs (Bryce Neal), yuka (Yuka authors) — MIT; способы: Hydraulic-Erosion (Sebastian Lague), verlet-js, fullik — MIT */\n'+re.sub(r'^"use strict";','',lib).replace('var ChasmForge=','const ChasmForge=',1)
R("(async()=>{'use strict';","(async()=>{'use strict';\n"+lib+"\n")
R('<title>Winter Noir · Незнакомец с мечом</title>','<title>Winter Noir · Пропасти</title>')
R('Hack-and-slash, dark silhouettes, falling leaves, WebGL.','Wide chasms split the ground and must be jumped, narrow cracks can be stepped over, there is a ravine to walk into, and quakes open new chasms. Monsters hover over the abyss, hang from the edge, climb out, leap or go around. Hack-and-slash, dark silhouettes, falling leaves, WebGL.')
# шейдер земли
R("+common+materialCode+`","+common+materialCode+ChasmForge.GROUND_GLSL+`")
R("void main(){if(coatHem>=0.&&coatHem<.13)","void main(){if(uPlay>.5&&(mat==M_road||(mat==M_snow&&wp.y<1.2))&&!cfCut(wp.xz,yarnU<-5.))discard;if(coatHem>=0.&&coatHem<.13)")
R("c*=sd;}c=mix(c,sky(dir),ffog);","if(mat==M_road||wp.y<1.2)c=cfShade(c,wp.xz,no(wp.xz*5.3));c*=sd;}c=mix(c,sky(dir),ffog);")
R("if(g.mat==='road')for(let k=0;k<uc.length;k++)uc[k]=(k%21)/20;","if(g.rav)uc.fill(-7);if(g.mat==='road')for(let k=0;k<uc.length;k++)uc[k]=(k%21)/20;")
R("if(play){GM.mats4(","GM.link(shared);if(play){GM.mats4(")
R("u1(geomP,'uPlay',play?1:0);","u1(geomP,'uPlay',play?1:0);if(play&&!mirror)GM.CF.bindGround(n=>loc(geomP,n));")
# земля
R("const HG=(()=>{const x0=-19","const HG0=(()=>{const x0=-19")
R("const push=(o,r)=>{for(const t of TREES)",open('glue.js',encoding='utf8').read()+"const push=(o,r)=>{for(const t of TREES)")
R("scene(){drawSword(VP)","CF,GND,ED,XR,QK,quake,get falls(){return falls},get abyssKills(){return abyssKills},link(f){G.shared=f},scene(){CF.ropes.push(H.p[0],H.p[1]+1,H.p[2],H.sp*.004);CF.ropes.step(tick.dt||.016,T0,CAM.rr);{const F=FX.light;CF.draw(VP,{flashPos:[F.position.x,F.position.y,F.position.z],flash:FLC()})}drawSword(VP)")
R("FX.groundHeight=HG;","FX.groundHeight=(x,z)=>GND.edge(x,z)<-.05?-14:HG(x,z);")
# монстры
R("side:Math.random()<.5?-1:1,stun:0,hold:.55};","side:Math.random()<.5?-1:1,stun:0,hold:.55,hangH:HANG[ty]};if(ty!==3&&GND.edge(m.x,m.z)<.6){const q=GND.rim(m.x,m.z,.8);m.x=q.x;m.z=q.z;m.y=HG(q.x,q.z)}XR.brain(m,NAT[ty]);")
R("lastSet=set.slice().sort().join();","lastSet=set.slice().sort().join();if(wave>=3&&wave%2)quake();")
R("spawn(t,f+(set.length>1?(i-(set.length-1)/2)*1.25:0)+(Math.random()-.5)*.7))}","{const m=spawn(t,f+(set.length>1?(i-(set.length-1)/2)*1.25:0)+(Math.random()-.5)*.7);if(t!==3&&t!==2&&wave>1&&Math.random()<.45){let b=null;for(const l of GND.fixed.loops)if(l.big)for(const p of l.p){const d=Math.hypot(p[0]-H.p[0],p[1]-H.p[2]);if(d<3||d>8.5||p[2]<.6||Math.hypot(p[0]-ARC[0],p[1]-ARC[1])>ARR-1)continue;const k=Math.random();if(!b||k<b[0])b=[k,p]}if(b){XR.crawlOut(m,b[1][0],b[1][1]);m.hold=.01;m.bu=.7}}})}")
R("const dx=H.p[0]-m.x,dz=H.p[2]-m.z,d=Math.hypot(dx,dz)||1,reach=","const C=m.ay<=0||m.cx?XR.step(m,{x:H.p[0],z:H.p[2],down:H.st==='abyss'},dt):null;m.C=C;if(C&&C.gone){abyssKill(m);return}if(C&&C.busy)m.ay=0;const dx=H.p[0]-m.x,dz=H.p[2]-m.z,d=Math.hypot(dx,dz)||1,reach=")
R("alive=H.st!=='die'&&H.st!=='rise',ready=m.bu<.25&&m.stun<=0&&alive;","alive=H.st!=='die'&&H.st!=='rise'&&H.st!=='abyss',ready=m.bu<.25&&m.stun<=0&&alive&&!(C&&C.busy);")
R("m.x+=(ax*m.v+m.kx)*dt;m.z+=(az*m.v+m.kz)*dt;m.kx*=Math.exp(-dt*6);m.kz*=Math.exp(-dt*6);const pp=[m.x,0,m.z];if(!M.fly)push(pp,.45);m.x=pp[0];m.z=pp[2];m.y+=(HG(m.x,m.z)-m.y)*(1-Math.exp(-dt*9));",
"const kn=Math.abs(m.kx)+Math.abs(m.kz);if(C){m.v=C.walk||0;m.x=C.x+(C.air?m.kx*dt*.5:0);m.z=C.z+(C.air?m.kz*dt*.5:0);m.y=C.y}else{m.x+=(ax*m.v+m.kx)*dt;m.z+=(az*m.v+m.kz)*dt}m.kx*=Math.exp(-dt*6);m.kz*=Math.exp(-dt*6);if(!C){const pp=[m.x,0,m.z];if(!M.fly)push(pp,.45);m.x=pp[0];m.z=pp[2];if(!M.fly){const e=GND.edge(m.x,m.z);if(kn>1&&e<-.06)XR.slip(m,.4);else if(e<.34){const g=GND.away(m.x,m.z);m.x+=g[0]*(.34-e);m.z+=g[1]*(.34-e)}}{const x=m.x-ARC[0],z=m.z-ARC[1],l=Math.hypot(x,z),q=ARR+.8;if(l>q){m.x-=x/l*(l-q);m.z-=z/l*(l-q)}}if(!m.cx)m.y+=((M.fly?GND.o.base(m.x,m.z):HG(m.x,m.z))+(m.lift||0)-m.y)*(1-Math.exp(-dt*9))}")
R("let da=Math.atan2(dz,dx)-m.yaw;","let da=(C?C.face:Math.atan2(dz,dx))-m.yaw;")
R("(m.ay>1.05?6:.6):3.2)","(m.ay>1.05?6:.6):C&&C.hang?9:3.2)")
R("o.s=M.sc*(1+.08*Math.max(0,m.atk));M.pose(T0+m.sd,m,o);","o.s=M.sc*(1+.08*Math.max(0,m.atk));if(C&&C.crouch)o.P[1]-=.22*C.crouch;M.pose(T0+m.sd,m,o);if(C&&C.hang>.03)grip(m,o,C);")
R("gl.uniform1f(v.uG,m.y);","gl.uniform1f(v.uG,m.bu>.02&&!m.dead?m.y:m.cx||GND.edge(m.x,m.z)<.1?m.y-8:m.y);")
R("SND.hit(m.hp<=0);SW.heat=1;","SND.hit(m.hp<=0);SW.heat=1;if(m.hp>0)XR.unhook(m,.65);")
# герой
R("function hurtHero(d){if(H.inv>0||","function hurtHero(d){if(H.st==='abyss'||H.inv>0||")
R("function waveTick(dt){if(H.st==='die'||H.st==='rise')return;","function waveTick(dt){quakeTick(dt);if(H.st==='die'||H.st==='rise'||H.st==='abyss')return;")
R("else if(IN.atk&&H.air&&!H.flip){","else if(IN.atk&&H.air&&!H.flip&&H.st!=='abyss'){")
R("if(S1==='js'||S1==='ja'){tx=w[0]*4.4;tz=w[1]*4.4;acc=1.9;","const over=GND.edge(H.p[0],H.p[2])<.35;if(S1==='abyss')acc=1.4;if(S1==='js'||S1==='ja'){const bo=over?5.1:4.4;tx=w[0]*bo;tz=w[1]*bo;acc=over?3:1.9;")
R("tx=Math.sin(H.yaw)*k;tz=Math.cos(H.yaw)*k;acc=9}","const q=over?Math.max(k,5):k;tx=Math.sin(H.yaw)*q;tz=Math.cos(H.yaw)*q;acc=9}")
R(" const g=HG(H.p[0],H.p[2]);if(H.air){"," if(H.st==='abyss')abyssTick();else{const h={x:H.p[0],z:H.p[2],air:H.air,brave:(S1==='loc'&&H.sp>1.9&&w[2]>.5)||S1==='roll'},r=ED.check(h,dt);H.p[0]=h.x;H.p[2]=h.z;if(r==='fall')dropIn()}\n const g=HG(H.p[0],H.p[2]);if(H.air){")
R("if(H.p[1]<=g&&H.vy<0){H.p[1]=g;","if(H.p[1]<=g&&H.vy<0&&landOK(g)){H.p[1]=g;")
R("else if(H.st==='ja')sample('ja',H.t,P);","else if(H.st==='ja')sample('ja',H.t,P);else if(H.st==='abyss')sample('ja',H.t*1.7,P);")
R("fy=H.p[1]+1.2-(H.st==='die'?.5:0);","fy=(H.st==='abyss'?Math.max(H.p[1],GND.o.base(H.p[0],H.p[2])-1.5):H.p[1])+1.2-(H.st==='die'?.5:0);")
R(" const n=mons.filter(m=>!m.dead).length,D="," if(H.st==='abyss')CAM.tilt+=(-.62-CAM.tilt)*(1-Math.exp(-dt*3));\n const n=mons.filter(m=>!m.dead).length,D=")
R("eye[1]=Math.max(eye[1],HG(eye[0],eye[2])+.4);","eye[1]=Math.max(eye[1],GND.o.base(eye[0],eye[2])+(GND.edge(eye[0],eye[2])<0?.15:-Math.min(.8,GND.sample(GND.rav,eye[0],eye[2])))+.4);")
R("T0+=dt;TT=T0;","T0+=dt;TT=T0;tick.dt=dt;")
R("if(nr!==tick.nr){tick.nr=nr;document.body.classList.toggle('near',nr)}","if(nr!==tick.nr){tick.nr=nr;document.body.classList.toggle('near',nr)}{const f=[Math.sin(H.yaw),Math.cos(H.yaw)],q=!H.air&&H.st!=='abyss'&&ED.near<2.2?GND.gap(H.p[0],H.p[2],H.p[0]+f[0]*5.6,H.p[2]+f[1]*5.6,.2):null,e=!!(q&&q.exit&&q.enter[2]<2.4&&q.width<3.3);if(e!==tick.ed){tick.ed=e;document.body.classList.toggle('edge',e)}}")
# эффекты
R("spawn:{layers:[leaf(30,","crumble:{layers:[P.solid('rock',9,[.05,.16],[.3,1.4],['#2a2b2e','#3b3a39','#5e584f'],{up:[.1,1.2],r:.45}),P.dust(9,[.16,.34],[.4,1.3],{color:SNOW,alpha:[.16,.32],r:.4})],shake:.08},\nquakeDust:{layers:[P.dust(8,[.2,.42],[.6,1.8],{color:SNOW,alpha:[.16,.30],r:.4}),P.solid('rock',4,[.03,.09],[.6,1.8],['#2a2b2e','#3b3a39'],{up:[1.2,2.8]}),P.embers(5,.35,{color:['#ffb060','#e04a10']})],shake:.22},\nabyssPuff:{layers:[leaf(40,{hemi:1,spread:Math.PI,speed:[1,3.6],r:.5,gravity:-.5}),P.embers(26,.8,{tint:1,color:['#ffd27a','#ff4a08']}),soot(9,{r:.5,size:[.4,.8],hemi:1})],light:{color:'#ff8a3a',power:2.4,life:.5},shake:.25},\nspawn:{layers:[leaf(30,")
# звук
R("whoosh(k){if(!ok())return;","quake(){if(!ok())return;const t=A.currentTime;for(let i=0;i<5;i++){noise(SND.wind,t+i*.34,.75,R(150,240),70,.7,1.2,'lowpass');noise(SND.leaf,t+i*.31+.1,.35,R(380,620),180,.7,.4)}tone(46,t,2.1,.42,'sine',31);tone(CH[ci][0],t+.1,2.2,.16,'triangle')},\ndrop(v){if(!ok())return;const t=A.currentTime,c=CH[ci];noise(SND.wind,t,.95,900,140,.7,1.1*v);noise(SND.leaf,t+.05,.5,700,240,.7,.4*v);[4,3,2,1].forEach((m,i)=>tone(c[m],t+i*.13,.8,.10*v,'triangle',c[m]*.75))},\nwhoosh(k){if(!ok())return;")
# экран
R("@media(max-height:420px)","@keyframes je{50%{box-shadow:0 0 0 3px #ffd08a,0 0 40px #ff9a3acc;transform:scale(1.07)}}body.edge #jump{animation:je .7s infinite}#dark{position:fixed;inset:0;background:#050404;opacity:0;pointer-events:none;transition:opacity .42s}body.dark #dark{opacity:1;transition:opacity .5s}\n@media(max-height:420px)")
R('<div id="pad"','<div id="dark"></div><div id="pad"')
ic='<svg viewBox="0 0 48 48"><path d="M2 14l11-1 4 5-3 6 5 6-4 14H2zM46 13l-9 1-5 5 4 6-6 7 5 12h11z"/><path d="M15 10q9-10 18 0" fill="none" stroke="#ffb464" stroke-width="2.500" stroke-dasharray="3 3"/></svg>'
R('<p><span>Разрублено:','<p>'+ic+'<span>Широкая трещина: разбегись и прыгни. У края мигает кнопка прыжка. Упал в бездну — минус 2 здоровья, вернёшься к краю.</span></p><p><svg viewBox="0 0 48 48"><path d="M4 34l9-5 5 4 6-9 6 5 5-7 9 3v3l-8-1-6 8-6-5-6 9-6-4-8 3z"/></svg><span>Узкую трещину просто перешагни. В овраг можно спуститься и выйти.</span></p><p><svg viewBox="0 0 48 48"><path d="M2 12h20l-2 6 3 5-4 6 3 15H2z"/><path d="M26 14q8-4 12 3l5 12-4 1-4-6 1 10-4 9-3-1 2-9-6-5-1 8-3 0 1-14z"/></svg><span>Бей монстра у края: он сорвётся в бездну. Повисшего добей, пока не вылез.</span></p><p><span>Сброшено в бездну: <b id="ka">0</b></span></p><p><span>Разрублено:')
R("$('kb').textContent=GM.best}","$('kb').textContent=GM.best;$('ka').textContent=GM.abyssKills}")
open('game.html','w',encoding='utf8').write(s);print(len(s)-len(open('base.html',encoding='utf8').read()))
