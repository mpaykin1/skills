const {chromium}=require('playwright'),{PNG}=require('pngjs'),fs=require('fs'),crypto=require('crypto'),{pathToFileURL}=require('url');const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const contract=JSON.parse(fs.readFileSync(process.env.A02_CONTRACT)),sp=contract.camera.landscape,hero=[sp.time,sp.position,sp.angles],vp={width:sp.viewport[0],height:sp.viewport[1]},prior=process.env.C24_BASE_NATIVE,file=process.env.C24_CANDIDATE,saved=fs.readFileSync(prior+'/all-reon.png'),old=JSON.parse(fs.readFileSync(prior+'/native-C15-receipt.json'));
const limitTime=Date.now()+347000,q={status:'RUNNING',scope:'private exact triple scene C24 upper door guide local candidate',candidateSHA:sha(fs.readFileSync(file)),savedExactHeroSHA:sha(saved),frames:{},errors:[],network:[],startUTC:new Date().toISOString()};
if(old.frames['all-reon'].png!==q.savedExactHeroSHA||!old.returnOff||!old.returnOn)throw Error('old exact comparator receipt unavailable');
const flush=()=>fs.writeFileSync('native-c24-receipt.json',JSON.stringify(q,null,2)),log=(...s)=>{console.log(...s);flush()},remaining=()=>limitTime-Date.now(),limit=()=>Math.max(1,Math.min(285000,remaining()));let active=null;
const timed=async(fn,label)=>{let id,ms=limit();if(remaining()<=0)throw Error('bounded browser slot expired');return Promise.race([fn(),new Promise((_,r)=>id=setTimeout(()=>r(Error(label+' timed out')),ms))]).finally(()=>clearTimeout(id))};
function diff(a,b){const x=PNG.sync.read(a),y=PNG.sync.read(b);let pix=0,changed3=0,max=0;for(let i=0;i<x.data.length;i+=4){let d=0;for(let c=0;c<4;c++)d=Math.max(d,Math.abs(x.data[i+c]-y.data[i+c]));if(d)pix++;if(d>=3)changed3++;max=Math.max(max,d);}return{pixels:pix,changed3,max,exact:pix===0}}
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});try{
 const c=await browser.newContext({offline:true,hasTouch:true,deviceScaleFactor:1,viewport:vp});active=c;const p=await c.newPage(),start=Date.now();p.on('pageerror',e=>{q.errors.push(e.message);flush()});p.on('console',m=>{if(m.type()==='error'){q.errors.push(m.text());flush()}});p.on('request',r=>{if(/^https?:/.test(r.url()))q.network.push(r.url())});
 const call=(n,args=[])=>timed(()=>p.evaluate(([n,v])=>window[n](...v),[n,args]),n),draw=(camera=hero)=>call('pose',camera);
 const shot=async(name)=>{const b=Buffer.from((await timed(()=>p.evaluate(()=>document.querySelector('canvas').toDataURL('image/png')),name)).split(',')[1],'base64');const z=PNG.sync.read(b);q.frames[name]={png:sha(b),rgba:sha(z.data),dimensions:[z.width,z.height]};fs.writeFileSync(name+'.png',b);log('frame',name,q.frames[name].png.slice(0,12),remaining());return b};
 log('cold OFF',remaining());await timed(()=>p.goto(pathToFileURL(file).href+'?tram-guide-base&tram-guide-proof'),'goto');await p.waitForFunction(()=>window.testState?.previewReady||window.testState?.error,null,{timeout:limit()});if(await p.evaluate(()=>testState.error))throw Error(await p.evaluate(()=>testState.error));await draw();await p.waitForFunction(()=>window.testState?.ready||window.testState?.error,null,{timeout:limit()});if(await p.evaluate(()=>testState.error))throw Error(await p.evaluate(()=>testState.error));q.readyMs=Date.now()-start;log('ready',q.readyMs,remaining());
 const S=()=>timed(()=>p.evaluate(()=>({guide:tramGuideProbe(),route:testState.route,k4:testState.kioskStudyTransfer.visibility,wet:testState.wetBounce,tramMaps:assetMaterialProbe(),legacy:legacyMapProbe(),cornice:corniceProbe(),capital:capitalProbe(),quay:quayProbe()})),'source state');
 await draw();const off=await shot('hero-off');q.offAgainstExactPrior=diff(off,saved);q.offState=await S();log('cold OFF exact',q.offAgainstExactPrior);
 if(!q.offAgainstExactPrior.exact||q.errors.length||q.network.length||q.offState.guide.enabled){q.status='REJECT_COLD_OFF';return}
 const macro=(await call('tramGuideMacroTarget')).camera;q.macroCamera=macro;
 await draw(macro);const macroOff=await shot('guide-macro-off');await call('geometryView',['neutral']);const neutralOff=await shot('guide-neutral-off');
 await call('tramGuideMode',[true]);await draw(macro);const macroOn=await shot('guide-macro-on');await call('geometryView',['neutral']);const neutralOn=await shot('guide-neutral-on');
 q.macroDiff={lit:diff(macroOff,macroOn),neutral:diff(neutralOff,neutralOn)};log('macro',q.macroDiff);
 await draw();const on=await shot('hero-on');q.heroDiff=diff(off,on);q.onState=await S();
 const protectedK=['route','k4','wet','tramMaps','legacy','cornice','capital','quay'];q.protected=Object.fromEntries(protectedK.map(k=>[k,JSON.stringify(q.offState[k])===JSON.stringify(q.onState[k])]));log('ON source',q.heroDiff,q.protected);
 if(q.errors.length||q.network.length||Object.values(q.protected).some(x=>!x)||!q.onState.guide.enabled||!q.macroDiff.neutral.changed3){q.status='REJECT_ON_PROTECTED_OR_MACRO';return}
 await call('tramGuideMode',[false]);await draw();const off2=await shot('hero-return-off');q.returnOff=diff(off,off2).exact;
 await call('tramGuideMode',[true]);await draw();const on2=await shot('hero-reon');q.returnOn=diff(on,on2).exact;log('exact returns',q.returnOff,q.returnOn);
 if(!q.returnOff||!q.returnOn){q.status='REJECT_EXACT_RETURN';return}
 q.status='SCOPED_ACTUAL_MACRO_AND_HERO';
 if(remaining()>18000){
  await draw(macro);await timed(()=>p.touchscreen.tap(vp.width/2,vp.height/2),'actual tap');q.actualTap=await p.evaluate(()=>({inspect:testState.inspect,selected:testState.selected}));log('tap',q.actualTap);
  if(q.actualTap.inspect){await shot('guide-tap-inspection');await timed(()=>p.touchscreen.tap(vp.width/2,vp.height/2),'actual return tap');await draw(macro);const r=await shot('guide-macro-return');q.macroExactReturn=diff(r,macroOn).exact;} 
  await draw();
 }
 if(remaining()>24000){const r=contract.wet_bounce_pair;await call('semanticSource',['wet-bounce',false]);await draw();const b=await shot('wet-bounce-off');await call('semanticSource',['wet-bounce',true]);await draw();const a=await shot('wet-bounce-reon');q.wetBounce={...diff(on,b),exactReon:diff(on,a).exact};log('wet bounce',q.wetBounce);}
 log('final',q.status);await c.close();active=null;
}catch(e){q.previousStatus=q.status;q.status='BLOCKED_BOUNDED_SLOT';q.blocker=String(e);log(q.blocker);}finally{q.endUTC=new Date().toISOString();flush();if(active)await active.close().catch(()=>{});await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
