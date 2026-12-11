const assert=require('node:assert/strict'),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),bin=require(process.env.CHROMIUM_MODULE||'@sparticuz/chromium');
(async()=>{
 const b=await chromium.launch({executablePath:await bin.executablePath(),args:bin.args});
 try{
  const p=await b.newPage({viewport:{width:390,height:844}});
  await p.addInitScript(()=>Object.defineProperty(Document.prototype,'hidden',{get:()=>true,configurable:true}));
  const origin='http://127.0.0.1:8078/';
  await p.route('**/*',async r=>{
   if(!r.request().url().startsWith(origin))return r.abort();
   if(!r.request().url().endsWith('/platform-ash.js'))return r.continue();
   const res=await r.fetch(),body=(await res.text()).replace('ready=true;play(playing);','ready=true;window.__readyConfirmed=true;play(playing);');
   assert(body.includes('window.__readyConfirmed=true;'));await r.fulfill({response:res,body});
  });
  await p.goto(origin+'trial/index.html');await p.waitForFunction(()=>window.__readyConfirmed&&window.__T.input.mode==='start');
  const r=await p.evaluate(()=>({hidden:document.hidden,realBridge:Boolean(window.bridge),mode:__T.input.mode}));
  assert.deepEqual(r,{hidden:true,realBridge:true,mode:'start'});console.log(JSON.stringify(r));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
