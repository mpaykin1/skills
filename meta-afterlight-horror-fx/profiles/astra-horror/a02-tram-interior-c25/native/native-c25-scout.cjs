const {chromium}=require('playwright'),{PNG}=require('pngjs'),fs=require('fs'),crypto=require('crypto'),{pathToFileURL}=require('url');const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const contract=JSON.parse(fs.readFileSync(process.env.A02_CONTRACT)),sp=contract.camera.landscape,hero=[sp.time,sp.position,sp.angles],vp={width:sp.viewport[0],height:sp.viewport[1]},prior=process.env.C25_BASE_NATIVE,file=process.env.C25_CANDIDATE,saved=fs.readFileSync(prior+'/hero-reon.png'),old=JSON.parse(fs.readFileSync(prior+'/native-c24-receipt.json'));
const limitTime=Date.now()+347000,q={status:'RUNNING',scope:'private exact C24 ON native source, independent actual C25 overhead handrail interior mount A/B',candidateSHA:sha(fs.readFileSync(file)),savedExactHeroSHA:sha(saved),frames:{},errors:[],network:[],startUTC:new Date().toISOString()};
if(old.frames['hero-reon'].png!==q.savedExactHeroSHA||!old.returnOff||!old.returnOn||old.status!=='SCOPED_ACTUAL_MACRO_AND_HERO')throw Error('exact prior C24 ON comparator receipt unavailable');
const flush=()=>fs.writeFileSync('native-c25-receipt.json',JSON.stringify(q,null,2)),log=(...s)=>{console.log(...s);flush()},remaining=()=>limitTime-Date.now(),limit=()=>Math.max(1,Math.min(285000,remaining()));let active=null;
const timed=async(fn,label)=>{let id,ms=limit();if(remaining()<=0)throw Error('bounded browser slot expired');return Promise.race([fn(),new Promise((_,r)=>id=setTimeout(()=>r(Error(label+' timed out')),ms))]).finally(()=>clearTimeout(id))};
function diff(a,b){const x=PNG.sync.read(a),y=PNG.sync.read(b);let pix=0,changed3=0,max=0;for(let i=0;i<x.data.length;i+=4){let d=0;for(let c=0;c<4;c++)d=Math.max(d,Math.abs(x.data[i+c]-y.data[i+c]));if(d)pix++;if(d>=3)changed3++;max=Math.max(max,d);}return{pixels:pix,changed3,max,exact:pix===0}}
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});try{
 const c=await browser.newContext({offline:true,hasTouch:true,deviceScaleFactor:1,viewport:vp});active=c;const p=await c.newPage(),start=Date.now();p.on('pageerror',e=>{q.errors.push(e.message);flush()});p.on('console',m=>{if(m.type()==='error'){q.errors.push(m.text());flush()}});p.on('request',r=>{if(/^https?:/.test(r.url()))q.network.push(r.url())});
 const call=(n,args=[])=>timed(()=>p.evaluate(([n,v])=>window[n](...v),[n,args]),n),draw=(camera=hero)=>call('pose',camera);
 const shot=async(name)=>{const b=Buffer.from((await timed(()=>p.evaluate(()=>document.querySelector('canvas').toDataURL('image/png')),name)).split(',')[1],'base64');const z=PNG.sync.read(b);q.frames[name]={png:sha(b),rgba:sha(z.data),dimensions:[z.width,z.height]};fs.writeFileSync(name+'.png',b);log('frame',name,q.frames[name].png.slice(0,12),remaining());return b};
 log('cold C24 ON / C25 OFF',remaining());await timed(()=>p.goto(pathToFileURL(file).href+'?tram-interior-base&tram-interior-proof'),'goto');await p.waitForFunction(()=>window.testState?.previewReady||window.testState?.error,null,{timeout:limit()});if(await p.evaluate(()=>testState.error))throw Error(await p.evaluate(()=>testState.error));await draw();await p.waitForFunction(()=>window.testState?.ready||window.testState?.error,null,{timeout:limit()});if(await p.evaluate(()=>testState.error))throw Error(await p.evaluate(()=>testState.error));q.readyMs=Date.now()-start;log('ready',q.readyMs,remaining());
 const S=()=>timed(()=>p.evaluate(()=>({interior:tramInteriorProbe(),C24:tramGuideProbe(),route:testState.route,k4:testState.kioskStudyTransfer.visibility,wet:testState.wetBounce,tramMaps:assetMaterialProbe(),legacy:legacyMapProbe(),cornice:corniceProbe(),capital:capitalProbe(),quay:quayProbe()})),'source state');
 await draw();const off=await shot('hero-c25-off');q.offAgainstExactC24=diff(off,saved);q.offState=await S();log('cold OFF exact',q.offAgainstExactC24);
 if(!q.offAgainstExactC24.exact||q.errors.length||q.network.length||q.offState.interior.enabled||!q.offState.C24.enabled){q.status='REJECT_COLD_OFF';return}
 const ordinary=(await call('tramInteriorMacroTarget',['ordinary'])).camera,bow=(await call('tramInteriorMacroTarget',['bow'])).camera;q.macroCameras={ordinary,bow};
 const offMacro={};for(const [kind,cam] of [['ordinary',ordinary],['bow',bow]]){
  await draw(cam);offMacro[kind+'Lit']=await shot('interior-'+kind+'-off');await call('geometryView',['neutral']);offMacro[kind+'Neutral']=await shot('interior-'+kind+'-neutral-off');
 }
 await call('tramInteriorMode',[true]);const macroOn={};
 for(const [kind,cam] of [['ordinary',ordinary],['bow',bow]]){
  await draw(cam);macroOn[kind+'Lit']=await shot('interior-'+kind+'-on');await call('geometryView',['neutral']);macroOn[kind+'Neutral']=await shot('interior-'+kind+'-neutral-on');
 }
 q.macroDiff=Object.fromEntries(Object.keys(offMacro).map(k=>[k,diff(offMacro[k],macroOn[k])]));log('actual macro pair',q.macroDiff);
 await draw();const on=await shot('hero-c25-on');q.heroDiff=diff(off,on);q.onState=await S();
 const protectedK=['C24','route','k4','wet','tramMaps','legacy','cornice','capital','quay'];q.protected=Object.fromEntries(protectedK.map(k=>[k,JSON.stringify(q.offState[k])===JSON.stringify(q.onState[k])]));log('ON source',q.heroDiff,q.protected);
 if(q.errors.length||q.network.length||Object.values(q.protected).some(x=>!x)||!q.onState.interior.enabled||q.onState.interior.newActualColliders!==8||!q.macroDiff.ordinaryNeutral.changed3||!q.macroDiff.bowNeutral.changed3){q.status='REJECT_ON_PROTECTED_OR_MACRO';return}
 await call('tramInteriorMode',[false]);await draw();const off2=await shot('hero-c25-return-off');q.returnOff=diff(off,off2).exact;
 await call('tramInteriorMode',[true]);await draw();const on2=await shot('hero-c25-reon');q.returnOn=diff(on,on2).exact;log('exact returns',q.returnOff,q.returnOn);
 if(!q.returnOff||!q.returnOn){q.status='REJECT_EXACT_RETURN';return}
 q.status='SCOPED_ACTUAL_HERO_AND_INTERIOR_MACROS';
 if(remaining()>45000){
  await draw(ordinary);const beforeTap=await call('tramInteriorInspectionState');await timed(()=>p.touchscreen.tap(vp.width/2,vp.height/2),'actual tap');q.actualTap=await call('tramInteriorInspectionState');log('tap selected',q.actualTap);
  if(q.actualTap.inspect&&q.actualTap.selected?.includes('bench seats, floor, passage and rails')){
   await call('tramInteriorDrawInspection');const snap=await shot('actual-tap-isolated-interior');q.isolatedActualDifference=diff(snap,macroOn.ordinaryLit);
   await p.mouse.move(vp.width*.50,vp.height*.50);await p.mouse.down();await p.mouse.move(vp.width*.68,vp.height*.55,{steps:6});await p.mouse.up();q.actualOrbitState=await call('tramInteriorDrawInspection');const rotated=await shot('actual-drag-orbit-interior');q.orbitActualDifference=diff(snap,rotated);
   await timed(()=>p.touchscreen.tap(vp.width/2,vp.height/2),'actual return touch');q.actualReturnBeforeDraw=await call('tramInteriorInspectionState');q.exactTouchStateReturn=JSON.stringify(beforeTap)===JSON.stringify(q.actualReturnBeforeDraw);
   await call('tramInteriorDrawInspection');const r=await shot('actual-touch-return-macro');q.exactTouchPixelReturn=diff(r,macroOn.ordinaryLit).exact;log('actual touch state/frame return',q.exactTouchStateReturn,q.exactTouchPixelReturn,q.orbitActualDifference);
   if(q.exactTouchStateReturn&&q.exactTouchPixelReturn&&q.isolatedActualDifference.changed3>100&&q.orbitActualDifference.changed3>100)q.status='SCOPED_ACTUAL_MACROS_TOUCH_ORBIT_RETURN';
  }
 }
 if(remaining()>30000){
  await draw();const bpair=contract.wet_bounce_pair;await call('semanticSource',['wet-bounce',false]);await draw();const b=await shot('c25-wet-bounce-off');await call('semanticSource',['wet-bounce',true]);await draw();const aa=await shot('c25-wet-bounce-reon');q.wetBounce={...diff(on,b),exactReon:diff(on,aa).exact};log('wet bounce',q.wetBounce);
 }
 log('final',q.status);await c.close();active=null;
}catch(e){q.previousStatus=q.status;q.status='BLOCKED_BOUNDED_SLOT';q.blocker=String(e);log(q.blocker);}finally{q.endUTC=new Date().toISOString();flush();if(active)await active.close().catch(()=>{});await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
