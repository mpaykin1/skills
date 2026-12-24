/* ===== БЕЗ ЧЁРНОГО ЭКРАНА (слой сборки --formy) =====
   Видеокарту отняли (webglcontextlost) — через 0,3 с игра сама собирает новый холст и весь рендерер заново:
   не ждёт webglcontextrestored и не перезагружает страницу. Прогресс сохранён, зерно ночи и место героя те же, бой продолжается.
   Как: вся игра — функция GAME(window, document, …). Каждый запуск — своё «поколение»: его кадры, таймеры, слушатели окна
   и звук работают, только пока поколение живое. Перезапуск = страница из чистой разметки + новое поколение; старое молча гаснет. */
(()=>{const RW=window,RD=document,rRAF=RW.requestAnimationFrame.bind(RW),rST=RW.setTimeout.bind(RW),AC=RW.AudioContext||RW.webkitAudioContext,RL=RW.location;
let gen=0,busy=0;const ctxs=[];
const HTML=(()=>{const b=RD.body.cloneNode(true);b.querySelectorAll('script').forEach(s=>{if(!s.type||/javascript|module/.test(s.type))s.remove()});return b.innerHTML})();
function boot(){const my=++gen,live=()=>my===gen;
 const raf=cb=>rRAF(t=>{if(live())cb(t)}),st=(f,ms,...a)=>rST(()=>{if(live())f(...a)},ms);
 const gate=f=>typeof f==='function'?function(e){if(live())return f.call(this,e)}:f;
 const wrap=(T,extra)=>new Proxy(T,{get(t,k){if(k in extra)return extra[k];const v=Reflect.get(t,k);return typeof v==='function'&&typeof k==='string'&&!/^[A-Z]/.test(k)?v.bind(t):v},set(t,k,v){t[k]=v;return true},has(t,k){return k in t}});
 const GAC=AC&&class extends AC{constructor(...a){super(...a);ctxs.push([my,this])}};
 const L=wrap(RL,{reload:()=>rebuild()});
 const W=wrap(RW,{addEventListener:(t,f,o)=>RW.addEventListener(t,gate(f),o),requestAnimationFrame:raf,setTimeout:st,AudioContext:GAC||AC,webkitAudioContext:GAC||AC,location:L});
 const D=wrap(RD,{addEventListener:(t,f,o)=>RD.addEventListener(t,gate(f),o)});
 const watch=()=>{if(!live())return;const c=RD.getElementById('c');if(!c||c.__wn){rST(watch,200);return}c.__wn=1;c.addEventListener('webglcontextlost',()=>{if(live())rST(rebuild,300)},false)};watch();
 GAME(W,D,raf,st,W.addEventListener,L)}
function rebuild(){if(busy)return;busy=1;let snap=null;
 try{const G=RW.NoirWorld&&RW.NoirWorld.game;if(G){try{G.save()}catch(e){}snap={game:RD.body.classList.contains('game'),seed:G.GND&&String(G.GND.o.seed),p:G.H&&G.H.p.slice()}}}catch(e){}
 for(const c of ctxs)if(c[0]===gen)try{c[1].close()}catch(e){}
 gen++;RD.body.className='';delete RD.body.dataset.ready;RW.__ready=0;RD.body.innerHTML=HTML;RW.__WN_SEED=snap&&snap.seed||0;RW.__WN_REBUILT=(RW.__WN_REBUILT||0)+1;
 boot();const back=()=>{if(!RD.body.dataset.ready){rST(back,100);return}busy=0;try{const G=RW.NoirWorld.game;if(snap&&snap.game){const b=RD.getElementById('game');if(b)b.click()}if(snap&&snap.p&&G.GND&&String(G.GND.o.seed)===snap.seed)G.H.p=snap.p}catch(e){}};back()}
RW.__wnBoot=boot;})();
