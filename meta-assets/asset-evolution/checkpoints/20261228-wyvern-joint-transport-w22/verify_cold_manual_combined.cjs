// Native resume harness: candidate manual QA follows the actual non-#qa cold startup in the same offline context.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),names=['Ironback','Needlewing','Crownback','Reedclaw'],rec=path.join(__dirname,'auto-compare-receipt.json');
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});try{let rows=fs.existsSync(rec)?JSON.parse(fs.readFileSync(rec)):[];for(const name of names)for(const kind of ['source','candidate']){
 const old=rows.find(r=>r.name===name&&r.kind===kind&&r.textureReady&&r.autoMotion&&!r.errors.length&&!r.external.length),manualPath=path.join(__dirname,name+'-receipt.json');
 if(old&&(kind==='source'||fs.existsSync(manualPath)))continue;
 const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,offline:true,hasTouch:true}),p=await c.newPage(),errors=[],requests=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('request',r=>requests.push(r.url().split('?')[0]));
 try{
 const f=kind==='source'?'/tmp/w21-candidate/'+name+'-W21-Exact-Armor.html':'/tmp/w22-candidate/'+name+'-W22-Exact-Joint-Source.html',start=performance.now();
 await p.goto('file://'+f);await p.waitForFunction(()=>window.testState?.textureReady||window.testState?.errors.length||document.body.dataset.error,undefined,{timeout:120000});
 const readyMs=performance.now()-start,before=await p.evaluate(()=>window.testState);if(!before?.textureReady||before.errors.length)throw Error('no texture ready');
 await p.waitForFunction(n=>window.testState.frames>n+2,before.frames,{timeout:120000});
 const after=await p.evaluate(()=>{testPause();return window.testState}),png=await p.screenshot({timeout:90000}),firstFrameMs=performance.now()-start,external=requests.filter(u=>/^https?:/.test(u));
 const row={name,kind,readyMs,firstFrameMs,firstNativeFrameSHA:sha(png),before:before.frames,after:after.frames,textureReady:after.textureReady,errors:[...errors,...after.errors],external,autoMotion:after.frames>before.frames+2};
 if(!row.textureReady||!row.autoMotion||row.errors.length||external.length)throw Error('auto gate failed '+JSON.stringify(row));
 rows=rows.filter(r=>r.name!==name||r.kind!==kind);rows.push(row);fs.writeFileSync(rec,JSON.stringify(rows,null,2));console.log('cold',name,kind,readyMs,firstFrameMs);
 if(kind==='candidate'){
 await p.setViewportSize({width:844,height:390});await p.waitForTimeout(250);await p.evaluate(()=>testRender());
 const initial=await p.evaluate(()=>window.testState);let clips=[];
 for(const clip of initial.clips){await p.evaluate(c=>testPose(c,0,.85,1.75),clip);const a=await p.screenshot({timeout:90000});await p.evaluate(c=>testPose(c,.45,.85,1.75),clip);const z=await p.screenshot({timeout:90000});clips.push({clip,framesDiffer:!a.equals(z)});}
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(250);await p.evaluate(()=>{testPose('QuadWalk_InPlace',.3,2.4,1.75);testRender()});await p.screenshot({timeout:90000});
 const pre=await p.evaluate(()=>testInspectState()),cdp=await c.newCDPSession(p);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:120,y:420,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:245,y:390,id:1}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 const orbit=await p.evaluate(()=>{testRender();return testInspectState()});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:140,y:440,id:1},{x:250,y:440,id:2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:130,y:440,id:1},{x:260,y:440,id:2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:95,y:440,id:1},{x:295,y:440,id:2}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 const close=await p.evaluate(()=>{testRender();return testInspectState()});await p.screenshot({timeout:90000});const final=await p.evaluate(()=>window.testState);
 const m={name,initial,final,clips,inspection:{before:pre,orbit,close,realOrbit:orbit.theta!==pre.theta,realPinch:close.zoom<orbit.zoom},errs:[...errors,...final.errors],requests:requests.map(u=>u.startsWith('blob:')?'blob:local':u.startsWith('file:')?'file:local':u),external:requests.filter(u=>/^https?:/.test(u)).length,offline:true,normalColdThenManual:true};
 fs.writeFileSync(manualPath,JSON.stringify(m,null,2));console.log('manual',name,m.inspection.realOrbit,m.inspection.realPinch,clips.length);
 if(m.errs.length||!final.textureReady||m.external||clips.length!==4||clips.some(x=>!x.framesDiffer)||!m.inspection.realOrbit||!m.inspection.realPinch)throw Error('manual gate failed '+name);
 }
 }finally{await c.close()}
 }}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
