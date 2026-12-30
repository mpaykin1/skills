// ===== экран: значки, меню ☰, касания, звук, показ, цикл, возврат после потери видеокарты =====
const IC={contour:'<path d="M6 15c-3-6 2-11 7-10s8 7 4 11-9 4-11-1z"/>',ridge:'<path d="M3 18c3-10 15-10 18 0"/><path d="M3 18h18" opacity=".35"/>',valley:'<path d="M3 6c3 10 15 10 18 0"/><path d="M3 6h18" opacity=".35"/>',
  foldV:'<path d="M3 7l6 10 6-10 6 10"/>',foldM:'<path d="M3 17l6-10 6 10 6-10"/>',bend:'<path d="M4 19c1-9 4-14 8-14s7 5 8 14"/><path d="M12 5v4" opacity=".5"/>',
  vol:'<circle cx="12" cy="11" r="7"/><path d="M12 18l-1 3h2z"/>',sheet:'<path d="M5 19C5 10 11 5 19 5c0 8-5 14-14 14z"/><path d="M5 19L14 10"/>',orbit:'<path d="M20 12a8 8 0 1 1-3-6.2"/><path d="M20 4v5h-5"/>',
  undo:'<path d="M9 6L4 11l5 5"/><path d="M4 11h10a6 6 0 0 1 0 12h-3"/>',image:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.5"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',close:'<path d="M6 6l12 12M18 6L6 18"/>',glb:'<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
  obj:'<path d="M12 3v12M7 10l5 5 5-5"/><path d="M4 19h16"/>',pillow:'<path d="M5 8c4-3 10-3 14 0 2 3 2 7 0 9-4 3-10 3-14 0-2-2-2-6 0-9z"/><path d="M8 12c2 2 6 2 8 0"/>',
  finger:'<path d="M9 11V5a1.5 1.5 0 0 1 3 0v6"/><path d="M12 10V9a1.5 1.5 0 0 1 3 0v2a1.5 1.5 0 0 1 3 0v4c0 4-3 6-6 6s-5-2-6-5l-2-4a1.5 1.5 0 0 1 2.5-1.5L9 14"/>',
  creature:'<circle cx="12" cy="5" r="2.5"/><path d="M12 8v7M8 11l4-2 4 2M9 21l3-6 3 6"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>',
  ba:'<rect x="3" y="6" width="8" height="12" rx="1"/><rect x="13" y="6" width="8" height="12" rx="1"/><path d="M11 12h2"/>',trash:'<path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/>'};
const svg=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+IC[n]+'</svg>';
const $=s=>document.querySelector(s);
function buildUI(){
  const bar=$('#bar'),tools=[['contour','contour'],['ridge','ridge'],['valley','valley'],['fold','foldV'],['bend','bend'],['kind','vol'],['orbit','orbit'],['image','image'],['undo','undo']];
  for(const[t,ic]of tools){const b=document.createElement('button');b.dataset.t=t;b.innerHTML=svg(ic);bar.appendChild(b);b.addEventListener('click',e=>{e.stopPropagation();press(t,b);});}
  $('#mbtn').innerHTML=svg('menu');$('#mbtn').addEventListener('click',e=>{e.stopPropagation();toggleMenu();});
  const items=[['glb','Сохранить модель (GLB и OBJ в ZIP)',saveModel],['obj','Сохранить для 3D-печати (STL)',saveSTL],
    ['image','Загрузить рисунок',()=>$('#file').click()],['pillow','Пример: подушка по рисунку',()=>loadURL(ASSET_SAMPLE)],['creature','Пример: существо (маленький рисунок)',()=>ASSET_CREATURE&&loadURL(ASSET_CREATURE)],
    ['finger','Пример: рисую пальцем',()=>{clearAll();startDemo();}],['ba','Доводчик рисунка: было / стало',showBA],['help','Как рисовать',showHelp],['trash','Очистить всё',()=>{clearAll();S.glitch=.4;}]];
  const m=$('#menu');for(const[ic,txt,fn]of items){const b=document.createElement('button');b.innerHTML=svg(ic)+'<span>'+txt+'</span>';b.addEventListener('click',e=>{e.stopPropagation();toggleMenu(false);fn();});m.appendChild(b);}
  $('#sheet').addEventListener('click',()=>{$('#sheet').classList.remove('on');});
  $('#file').addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;const u=URL.createObjectURL(f);loadURL(u);e.target.value='';});
  refreshBar();}
function press(t,b){sndUnlock();S.idle=0;
  if(t==='undo'){undo();return;}if(t==='image'){$('#file').click();return;}
  if(t==='kind'){S.sheet=!S.sheet;refreshBar();return;}
  if(t==='fold'&&S.tool==='fold'){S.foldSign*=-1;}S.tool=t;refreshBar();}
function refreshBar(){for(const b of document.querySelectorAll('#bar button')){const t=b.dataset.t;b.classList.toggle('on',t===S.tool);if(t==='fold')b.innerHTML=svg(S.foldSign>0?'foldM':'foldV');if(t==='kind'){b.innerHTML=svg(S.sheet?'sheet':'vol');b.classList.toggle('alt',S.sheet);}}}
function toggleMenu(v){const m=$('#menu');m.classList.toggle('on',v===undefined?!m.classList.contains('on'):v);}
function showSheet(html){const s=$('#sheet');s.innerHTML='<div class="card">'+html+'</div>';s.classList.add('on');}
function showHelp(){showSheet('<h3>Пальцем</h3><p>'+svg('contour')+' обведи форму, она надуется.<br>'+svg('ridge')+' штрих по форме — выпуклость, '+svg('valley')+' — впадина.<br>'+svg('foldV')+' складка (нажми ещё раз — гребень).<br>'+svg('bend')+' лист гнётся вокруг линии.<br>'+svg('vol')+' объём или '+svg('sheet')+' тонкий лист.<br>Новый контур поверх формы приклеивается к ней. Два пальца — повернуть и приблизить.</p><h3>По рисунку</h3><img src="'+ASSET_GUIDE+'" alt="">');}
function showBA(){const r=finisherShots();if(!r){showSheet('<p>Сначала загрузите рисунок '+svg('image')+'</p>');return;}showSheet('<h3>Было → стало</h3><div class="ba"></div><p>Лист выровнен, контур замкнут и жирный, сетка достроена по форме (бирюзовые линии).</p>');const d=$('#sheet .ba');d.appendChild(r.before);d.appendChild(r.after);}
// ---------- касания: один палец — инструмент, два — поворот и приближение; экран не ездит ----------
const ptr=new Map();let orbitDrag=false,lastPinch=0,lastMid=null;
function onDown(e){if(e.target.closest('#ui'))return;e.preventDefault();sndUnlock();toggleMenu(false);stopDemo();S.idle=0;ptr.set(e.pointerId,[e.clientX,e.clientY]);try{stage.setPointerCapture(e.pointerId);}catch(_){}
  if(ptr.size===2){endStroke(true);orbitDrag=false;const p=[...ptr.values()];lastPinch=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]);lastMid=[(p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2];return;}
  if(ptr.size>2)return;orbitDrag=e.button>0||S.tool==='orbit'||!beginStroke(e.clientX,e.clientY);}
function onMove(e){if(!ptr.has(e.pointerId))return;e.preventDefault();const old=ptr.get(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);S.idle=0;
  if(ptr.size===2){const p=[...ptr.values()],d=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]),m=[(p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2];
    if(lastPinch>0)S.cam.dist*=Math.pow(lastPinch/Math.max(d,1),1);if(lastMid){S.cam.vy-=(m[0]-lastMid[0])*.12;S.cam.vp+=(m[1]-lastMid[1])*.12;}lastPinch=d;lastMid=m;return;}
  if(orbitDrag){S.cam.vy-=(e.clientX-old[0])*.16;S.cam.vp+=(e.clientY-old[1])*.16;return;}
  const ev=e.getCoalescedEvents?e.getCoalescedEvents():[e];for(const c of ev)addPt(c.clientX,c.clientY);}
function onUp(e){if(!ptr.has(e.pointerId))return;ptr.delete(e.pointerId);if(ptr.size===0){if(!orbitDrag)endStroke(false);orbitDrag=false;lastMid=null;lastPinch=0;}}
function onWheel(e){e.preventDefault();S.cam.dist*=Math.exp(e.deltaY*.0012);S.idle=0;}
// ---------- звук: только низкие, мягкие ----------
let AC=null;function sndUnlock(){try{if(!AC){const C=window.AudioContext||window.webkitAudioContext;if(C)AC=new C();}if(AC&&AC.state!=='running')AC.resume();}catch(_){}}
function sound(f){if(!AC||AC.state!=='running')return;const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain(),n=AC.createBufferSource(),nb=AC.createBuffer(1,AC.sampleRate*.25|0,AC.sampleRate),d=nb.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);n.buffer=nb;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=380;const ng=AC.createGain();ng.gain.value=.07;
  o.type='sine';o.frequency.setValueAtTime(f*1.6,t);o.frequency.exponentialRampToValueAtTime(f*.6,t+.35);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.16,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.5);
  o.connect(g).connect(AC.destination);n.connect(lp).connect(ng).connect(AC.destination);o.start(t);o.stop(t+.55);n.start(t);}
// ---------- показ «пальцем»: подушка, впадина, складка рисуются сами ----------
function startDemo(){const w=innerWidth,h=innerHeight,cx=w*.5,cy=h*.5,rx=Math.min(w*.32,h*.42),ry=rx*.68,sh=[];
  for(let i=0;i<=72;i++){const a=i/72*Math.PI*2,c=Math.cos(a),s=Math.sin(a);sh.push([cx+rx*Math.sign(c)*Math.pow(Math.abs(c),.55),cy+ry*Math.sign(s)*Math.pow(Math.abs(s),.6)]);}
  const val=[];for(let i=0;i<=20;i++){const t=i/20;val.push([cx-rx*.55+rx*1.1*t,cy-ry*.05+Math.sin(t*Math.PI)*ry*.12]);}
  const fold=[];for(let i=0;i<=10;i++){const t=i/10;fold.push([cx+rx*.22+rx*.32*t,cy-ry*.18-ry*.42*t]);}
  S.demo={steps:[{tool:'contour',pts:sh,dur:1.4,wait:.2},{tool:'valley',pts:val,dur:.8,wait:1.1},{tool:'fold',sign:-1,pts:fold,dur:.5,wait:.7}],i:0,t:-.4,started:false,keep:S.tool};}
function stopDemo(){if(!S.demo)return;if(S.demo.started)endStroke(false);S.tool=S.demo.keep;S.demo=null;refreshBar();}
function runDemo(dt){const D=S.demo;if(!D)return;D.t+=dt;const st=D.steps[D.i];if(!st){S.tool=D.keep;S.demo=null;refreshBar();return;}
  if(D.t<st.wait)return;const k=Math.min(1,(D.t-st.wait)/st.dur),n=Math.floor(k*(st.pts.length-1));
  if(!D.started){S.tool=st.tool;if(st.sign)S.foldSign=st.sign;refreshBar();if(!beginStroke(...st.pts[0])){D.i++;D.t=0;return;}D.started=true;D.n=0;}
  while(D.n<n){D.n++;addPt(...st.pts[D.n]);}if(k>=1){endStroke(false);D.started=false;D.i++;D.t=0;}}
function loadURL(u,cb){stopDemo();const im=new Image();im.onload=()=>{if(!R)return;clearAll();if(!buildFromImage(im,u))showSheet('<p>Не нашёл жирный замкнутый контур. Посмотрите '+svg('help')+' «Как рисовать».</p>');else if(cb)cb();};im.src=u;}
// ---------- цикл и возврат картинки ----------
let last=0,lostAt=0,tries=0;
function loop(now){requestAnimationFrame(loop);if(document.hidden){last=now;return;}const dt=Math.min(.05,Math.max(0,(now-last)/1000||.016));last=now;if(!R||R.dead)return;
  try{runDemo(dt);frame(dt);}catch(e){console.error(e);if(R.gl.isContextLost())lost();}}
function makeCanvas(){const c=document.createElement('canvas');c.id='cv';c.addEventListener('webglcontextlost',ev=>{ev.preventDefault();lost();},false);return c;}
function lost(){if(!R||R.dead)return;R.dead=true;lostAt=performance.now();setTimeout(revive,120);}
function revive(){// новый холст и новый рендерер без ожидания «restored»; всё состояние в JS, видеокарта пересчитывает
  const c=makeCanvas();let r=null;try{r=createRenderer(c);}catch(e){console.warn(e);}
  if(!r||r.gl.isContextLost()){tries++;setTimeout(revive,Math.min(600,150*tries));return;}
  tries=0;const old=canvas;old.replaceWith(c);canvas=c;R=r;R.lowQ=1;jobs.length=0;for(const p of S.patches){p.gpu=null;p.solving=0;}for(const im of S.images)im.gpu=null;S.glitch=.8;}
function boot(){stage=$('#stage');canvas=makeCanvas();stage.prepend(canvas);
  ['pointerdown'].forEach(n=>stage.addEventListener(n,onDown,{passive:false}));stage.addEventListener('pointermove',onMove,{passive:false});['pointerup','pointercancel','lostpointercapture'].forEach(n=>stage.addEventListener(n,onUp));
  stage.addEventListener('wheel',onWheel,{passive:false});stage.addEventListener('contextmenu',e=>e.preventDefault());
  for(const n of['gesturestart','gesturechange','touchmove'])document.addEventListener(n,e=>{if(!e.target.closest||!e.target.closest('#sheet'))e.preventDefault();},{passive:false});
  document.addEventListener('dblclick',e=>e.preventDefault(),{passive:false});
  document.addEventListener('visibilitychange',()=>{try{if(AC){document.hidden?AC.suspend():AC.resume();}}catch(_){}});
  buildUI();R=createRenderer(canvas);if(!R){showSheet('<p>Нужен WebGL2.</p>');return;}
  for(const im of S.images)imageGPU(im);startDemo();requestAnimationFrame(loop);
  window.BendSketchForge={state:()=>({patches:S.patches.length,strokes:S.patches.reduce((a,p)=>a+p.strokes.length,0),solving:jobs.length,frames:S.frames,draws:R&&R.G.draws,gen,img:S.images.length,parts:S.fin?S.fin.im.res.parts.length:0,folds:S.fin?S.fin.im.res.folds.length:0}),
    glb:()=>toGLB(),pack:async()=>{const g=toGLB();const z=zip([{name:'bend-sketch.glb',data:g},{name:'bend-sketch.obj',data:new TextEncoder().encode(toOBJ())}]);const a=new Uint8Array(await z.arrayBuffer());let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode.apply(null,a.subarray(i,i+32768));return btoa(s);},stl:()=>toSTL().byteLength,dbgH:(k)=>{const p=S.patches[0];if(k!=null){p.imgK=k;p.d.comb=1;return 1;}const b=bakePatch(p);return Array.from(b.F).map(v=>+v.toFixed(4));},dbg:()=>S.images[0]&&{sp:splitByThickness.dbg,geo:S.images[0].geoParts,np:S.images[0].res.parts.length,p:S.images[0].dbg.slice(0,4),loops:S.images[0].res.loops.map(l=>l.length),thr:S.images[0].thr},obj:()=>toOBJ(),load:loadURL,sample:()=>loadURL(ASSET_SAMPLE),creature:()=>ASSET_CREATURE&&loadURL(ASSET_CREATURE),demo:()=>{clearAll();startDemo();},ba:()=>{const r=finisherShots();return r?[r.before.toDataURL(),r.after.toDataURL()]:null;},
    view:(yaw,pitch,dist)=>{S.cam.yaw=yaw;S.cam.pitch=pitch;if(dist)S.cam.dist=dist;S.view.yaw=yaw;S.view.pitch=pitch;if(dist)S.view.dist=dist;}};}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
