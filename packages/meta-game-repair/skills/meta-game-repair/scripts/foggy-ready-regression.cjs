const assert=require('node:assert/strict'),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),bin=require(process.env.CHROMIUM_MODULE||'@sparticuz/chromium');
(async()=>{const b=await chromium.launch({executablePath:await bin.executablePath(),args:bin.args});try{
 const p=await b.newPage({viewport:{width:390,height:844}});
 await p.addInitScript(()=>Object.defineProperty(Document.prototype,'hidden',{configurable:true,get:()=>true}));
 const origin='http://127.0.0.1:8087/';
 await p.route('**/*',async r=>{
  if(!r.request().url().startsWith(origin))return r.abort();
  if(!r.request().url().endsWith('/platform-fog.js'))return r.continue();
  const res=await r.fetch(), body=(await res.text()).replace('ready=true;if(!firstStage)','ready=true;window.__readyConfirmed=true;if(!firstStage)');
  assert(body.includes('window.__readyConfirmed'));await r.fulfill({response:res,body});
 });
 await p.goto(origin+'trial/index.html');await p.waitForFunction(()=>window.__readyConfirmed);
 const d=await p.evaluate(()=>({hidden:document.hidden,drew:window.fogRendered,sdk:!!window.bridge,paused:EXT.paused}));
 assert.deepEqual(d,{hidden:true,drew:true,sdk:true,paused:true});console.log(JSON.stringify(d));
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
