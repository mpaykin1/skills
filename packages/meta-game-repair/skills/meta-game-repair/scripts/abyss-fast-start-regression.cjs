const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const bin=require(process.env.CHROMIUM_MODULE||'@sparticuz/chromium');
const path=require('node:path'),{spawn}=require('node:child_process');
const crypto=require('node:crypto'), assert=require('node:assert/strict');
const mode=process.argv[2]||'candidate',network=process.argv[3]||'local',runs=Number(process.argv[4]||3);
const networkShape=network==='mobile'?{latency:100,downloadThroughput:1.6e6/8,uploadThroughput:.75e6/8}:{latency:0,downloadThroughput:-1,uploadThroughput:-1};
(async()=>{
 const srv=spawn('python',[path.join(__dirname,'fast-start-test-server.py'),'18748'],{stdio:'ignore'});
 const b=await chromium.launch({executablePath:await bin.executablePath(),args:bin.args});
 try{
 for(let i=0;i<runs;i++){
  const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  const p=await ctx.newPage(),cd=await ctx.newCDPSession(p),errors=[],marks=[];
  p.on('pageerror',x=>errors.push(x.message));
  await cd.send('Network.enable');await cd.send('Network.setCacheDisabled',{cacheDisabled:true});
  await cd.send('Network.emulateNetworkConditions',{offline:false,...networkShape});
  if(network==='mobile')await cd.send('Emulation.setCPUThrottlingRate',{rate:4});
  await p.addInitScript(()=>{
    window.freezeProbe={frames:[],tasks:[]};
    new PerformanceObserver(l=>{for(const e of l.getEntries())freezeProbe.tasks.push(Math.round(e.duration))}).observe({type:'longtask',buffered:true});
    requestAnimationFrame(function tick(){
       let a=document.getElementById('reef-load'), b=document.getElementById('boot'), g=window.__abyssStats?.();
       if(!a && b && getComputedStyle(b).display!=="none" && document.getElementById("bootTxt")?.width!==300 && !freezeProbe.frames.some(x=>x[0]==="intro"))freezeProbe.frames.push(["intro",performance.now()]);
       if(a&&!a.hidden&&!freezeProbe.frames.some(x=>x[0]==='practice'))freezeProbe.frames.push(['practice',performance.now()]);
       if(g?.calls>0 && (!b || getComputedStyle(b).display==='none') && (!a||a.hidden) && !freezeProbe.frames.some(x=>x[0]==='main'))freezeProbe.frames.push(['main',performance.now()]);
       requestAnimationFrame(tick);
    });
  });
  await p.goto('http://127.0.0.1:18748/'+mode+'/',{waitUntil:'commit'});
  let touchMs=null,readyBefore=null,shot=null,err=null;
  try{
   await p.waitForFunction(()=>freezeProbe.frames.some(x=>x[0]==='practice'||x[0]==='main'),{},{timeout:35000});
   await p.waitForFunction(()=>freezeProbe.frames.some(x=>x[0]==='main'),{},{timeout:35000});
   const state=await p.evaluate(()=>({hero:__abyssStats().hero,ready:performance.getEntriesByName('abyss:main-visible').length}));
   readyBefore=state.ready;
   assert.equal(await p.evaluate(()=>document.elementFromPoint(335,400)?.id),"gl","The main canvas is still covered");
   await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:335,y:400,id:9}]});
   const changed=await p.waitForFunction(v=>__abyssStats().hero[0]-v[0]>=3?v&&performance.now():false,state.hero,{timeout:10000});
   touchMs=await changed.jsonValue();
   assert.ok(touchMs-(await p.evaluate(()=>freezeProbe.frames.find(x=>x[0]==="main")[1]))<2500,"Late response did not demonstrate immediate control");
   await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   if(process.env.SCREENSHOT==='1')shot=crypto.createHash('sha256').update(await p.screenshot({timeout:12000})).digest('hex').slice(0,16);
  }catch(e){err=e.message.split('\n')[0];}
  const observed=await p.evaluate(()=>({marks:freezeProbe.frames,longestTask:Math.max(0,...freezeProbe.tasks),sdk:performance.getEntriesByName('abyss:bridge-ready')[0]?.startTime??null, fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime??null}));
  const scene=observed.marks[0]?.[1]==null?null:Math.max(observed.marks[0][1],observed.fcp??0); const passed=scene!==null&&scene<2000&&touchMs!==null&&touchMs<4000&&!errors.length&&!err;
  console.log(JSON.stringify({mode,network,run:i+1,...observed,scene,touchMs,shot,passed,errors,err}));
  if(!passed)process.exitCode=2;
  await p.goto('about:blank');
 }
 }finally{await b.close();srv.kill();}
})().catch(e=>{console.error(e.message);process.exitCode=1});
