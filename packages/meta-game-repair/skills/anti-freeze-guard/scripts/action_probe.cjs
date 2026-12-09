// Usage: PLAYWRIGHT_MODULE=... CHROME_PATH=... node action_probe.cjs GAME.html SCENARIO.cjs
// Scenario exports async setup(page), act(page), assertProgress(page,before,after), observe(page).
const path=require('path'),{pathToFileURL}=require('url');
(async()=>{
 const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
 const scenario=require(path.resolve(process.argv[3]));
 for(const k of ['setup','act','observe','assertProgress'])if(typeof scenario[k]!=='function')throw Error('BLOCKED: missing scenario '+k);
 const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
 const watchdog=setTimeout(()=>{console.error('FAIL: external action watchdog expired');browser.close().finally(()=>process.exit(1));},90000);
 try{
  const p=await browser.newPage({offline:true,viewport:{width:960,height:540}}),errors=[];
  p.on('pageerror',e=>errors.push(e.stack));
  await p.addInitScript(()=>{window.__actionFrames=0;function tick(){window.__actionFrames++;requestAnimationFrame(tick)}requestAnimationFrame(tick);window.addEventListener('unhandledrejection',e=>{throw Error('Unhandled rejection: '+e.reason)});});
  await p.goto(pathToFileURL(path.resolve(process.argv[2])).href);await scenario.setup(p);
  const before=await scenario.observe(p);await scenario.act(p);const after=await scenario.observe(p);
  if(errors.length)throw Error([...new Set(errors)].join('\n'));
  await scenario.assertProgress(p,before,after);
  console.log(JSON.stringify({status:'PASS',before,after,errors:[]}));
 }finally{clearTimeout(watchdog);await browser.close();}
})().catch(e=>{console.error(e.stack);process.exit(1)});
