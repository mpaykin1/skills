const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{
 const browser=await chromium.launch({executablePath:'/tmp/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const ctx=await browser.newContext({viewport:{width:640,height:480},deviceScaleFactor:1,offline:true,hasTouch:true});
 const cases=[['hover',0,.3,1.0,4.3,[0,-.1,0]],['hover',.115,1.2,.95,4.1,[0,-.1,0]],['hover',.23,2.5,.8,4.4,[0,-.1,0]],['flight',4.6,.65,.9,4.4,[0,-.1,0]],['flight',10.8,1.4,.7,4.1,[0,-.1,0]],['flight',28.1,2.4,.9,4.3,[0,-.1,0]],['hover',.012,.8,.92,1.8,[.65,.1,-.1]],['hover',.19,1.35,.82,1.5,[0,.0,-.34]],['flight',10.2,2.55,.9,1.9,[-.65,.15,.12]]];
 let results=[];
 for(let mode of ['exact','hair-exact']){
  const p=await ctx.newPage(),err=[],requests=[];
  p.on('pageerror',e=>err.push(e.message));p.on('console',m=>{if(m.type()==='error')err.push(m.text())});p.on('request',r=>requests.push(r.url()));
  await p.goto('file://'+path.join(__dirname,mode==='exact'?'Luna-Native-Reference.html':'Luna-Source-Animated.html')+'#qa',{timeout:120000});
  await p.waitForFunction(()=>window.testState?.ready||window.testState?.errors.length,undefined,{timeout:180000});
  const initial=await p.evaluate(()=>testState);if(initial.errors.length||!initial.ready)throw Error(JSON.stringify(initial));
  let poses=[];
  for(let i=0;i<cases.length;i++){
   let angles=await p.evaluate(c=>testPose(...c),cases[i]);poses.push(angles);
   await p.screenshot({path:mode+'-'+i+'.png',timeout:120000});console.log(mode,i)
  }
  let inspect=null;if(mode==='hair-exact'){
   await p.setViewportSize({width:390,height:844});await p.evaluate(()=>testPose('hover',.09,.7,.98,4.2,[0,-.1,0]));
   await p.screenshot({path:'portrait.png',timeout:120000});
   const before=await p.evaluate(()=>testInspect()),cdp=await ctx.newCDPSession(p);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:120,y:420,id:1}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:245,y:390,id:1}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   const after=await p.evaluate(()=>testInspect());
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:130,y:440,id:1},{x:260,y:440,id:2}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:95,y:440,id:1},{x:295,y:440,id:2}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   const close=await p.evaluate(()=>testInspect());
   inspect={before,after,close,drag:before.theta!==after.theta,pinch:close.zoom<after.zoom};
   await p.screenshot({path:'touch-close.png',timeout:120000});await p.setViewportSize({width:844,height:390});await p.evaluate(()=>testPose('flight',10.2,.8,.95,4.5,[0,-.1,0]));await p.screenshot({path:'landscape.png',timeout:120000});
  }
  results.push({mode,initial,poses,errors:err,external:requests.filter(u=>/^https?:/.test(u)),inspection:inspect});await p.close();
 }
 fs.writeFileSync('qa-exact-manual.json',JSON.stringify(results,null,2));
 const p=await ctx.newPage();await p.setViewportSize({width:390,height:844});let err=[],requests=[];p.on('pageerror',e=>err.push(e.message));p.on('request',r=>requests.push(r.url()));
 await p.goto('file://'+path.join(__dirname,'Luna-Source-Animated.html'),{timeout:120000});await p.waitForFunction(()=>window.testState?.ready&&window.testState.frames>=3,undefined,{timeout:180000});
 const a=await p.screenshot({path:'autoplay-a.png',timeout:120000});const n=await p.evaluate(()=>testState.frames);await p.waitForFunction(n=>testState.frames>n+2,n,{timeout:120000});const b=await p.screenshot({path:'autoplay-b.png',timeout:120000});results.push({autoplay:true,frames:await p.evaluate(()=>testState.frames),moving:!a.equals(b),errors:err,external:requests.filter(u=>/^https?:/.test(u))});await p.close();
 fs.writeFileSync('qa-exact.json',JSON.stringify(results,null,2));await browser.close();console.log('QA done');
})().catch(e=>{console.error(e);process.exit(1)})
