const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const bin=require(process.env.CHROMIUM_MODULE||'@sparticuz/chromium');
(async()=>{
 const browser=await chromium.launch({executablePath:await bin.executablePath(),args:bin.args});
 try{
 const p=await browser.newPage({viewport:{width:390,height:844}});
 await p.addInitScript(()=>Object.defineProperty(Document.prototype,'hidden',{get:()=>true,configurable:true}));
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',async r=>{
  if(!r.request().url().startsWith('http://127.0.0.1:8068/'))return r.abort();
  if(!r.request().url().endsWith('platform-rainbow.js'))return r.continue();
  const res=await r.fetch(),body=(await res.text()).replace("attempts++;","attempts++;window.__readyAttempts=attempts;").replace("notified=true;","notified=true;window.__readyConfirmed=true;");
  assert(body.includes('window.__readyConfirmed=true;'));
  await r.fulfill({response:res,body});
 });
 await p.goto('http://127.0.0.1:8068/trial/index.html');
 await p.waitForFunction(()=>window.__readyConfirmed===true);
 const r=await p.evaluate(()=>({hidden:document.hidden,attempts:__readyAttempts,realBridge:!!window.bridge,mode:window.__rr.state.mode}));
 assert.deepEqual(r,{hidden:true,attempts:1,realBridge:true,mode:'gal'});assert.deepEqual(errors,[]);
 console.log(JSON.stringify(r));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
