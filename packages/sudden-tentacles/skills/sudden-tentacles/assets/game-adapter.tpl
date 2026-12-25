// ===== ПРИВЯЗКА К ИГРЕ (рабочая, из «Живой груз · Ветхий», 25.12.2026). Шаблон: сборщик игры подставляет файлы скила вместо меток. =====
// @HEAD@ = assets/head.js · @TENTACLE@ = assets/tentacle.js · @PLACES@ = assets/places.js · @SNDEV@ = из assets/sound.js строки от «const rr =» до конца «const EV = {…};»
// @HELPERS@ = из assets/world.js: keep/geo/mat/mesh/box, merge/M4, обломки (pool…stepBodies), шрамы (scarMat, scar); в них «W.» → «AW.», «keep(» → «keepS(», «scene.add(» → «F.add(».
// Вставлять в модуль игры перед её главным циклом: нужны имена игры scene, cam, me, cars, shots, input, S, W (height), fx (Кузница эффектов),
// snd + SOUNDS (банк низких звуков), lit.flash, harm, jump, foe, quiet, ST, navPt, hint, step/rebase/world (слои оборачивают их, как остальные слои игры).
// Своя рамка F: место строится «вдоль дороги» перед героем, щупальце и обломки живут в местных координатах; машины игры ведут заместители (px),
// машина в руках щупальца: c.held=1 и плавное подтягивание (lerp), бросок — jump() игры, комок — своя дуга. Ошибка слоя выключает только слой.
const TENT=(()=>{
// ===== ВНЕЗАПНЫЕ ЩУПАЛЬЦА (скилл sudden-tentacles, код скилла как есть) поверх игры. Свой слой, своя рамка F. =====
@HEAD@
@TENTACLE@
const SN=(()=>{@SNDEV@
return EV})();
@PLACES@
try{for(const k of["snowBurst","steamBurst","steamJet","waterJet","earthBurst","sparkBurst"])if(typeof RECIPES!=="undefined"&&RECIPES[k]&&!fx.recipes[k])fx.recipes[k]=RECIPES[k]}catch(e){}
// ---- звуки мест: в общий банк игры, только низкие, фразы не повторяются подряд ----
for(const k in SN){const e=SN[k],al=(e.alts||[e.hit]).map(a=>a.map(y=>({...y,lp:Math.min(1500,Array.isArray(y.lp)?y.lp[0]:y.lp||1500)})));SOUNDS["t_"+k]={gate:e.gate||.12,hit:al[0],alts:al}}
const gameScene=scene,F=new T.Group;F.name="tentF";gameScene.add(F);F.visible=false;
const AW={t:0,enemies:[],dialog:false};let placeOwn=[];
const keepS=x=>x;AW.keep=x=>(placeOwn.push(x),x);
const FU={uFP:{value:V(0,3,0)},uFC:{value:V(0,0,0)}};AW.FU=FU;
@HELPERS@
const GU={uT:{value:0},uFP:FU.uFP,uFC:FU.uFC,uHP:{value:V(0,-99,0)},uRiver:{value:0},uBridge:{value:0},uTunnel:{value:0},uEarth:{value:new T.Vector4(0,0,0,0)},uBulge:{value:new T.Vector4(0,0,1,0)}};AW.GU=GU;
const uFi={value:new T.Matrix4};
const groundMat=new T.ShaderMaterial({uniforms:T.UniformsUtils.merge([T.UniformsLib.fog,{}]),fog:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,
 vertexShader:`uniform vec4 uBulge;uniform mat4 uFi;varying vec3 vW,vL;\n#include <fog_pars_vertex>\nvoid main(){vec4 w=modelMatrix*vec4(position,1.);vL=(uFi*w).xyz;vec2 d=vL.xz-uBulge.xy;w.y+=uBulge.w*exp(-dot(d,d)/(uBulge.z*uBulge.z))*(.75+.25*sin(vL.x*3.1+vL.z*2.3));vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
 fragmentShader:`precision highp float;uniform vec3 uFP,uFC;uniform vec4 uBulge;varying vec3 vW,vL;\n#include <fog_pars_fragment>\n${GN}
void main(){vec2 p=vL.xz;float g=fb(p*1.7);vec3 c=mix(vec3(.05,.055,.06),vec3(.085,.085,.09),g);
 float crack=smoothstep(.03,.0,abs(fb(p*.35)-.5))*.6;c*=1.-crack;
 vec3 L=uFP-vW;float dd=dot(L,L);vec3 l=L*inversesqrt(dd+.01);c+=c*uFC*max(l.y,.1)*7./(1.+dd*.05);
 float a=1.-smoothstep(uBulge.z*.8,uBulge.z*2.4,length(p-uBulge.xy));a*=smoothstep(.0,.05,uBulge.w);
 gl_FragColor=vec4(c,a);\n#include <fog_fragment>\n#include <colorspace_fragment>\n}`});
Object.assign(groundMat.uniforms,GU,{uFi:uFi});AW.groundMat=groundMat;
AW.ravine={visible:false};AW.snowU={uOn:{value:1},uT:{value:0},uC:{value:V()}};
AW.pg=new T.Group;F.add(AW.pg);
// ---- рамка: местное «вдоль дороги» ↔ мир игры ----
let h0=0;const qF=new T.Quaternion,qFi=new T.Quaternion,tv=V(),tv2=V();
const toW=(p,o=V())=>o.copy(p).applyQuaternion(qF).add(F.position);
const toL=(x,y,z,o=V())=>o.set(x,y,z).sub(F.position).applyQuaternion(qFi);
const rotW=d=>d?d.clone().applyQuaternion(qF):d;
AW.cam={position:V()};
// ---- эффекты и звук: Кузница эффектов игры, банк низких звуков игры ----
const FB={snowBurst:"snowPuff",steamBurst:"dustWave",steamJet:"dustWave",waterJet:"splashSmall",earthBurst:"stoneChips",sparkBurst:"shockSpark",woodBurst:"stoneChips",glassBurst:"stoneChips",waterBlast:"splashSmall",iceCrack:"stoneChips",roadCollapse:"stoneChips",fuelTank:"explosion"};
const rec=n=>fx.recipes[n]?n:fx.recipes[FB[n]]?FB[n]:"dustWave";
const op=o=>{if(!o)return o;const r={...o};if(o.normal)r.normal=rotW(o.normal);if(o.dir)r.dir=rotW(o.dir);if(o.to)r.to=toW(o.to);return r};
AW.fx={play:(n,p,o)=>{try{return fx.play(rec(n),toW(p),op(o))}catch(e){}},start:(n,f,o)=>{if(!fx.recipes[n])return{stop(){}};try{const w=typeof f==="function"?()=>{const q=f();return q?toW(q):null}:toW(f);return fx.start(n,typeof w==="function"?w:()=>w,op(o))}catch(e){return{stop(){}}}},timeScale:1};
AW.snd={play:(n,p,v)=>{const k=SOUNDS["t_"+n]?"t_"+n:SOUNDS[n]?n:null;if(k)snd.play(k,p?toW(p):null,{power:Math.min(1.6,v||1)})}};
AW.glitch=a=>{S.glitch=Math.max(S.glitch||0,a)};
AW.flash=(p,c,k)=>{try{lit.flash(toW(p),"#"+new T.Color(c).getHexString(),Math.min(4,k),1.1)}catch(e){}};
// ---- машины игры: заместители в местной рамке ----
const PX=new Map;
function px(c){let p=PX.get(c);if(!p){const g=new T.Object3D;F.add(g);p={g:g,real:c,dent:{value:0},mode:"drive",hold:{p:V(),q:new T.Quaternion},v:V(),w:V(),speed:0,speedT:12,alive:!c.dead,hp:4,crushK:0,rec:0};PX.set(c,p)}return p}
function sync(p){const c=p.real;if(!c)return;if(p.mode!=="held"&&p.mode!=="lump"){toL(c.x,c.y,c.z,p.g.position);p.g.rotation.set(0,c.h-h0,0)}p.speed=Math.hypot(c.vx,c.vz);p.alive=!c.dead&&!p.lump}
AW.toLump=car=>{car.lump=true;car.alive=false;const c=car.real;if(c&&!c.dead)harm(c,9999,me,"metal")};
AW.fly=(car,v,w)=>{const c=car.real;car.v.copy(v);car.w.copy(w);if(!c){car.mode="drive";return}c.held=0;
 if(car.lump){car.mode="lump";c.held=1;return}
 const p=car.g.position,T0=(v.y+Math.sqrt(v.y*v.y+19.6*Math.max(0,p.y)))/9.8,L=tv2.copy(p).addScaledVector(v,T0).setY(0),Wp=toW(L);
 jump(c,Wp.x,Wp.z,W.height(Wp.x,Wp.z));car.mode="gfly";car.ft=0;if(c.me)harm(c,9,null,"metal")};
AW.spawnEnemy=(p,held)=>{let c=null;try{c=foe({dist:30})}catch(e){}const q=c?px(c):{g:new T.Object3D,real:null,dent:{value:0},mode:"drive",hold:{p:V(),q:new T.Quaternion},v:V(),w:V(),speed:0,alive:true,crushK:0};if(!c)F.add(q.g);
 if(c){const Wp=toW(p);c.x=Wp.x;c.z=Wp.z;c.y=Wp.y;c.held=held?1:0}q.g.position.copy(p);if(held){q.mode="held";q.hold.p.copy(p)}return q};
AW.killEnemy=e=>{if(e.real&&!e.real.dead)harm(e.real,9999,me,"fire")};
AW.launch=(o,v)=>{AW.unbody(o);AW.body(o,v,V(Math.random()*6-3,Math.random()*3,Math.random()*6-3),{hh:.6,onLand:(ob,vy)=>vy>4&&AW.explode(ob.position.clone(),ob)})};
AW.catchItem=o=>AW.unbody(o);
AW.throwItem=(o,to,time,target)=>{const p=o.position,v=V((to.x-p.x)/time,0,(to.z-p.z)/time);v.y=(to.y-p.y)/time+4.9*time;const b=AW.body(o,v,V(6,2,4),{hh:.6,onLand:ob=>AW.explode(ob.position.clone(),ob,target)});b.target=target};
AW.explode=(p,item,target)=>{if(item){item.visible=false;AW.unbody(item)}AW.fx.play("fuelTank",p,{scale:1.1});AW.burst(p,18,{size:[.12,.4],speed:[4,10],up:[2,6],colors:[0x8e1a12,0x6a120c,0x2a2420],shape:[1,.1,.7]});AW.snd.play("boom",p,1.2);AW.flash(p.clone().add(V(0,1,0)),0xff7a2a,5);AW.glitch(.8);
 const hp=AW.hero.g.position;if((target===AW.hero||hp.distanceTo(p)<4.5)&&AW.hero.mode!=="held"){harm(me,14,null,"fire");AW.hero.dent.value=Math.min(.16,AW.hero.dent.value+.04)}
 for(const e of AW.enemies)if(e.alive&&(e===target||e.g.position.distanceTo(p)<4.5))AW.killEnemy(e,p)};
// ---- режиссёр: только иногда, каждый раз новое место, не у станции и не в разговоре ----
const tent=makeTentacle(F,FU);AW.tent=tent;
{const sh=tent.mesh.material;sh.vertexShader=sh.vertexShader.replace("vN=dir;vW=W;","vN=mat3(modelMatrix)*dir;vW=(modelMatrix*vec4(W,1.)).xyz;").replace("viewMatrix*vec4(W,1.)","viewMatrix*(modelMatrix*vec4(W,1.))")}
const R0=RNG((Date.now()&0xffff)+7);let run=null,attack=null,cd=45+R0()*30,last=[],hits=0,nw=0,seenShot=new WeakSet,seed=(Date.now()%9973)+1;
let TT=0;const ok=()=>TT?!!me&&!me.dead:S.started&&!S.auto&&!S.over&&!S.paused&&me&&!me.dead&&!me.held&&!me.fly&&!quiet()&&!(ST&&ST.busy)&&!(typeof tk!=="undefined"&&tk&&tk.live)&&!nearStation();
function nearStation(){try{const n=navPt();if(!n)return false;const d=Math.hypot(n[0]-(me.x+W.ox),n[1]-(me.z+W.oz));return d<45&&ST&&Math.hypot(ST.x-n[0],ST.z-n[1])<3}catch(e){return false}}
AW.canAttack=()=>ok();
function clearPlace(){if(attack&&!attack.done&&AW.hero&&AW.hero.mode==="held"){me.held=0}
 for(const [c,p] of PX){if(c.grp&&p.lump)c.grp.scale.set(.55,.4,.5);if(p.g.parent)p.g.parent.remove(p.g);if(c.held&&p.mode!=="drive")c.held=0}PX.clear();
 AW.pg.traverse(o=>{if(o.isMesh&&o.geometry&&!Object.values(AW.geo).includes(o.geometry))o.geometry.dispose&&o.geometry.dispose()});for(const x of placeOwn)try{x.dispose()}catch(e){}placeOwn=[];
 F.remove(AW.pg);AW.pg=new T.Group;F.add(AW.pg);bodies.length=0;chunks.list.length=0;shards.list.length=0;chunks.im.count=0;shards.im.count=0;tent.mesh.visible=false;
 for(const k of["uRiver","uBridge","uTunnel"])GU[k].value=0;GU.uEarth.value.set(0,0,0,0);GU.uBulge.value.set(0,0,1,0);F.visible=false;run=null;attack=null;AW.attack=null}
function frameAt(x,z,h){F.position.set(x,W.height(x,z),z);h0=h;F.rotation.set(0,h+Math.PI,0);F.updateMatrixWorld(true);qF.copy(F.quaternion);qFi.copy(qF).invert();uFi.value.copy(F.matrixWorld).invert()}
function start(pi,side,kind){clearPlace();const R=RNG(seed=seed*7919+13|0);const h=me.h,d=58,x=me.x+Math.sin(h)*d,z=me.z+Math.cos(h)*d;frameAt(x,z,h);
 if(pi==null){let k=0;do{pi=R()*PLACES.length|0}while(last.includes(pi)&&++k<40)}last.push(pi);if(last.length>3)last.shift();
 AW.hero=px(me);sync(AW.hero);refresh();const PL=PLACES[pi],P=PL.build(AW,R);P.R=R;F.visible=true;
 run={pi:pi,P:P,R:R,side:side||(R()<.3?"ally":"enemy"),kind:kind,started:false,t:0,lamp:P.lamp||V(P.root.x>0?5:-5,6.2,P.root.z)};return run}
function refresh(){AW.enemies.length=0;for(const c of cars){if(c.me)continue;const p=PX.get(c);if(p&&p.mode!=="drive"){AW.enemies.push(p);continue}if(c.dead)continue;if(Math.hypot(c.x-F.position.x,c.z-F.position.z)<60)AW.enemies.push(px(c))}}
function trigger(){const P=run.P,PL=PLACES[run.pi],R=run.R;let kind=run.kind;
 if(!kind){if(run.side==="ally")kind=P.item?(R()<.5?"air":"throwEnemy"):"crush";else kind=P.item?["air","throwHero","grab"][R()*3|0]:(R()<.62?"grab":"eject")}
 AW.pg.updateMatrixWorld(true);PL.burst(AW,P,R);AW.snd.play(PL.id,P.root,1.2);AW.flash(P.root.clone().add(V(0,1.5,0)),0xff9a50,3.5);AW.glitch(.55);
 attack=createAttack(AW,P,run.side,kind,R);run.started=true;run.kind=kind;AW.attack=attack;hits=0;
 if(attack.victim===AW.hero&&typeof hint==="function")hint("tgrab","Щупальце держит машину","Стреляйте по нему или жмите нитро, чтобы вырваться");
 if(run.side==="ally"&&typeof hint==="function")hint("tally","Щупальце на вашей стороне","Оно хватает тварей и бросает их в других")}
function stepHeld(p,dt,t){const c=p.real;if(!c)return;
 if(p.mode==="held"){c.held=1;const Wp=toW(p.hold.p,tv),k=1-Math.exp(-dt*9);c.x+=(Wp.x-c.x)*k;c.z+=(Wp.z-c.z)*k;c.y+=(Wp.y-c.y)*k;c.vx=c.vz=c.vy=0;c.air=.5;c.pit=Math.sin(t*2.3)*.22;c.rol=Math.cos(t*1.9)*.25;toL(c.x,c.y,c.z,p.g.position);p.g.rotation.set(Math.sin(t*2.3)*.22,c.h-h0+Math.sin(t*1.3)*.3,Math.cos(t*1.9)*.25)}
 else if(p.mode==="lump"){c.held=1;p.v.y-=9.8*dt;p.g.position.addScaledVector(p.v,dt);p.g.rotation.x+=p.w.x*dt;p.g.rotation.z+=p.w.z*dt;const Wp=toW(p.g.position,tv);c.x=Wp.x;c.y=Wp.y;c.z=Wp.z;c.pit=p.g.rotation.x;c.rol=p.g.rotation.z;
  if(p.target&&p.target.real&&!p.target.real.dead){const o=p.target.real;if(Math.hypot(o.x-c.x,o.z-c.z)<3&&Math.abs(o.y-c.y)<3){harm(o,9999,me,"metal");AW.snd.play("crunch",p.g.position,1);AW.fx.play("armorChunks",p.g.position,{normal:V(0,1,0),scale:1.2});p.target=null}}
  const gy=W.height(c.x,c.z);if(c.y<gy+.4&&p.v.y<0){c.y=gy+.4;toL(c.x,c.y,c.z,p.g.position);AW.snd.play("land",p.g.position,1);AW.fx.play("dustWave",p.g.position,{scale:.6});if(p.v.y<-3){p.v.y*=-.3;p.v.x*=.5;p.v.z*=.5}else{p.mode="rest";c.held=0;c.vx=c.vz=0}}}
 else if(p.mode==="gfly"){p.ft+=dt;if(!c.fly||p.ft>4){p.mode="drive";c.held=0}}
 if(p.crushK>0&&c.grp){const k=p.crushK;c.grp.scale.set(1-.45*k,1-.6*k,1-.5*k)}}
function step(dt){AW.t+=dt;GU.uT.value+=dt;
 if(!run){if(!ok()){cd=Math.max(cd,8);return}cd-=dt;if(cd>0||Math.hypot(me.vx,me.vz)<4)return;start(null);return}
 run.t+=dt;sync(AW.hero);for(const e of AW.enemies)sync(e);if(!run.started)refresh();
 toL(cam.position.x,cam.position.y,cam.position.z,AW.cam.position);
 const hp=AW.hero.g.position,dist=Math.hypot(hp.x,hp.z);
 FU.uFP.value.copy(toW(run.lamp,tv));FU.uFC.value.set(1,.62,.3).multiplyScalar(1.15+.06*Math.sin(AW.t*13));
 if(!run.started){if(!ok()||dist>95||run.t>45){clearPlace();cd=20+R0()*25;return}if(hp.z<run.P.trig&&Math.abs(hp.x)<16)trigger()}
 if(attack&&!attack.done){
  if(attack.victim===AW.hero&&(attack.ph==="wrap"||attack.ph==="lift")){for(const s of shots)if(s.c===me&&!seenShot.has(s)){seenShot.add(s);const q=attack.hit(attack.coilPoint().clone());AW.fx.play(run.side==="ally"?"greenBlood":"redBlood",q,{normal:V(0,1,0),scale:.55})}
   if(input.nitro&&!nw&&S.nitro>.1){S.nitro=Math.max(0,S.nitro-.3);attack.free("nitro")}}
  else for(const s of shots)if(s.c===me)seenShot.add(s);
  nw=input.nitro;attack.update(dt);if(attack.victim&&attack.victim.mode==="held"&&attack.victim===AW.hero&&attack.nextSq&&Math.random()<dt*.8)harm(me,2.5,null,"metal")}
 for(const [c,p] of PX)stepHeld(p,dt,AW.t);
 if(run.P.tick)run.P.tick(dt,AW.t,run.P);stepBodies(dt);stepPool(chunks,dt);stepPool(shards,dt);
 if(run.started&&(!attack||attack.done)){run.after=(run.after||0)+dt;if(dist>90||run.after>25){clearPlace();cd=50+R0()*45}}}
return{step:step,shift:(x,z)=>{F.position.x-=x;F.position.z-=z;F.updateMatrixWorld(true);uFi.value.copy(F.matrixWorld).invert()},clear:()=>{try{clearPlace()}catch(e){}cd=Math.max(cd,40)},
 force:(pi,side,kind)=>{start(pi,side,kind);return run},trigger:()=>run&&!run.started&&trigger(),get run(){return run},get attack(){return attack},AW:AW,PLACES:PLACES,F:F,get cd(){return cd},set cd(v){cd=v},ok:ok,set test(v){TT=v}}})();window.__TENT=TENT;{const s6=step;step=function(raw){s6(raw);if(TENT.off)return;try{TENT.step(raw*fx.timeScale)}catch(e){TENT.off=1;console.warn("TENT",e);try{TENT.clear()}catch(e2){}}}}{const r6=rebase;rebase=function(x,z){r6(x,z);TENT.shift(x,z)}}{const w6=world;world=function(){TENT.clear();return w6.apply(this,arguments)}}
