// Слой D. БОКОВЫЕ ЗЕРКАЛА и РЕЖИМ «ПРЕЗЕНТАЦИЯ».
// Зеркала: открываются после первой победы. Своей отрисовки сцены у них нет — они берут картинку
// у старого заднего зеркала (192×96, обновляется раз в 3 кадра): левое — левую половину, правое — правую.
// Презентация (в меню ☰): 5 локаций по 15 секунд, играть можно, игрок не умирает, в каждой — свои события.
(function(){
  'use strict';
  // ---------- зеркала на крыльях (как у старых грузовиков) ----------
  const KEY='bc3_mirrors';let open=false;try{open=__pgStore.getItem(KEY)==='1';}catch(e){}
  const housingMat=new THREE.MeshLambertMaterial({color:0x2a231d});
  const mirrors=new THREE.Group();mirrors.name='bc3-side-mirrors';mirrors.userData.tbtNoBatch=true;
  for(const sd of [-1,1]){
    const g=new THREE.Group();g.position.set(sd*.84,1.36,-1.78);g.rotation.y=-sd*.32;
    const arm=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,.22,4),housingMat);arm.rotation.z=sd*.9;arm.position.set(-sd*.08,-.08,0);g.add(arm);
    const box=new THREE.Mesh(new THREE.BoxGeometry(.25,.16,.04),housingMat);g.add(box);
    const geo=new THREE.PlaneGeometry(.22,.13);const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++){const u=uv.getX(i);uv.setX(i,sd<0?u*.46:.54+u*.46);}
    const glass=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:mirrorTarget.texture,color:0x8c8d86}));glass.position.z=.021;g.add(glass);
    for(const o of [arm,box,glass])o.userData.tbtNoBatch=true;
    mirrors.add(g);}
  interior.add(mirrors);mirrors.visible=open;
  BC3.mirrors=mirrors;
  const caption=document.createElement('div');
  caption.style.cssText='position:fixed;left:50%;top:13%;transform:translateX(-50%);z-index:60;pointer-events:none;font:600 15px/1.35 monospace;letter-spacing:.06em;color:#e8d8b8;text-shadow:0 0 6px #000,0 0 2px #000;text-align:center;opacity:0;transition:opacity .9s;white-space:pre;';
  document.body.appendChild(caption);let capT=0;
  function say(t,sec){caption.textContent=t;caption.style.opacity='1';capT=sec||3;}
  BC3.say=say;
  function unlockMirrors(){if(open)return;open=true;mirrors.visible=true;try{__pgStore.setItem(KEY,'1');}catch(e){}say('Открыты боковые зеркала',4);}
  BC3.unlockMirrors=unlockMirrors;
  const sv=showVictory;showVictory=function(){const r=sv.apply(this,arguments);try{unlockMirrors();}catch(e){}return r;};

  // ---------- режим «Презентация» ----------
  const P={on:false,i:-1,t:0,ev:0};BC3.show=P;
  const LOC=[
    {role:'drive',text:'Дождливый лес',ev:t=>{if(t>3&&P.ev<1){P.ev=1;BC3.gateType='web';BC3.wantGate=true;}if(t>8&&P.ev<2){P.ev=2;BC3.stickLeaf('leaf');BC3.stickLeaf('leaf');wipersOn=true;}}},
    {role:'gunner',text:'Осенний лес',ev:t=>{if(t>2&&P.ev<1){P.ev=1;window.__game.spawn('spider');}if(t>7&&P.ev<2){P.ev=2;BC3.scareCrows(0,0,60);}if(t>10&&P.ev<3){P.ev=3;window.__game.spawn('runner');}}},
    {role:'drive',text:'Мёртвый лес',ev:t=>{if(t>2&&P.ev<1){P.ev=1;BC3.wantLake=true;}if(t>6&&P.ev<2){P.ev=2;BC3.gateType='moss';BC3.wantGate=true;}}},
    {role:'gunner',text:'Гарь',ev:t=>{if(t>2&&P.ev<1){P.ev=1;window.__game.spawn('giant');}if(t>9&&P.ev<2){P.ev=2;window.__game.spawn('spider');}}},
    {role:'drive',text:'Снежный лес',ev:t=>{if(t>3&&P.ev<1){P.ev=1;BC3.gateType='web';BC3.wantGate=true;}if(t>8&&P.ev<2){P.ev=2;window.__game.spawn('runner');}}}];
  const SEG=15;
  function switchRole(want){if(mode===want)return;const b=document.getElementById('characterSwitch');if(b)b.click();}
  function startShow(){
    if(!started){const play=document.getElementById('play');if(play&&play.onclick)play.onclick();}
    const m=document.getElementById('menu');if(m&&m.style.display==='flex'&&typeof toggleMenu==='function')toggleMenu();
    P.on=true;P.i=-1;P.t=0;P.prevMirrors=mirrors.visible;mirrors.visible=true;nextLoc();}
  function nextLoc(){P.i++;P.ev=0;P.t=0;
    if(P.i>=LOC.length){P.on=false;BC3.biomeForce=null;mirrors.visible=open||P.prevMirrors;say('Презентация окончена\nдальше — обычная дорога',4);return;}
    const L=LOC[P.i];BC3.biomeForce=P.i;setTimeout(()=>switchRole(L.role),400);say('Презентация · '+(P.i+1)+'/'+LOC.length+'\n'+L.text,3.5);}
  BC3.startShow=startShow;
  // кнопка — только в меню ☰ (чистый экран)
  const row=document.querySelector('#menu .row');
  if(row){const b=document.createElement('button');b.id='bc3ShowBtn';b.textContent='Презентация';b.onclick=()=>startShow();row.appendChild(b);
    const h=document.createElement('p');h.style.cssText='font-size:12px;opacity:.75;margin-top:6px';h.textContent='Презентация — пять лесов по 15 секунд, играть можно, умереть нельзя.';row.after(h);}
  const prevAfter=BC3.after;
  BC3.after=function(dt){if(prevAfter)prevAfter(dt);
    if(capT>0){capT-=dt;if(capT<=0)caption.style.opacity='0';}
    if(!P.on||paused)return;
    P.t+=dt;if(hp<3)hp=3;if(over)return;
    try{LOC[P.i].ev(P.t);}catch(e){}
    if(P.t>=(BC3.showSeg||SEG))nextLoc();};
})();
