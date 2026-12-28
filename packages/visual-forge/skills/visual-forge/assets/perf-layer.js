/* Bullet car · слой скорости и надёжности (поверх игры, код игры не переписан):
   1) БЕЗ ЗАВИСАНИЙ: шейдеры собираются в фоне (KHR_parallel_shader_compile); предмет появляется, когда шейдер готов,
      а не замораживает кадр. Без расширения — не больше 1 нового шейдера за кадр.
      Но кадр никогда не остаётся пустым: если в прошлом кадре пропущено больше предметов, чем нарисовано
      (старт игры, новая сцена), следующий кадр собирает все шейдеры сразу — одна заминка вместо чёрного экрана.
   2) БЕЗ ЧЁРНОГО ЭКРАНА: при потере видеокарты через 0,4 с игра сама ставит новый холст и новый рендерер
      (без перезагрузки и без ожидания «restored»). Игра держит ссылку на прокси, поэтому ничего в ней менять не нужно. */
(function(){
if(!window.THREE||THREE.__bcGate)return;THREE.__bcGate=true;
const R=THREE.WebGLRenderer,SKIP={bcSkip:1};window.__bcProgSkip=SKIP;
let fid=0;(function tick(){fid++;requestAnimationFrame(tick)})();
const stat={pending:0,skipped:0,ready:0,ext:false,rebuilt:0};window.__bcProgStat=stat;
const hooks=THREE.__bcRendererHooks=THREE.__bcRendererHooks||[];
function install(r){
 const gl=r.getContext(),ext=gl.getExtension('KHR_parallel_shader_compile');stat.ext=!!ext;
 let frame=-1,used=0,drawn=0,skip=0,starving=true;
 const roll=()=>{if(frame!==fid){starving=skip>0&&skip*2>drawn;frame=fid;used=0;drawn=0;skip=0;}};
 r.__bcGate=h=>{
  if(h.__bcOk)return false;roll();
  if(starving||window.__bcCompiling){h.__bcOk=true;stat.ready++;stat.forced=(stat.forced||0)+1;return false} // never an empty frame
  if(ext){if(gl.getProgramParameter(h.program,0x91B1)){h.__bcOk=true;stat.ready++;return false}stat.pending++;return true}
  const limit=window.__bcGateBudget||1;
  if(used<limit){used++;h.__bcOk=true;stat.ready++;return false}stat.pending++;return true;
 };
 window.__bcProgGate=h=>window.__bcActiveRenderer&&window.__bcActiveRenderer.__bcGate?window.__bcActiveRenderer.__bcGate(h):false;
 const draw=r.renderBufferDirect;
 r.renderBufferDirect=function(){roll();try{const v=draw.apply(this,arguments);drawn++;return v}catch(e){if(e!==SKIP)throw e;stat.skipped++;skip++}};
 const render=r.render;r.render=function(){window.__bcActiveRenderer=r;return render.apply(this,arguments)};
 r.bcPrecompile=(scene,camera)=>{window.__bcActiveRenderer=r;window.__bcCompiling=true;try{r.compile(scene,camera)}catch(e){if(e!==SKIP)console.warn(e)}finally{window.__bcCompiling=false}};
 for(const h of hooks)try{h(r)}catch(e){console.warn(e)}
 window.__bcActiveRenderer=r;
}
function copyState(a,b){
 for(const k of ['autoClear','autoClearColor','autoClearDepth','autoClearStencil','sortObjects','outputEncoding','toneMapping','toneMappingExposure','physicallyCorrectLights','localClippingEnabled','gammaFactor'])if(k in a)b[k]=a[k];
 if(a.clippingPlanes)b.clippingPlanes=a.clippingPlanes;
 b.shadowMap.enabled=a.shadowMap.enabled;b.shadowMap.type=a.shadowMap.type;b.shadowMap.autoUpdate=a.shadowMap.autoUpdate;b.debug.checkShaderErrors=a.debug.checkShaderErrors;
 const c=new THREE.Color();a.getClearColor(c);b.setClearColor(c,a.getClearAlpha());
 b.setPixelRatio(a.getPixelRatio());const s=new THREE.Vector2();a.getSize(s);b.setSize(s.x,s.y,false);
}
function W(o){
 o=Object.assign({},o||{});const opts=o;let cur=new R(o);install(cur);
 const shadow=new Map(),tramp=new Map();
 const proxy=new Proxy(cur,{
  get(t,k){if(shadow.has(k))return shadow.get(k);const v=cur[k];if(typeof v!=='function')return v;
   let f=tramp.get(k);if(!f){f=function(){return cur[k].apply(cur,arguments)};tramp.set(k,f);}return f;},
  set(t,k,v){if(typeof v==='function'&&typeof cur[k]==='function'){shadow.set(k,v);return true}cur[k]=v;return true},
  has(t,k){return k in cur}
 });
 // ---- context loss: rebuild on a fresh canvas
 let timer=0;
 function watch(canvas){canvas.addEventListener('webglcontextlost',()=>{clearTimeout(timer);timer=setTimeout(rebuild,400)},false);}
 function rebuild(){try{
  if(!cur.getContext().isContextLost())return;
  const old=cur.domElement,nc=document.createElement('canvas');nc.className=old.className;
  nc.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;display:block;pointer-events:none;image-rendering:pixelated;image-rendering:crisp-edges';
  old.style.opacity='0';old.parentNode.insertBefore(nc,old.nextSibling);
  const next=new R(Object.assign({},opts,{canvas:nc}));copyState(cur,next);install(next);
  const prev=cur;cur=next;stat.rebuilt++;watch(nc);
  // первые 2 с после замены шейдеры собираются пачками, чтобы картинка вернулась быстрее
  window.__bcGateBudget=4;setTimeout(()=>{window.__bcGateBudget=1},2000);
  try{prev.dispose()}catch(e){}
  window.dispatchEvent(new Event('resize'));
 }catch(e){console.warn('Bullet Car: renderer rebuild',e)}}
 watch(cur.domElement);
 window.__bcRenderer=proxy;
 return proxy;
}
W.prototype=R.prototype;Object.setPrototypeOf(W,R);THREE.WebGLRenderer=W;
})();
