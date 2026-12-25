// Portable local HTML entrypoint. No outer iframe; the chosen game starts in the top document.
// A real readiness handshake or a visible diagnostic is mandatory. Does not claim iOS device proof.
(function(){
'use strict';var MENU='meta-menu',active=false;
var data=JSON.parse(document.getElementById('manifest').textContent);
function decode(key){var node=document.getElementById('payload-'+key);if(!node||!window.fflate)throw Error('Не удалось прочитать встроенный архив');var s=atob(node.textContent.trim()),a=new Uint8Array(s.length);for(var i=0;i<s.length;i++)a[i]=s.charCodeAt(i);var raw=window.fflate.gunzipSync(a);if(raw.length!==data[key].bytes)throw Error('Размер встроенного файла не совпадает');return window.fflate.strFromU8(raw)}
function esc(s){return String(s).replace(/[&<>"']/g,function(x){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[x]})}
function message(s){var n=document.getElementById('launch-status');if(n)n.textContent=s}
function showError(e){active=false;message('Не удалось запустить: '+String(e&&e.message||e)+'. Попробуй повторно открыть файл.')}
function directScene(raw,index){var match=raw.match(/<script type="application\/json" id="payload">([\s\S]*?)<\/script>/);if(!match)throw Error('Нет данных зимней сцены');var d=JSON.parse(match[1]),decodeToken=function(x){return x.replace(/[\uE000-\uE1FF]/g,function(k){return d.tokenDictionary[k.charCodeAt(0)-0xE000]})};d.vendor=decodeToken(d.vendor);d.commonCode=decodeToken(d.commonCode);d.codeBlocks=d.codeBlocks.map(decodeToken);d.scenes.forEach(function(s){s.code=s.code.map(function(x){return typeof x==='number'?d.codeBlocks[x]:decodeToken(x)}).join('')+d.commonCode});var sc=d.scenes[index]||d.scenes[0];return sc.head+'<script>window.__UNIFIED_HEAD='+JSON.stringify(d.head)+';window.__UNIFIED_HEAD_LOW='+JSON.stringify(d.headLow)+';window.__filmSceneIndex='+index+';window.__mapDonorOnly=false;<\/script><script>'+d.vendor+'<\/script>'+sc.middle+'<script>'+sc.code+'<\/script>'+sc.tail}
function bootGuard(mode){
 return '<style>#meta-local-guard{position:fixed;z-index:2147483646;left:8px;right:8px;top:calc(env(safe-area-inset-top,0px) + 6px);padding:10px;border:1px solid #63778b;background:#172533f5;color:#e9e8d9;border-radius:9px;text-align:center;font:14px system-ui;pointer-events:none}#meta-local-back{position:fixed;z-index:2147483647;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 54px);border:1px solid #8293a4;border-radius:8px;background:#1e2d3cde;color:#f5e8d3;font:12px system-ui;padding:7px 9px;touch-action:manipulation;cursor:pointer}#meta-local-fallback{position:fixed;z-index:2147483646;left:8px;right:8px;top:64px;text-align:center;background:#172533f5;color:#e9e8d9;padding:9px;border-radius:9px;font:13px system-ui}#meta-local-fallback button{background:#34485a;color:#fff;border:1px solid #7b8d9e;padding:7px;margin:3px;border-radius:6px}</style><div id="meta-local-guard">Загрузка '+esc(mode==='krieger'?'KRIEGER':'Winter Night')+'…</div><button id="meta-local-back" type="button">← Меню</button><div id="meta-local-fallback" hidden></div><script>('+guard.toString()+')('+JSON.stringify(mode)+');<\/script>';
}
function guard(mode){
 var ready=false,guardEl=document.getElementById('meta-local-guard'),fallback=document.getElementById('meta-local-fallback'),back=document.getElementById('meta-local-back'),started=Date.now(),last='';
 window.__metaPortable={mode:mode,ready:false,errors:[],frameMethods:[],lowMemory:true};window.__metaLowMemory=true;
 function show(text){if(guardEl){guardEl.hidden=false;guardEl.style.display='block';guardEl.textContent=text}}
 function done(){if(ready)return;ready=true;window.__metaPortable.ready=true;guardEl.hidden=true;guardEl.style.display='none';fallback.hidden=true}
 function menu(){try{location.hash='';location.reload()}catch(e){show('Закрой и заново открой этот HTML, чтобы вернуться в меню.')}}
 back.onclick=menu;
 function fallbackMenu(text){if(!fallback||mode==='krieger')return;fallback.hidden=false;fallback.textContent=text+' ';for(var i=0;i<4;i++){var b=document.createElement('button');b.textContent=['23:55','23:56','23:58','23:59'][i];b.setAttribute('data-meta-scene',String(i));b.onclick=function(){location.hash='winter-direct-'+this.getAttribute('data-meta-scene');location.reload()};fallback.appendChild(b)}}
 window.addEventListener('error',function(e){var x=String(e.message||'Ошибка запуска');window.__metaPortable.errors.push(x);if(!ready)show('Ошибка запуска: '+x)});
 window.addEventListener('unhandledrejection',function(e){var x=String(e.reason&&e.reason.message||e.reason||'Ошибка запуска');window.__metaPortable.errors.push(x);if(!ready)show('Ошибка запуска: '+x)});
 // iOS preview may reject srcdoc, independently of ordinary Safari. Primary route is native document write.
 window.__metaWriteFrame=function(frame,boot){
  var marker='<script>window.__metaSlotStarted=true;<\/script>',raw=boot.replace(/<body\b[^>]*>/i,function(x){return x+marker});if(raw===boot)raw=marker+boot;
  var tried=false,url=null,startedAt=Date.now();
  function armed(){try{return !!frame.contentWindow.__metaSlotStarted}catch(e){return false}}
  function record(m){window.__metaPortable.frameMethods.push(m)}
  function fallbackSrc(){if(!frame.isConnected||armed()||tried)return;tried=true;try{frame.srcdoc=raw;record('srcdoc-fallback')}catch(e){record('srcdoc-failed')}}
  try{var doc=frame.contentDocument;if(!doc)throw Error('no child document');doc.open();doc.write(raw);doc.close();record('document-write')}catch(e){record('document-write-failed');fallbackSrc()}
  setTimeout(function(){if(frame.isConnected&&!armed())fallbackSrc()},2500)
 };
 var observer=mode==='krieger'&&typeof MutationObserver!=='undefined'?new MutationObserver(function(){var b=document.getElementById('start');if(b&&!b.disabled){done();observer.disconnect()}}):null;if(observer)observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['disabled']});
 var timer=setInterval(function(){
 try{
  if(mode==='winter'&&window.__film&&window.__film.state().ready){done();clearInterval(timer)}
  else if(mode==='krieger'){var b=document.getElementById('start');if(b&&!b.disabled){done();clearInterval(timer)}}
  else if(mode.indexOf('winter-direct')===0&&window.__filmChild&&window.__filmChild.ready){window.__filmChild.set(0,true);done();clearInterval(timer)}
  if(!ready&&Date.now()-started>7000){var s=document.getElementById('status');var now=s&&s.textContent||'';if(now&&now!==last){last=now;show(now)}else if(!now)show('Подготовка 3D. Пожалуйста, подождите…')}
  if(!ready&&Date.now()-started>70000){show('Запуск не завершился. Чёрный экран не считается запуском.');fallbackMenu('Если просмотрщик запрещает вложенную сцену, открой её напрямую:');clearInterval(timer)}
 }catch(e){show('Ошибка запуска: '+String(e.message||e));window.__metaPortable.errors.push(String(e.message||e));clearInterval(timer)}
 },250)
}
function launch(mode){
 if(active)return;active=true;message('Подготовка '+(mode==='krieger'?'KRIEGER':'Winter Night')+'…');
 setTimeout(function(){try{var key=mode.indexOf('winter')===0?'winter':'krieger',raw=decode(key);
 if(mode==='winter'){var before='iframe.srcdoc=boot;slot.promise=';if(raw.indexOf(before)<0)throw Error('Не найден проверенный запускающий код');raw=raw.replace(before,'window.__metaWriteFrame(iframe,boot);slot.promise=');
 var patches=[
 ['function preload(){if(mapMode||','function preload(){if(window.__metaLowMemory)return;if(mapMode||'],
 ['let former=active;let next=preloaded?.i===i?preloaded:null;','let former=active;if(window.__metaLowMemory&&former){disposeSlot(former);former=null;active=null;cover.hidden=false;fade=false;}let next=preloaded?.i===i?preloaded:null;'],
 ['const former=active;host=slotFor(3);','let former=active;if(window.__metaLowMemory&&former){disposeSlot(former);former=null;active=null;cover.hidden=false;}host=slotFor(3);']
 ];patches.forEach(function(pair){if(raw.indexOf(pair[0])<0)throw Error('Не найден мобильный маршрут освобождения сцены');raw=raw.replace(pair[0],pair[1])});}
 else if(mode.indexOf('winter-direct')===0)raw=directScene(raw,Number(mode.split('-').pop())||0);
 var html=raw.replace(/<body\b[^>]*>/i,function(x){return x+bootGuard(mode)});if(html===raw)throw Error('Документ без body');
 // Native top-level HTML parsing, not srcdoc, not a new browsing context.
 document.open();document.write(html);document.close();
 }catch(e){showError(e)}},30)
}
document.querySelectorAll('[data-open]').forEach(function(b){b.onclick=function(){launch(b.getAttribute('data-open'))}});
var hash=location.hash.slice(1);if(/^winter-direct-[0-3]$/.test(hash))launch(hash);
window.__metaLauncher={launch:launch,state:function(){return{active:active,parts:Object.keys(data)}}};
})();
