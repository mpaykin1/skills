/* Private, exclusive native source comparison. Actual frozen R19 candidate only.
   No owner preview or promotion. Start after explicit root browser grant. */
const {chromium}=require('playwright'),{PNG}=require('pngjs'),fs=require('fs'),crypto=require('crypto'),{pathToFileURL}=require('url');
if(process.env.ROOT_EXCLUSIVE_CHROMIUM!=='YES')throw Error('exclusive root grant required');
const sh=b=>crypto.createHash('sha256').update(b).digest('hex'),work=process.env.A02_WORKDIR||__dirname,ref=JSON.parse(fs.readFileSync(process.env.R19_FROZEN_CONTRACT)),sp=ref.camera.landscape,hero=[sp.time,sp.position,sp.angles],vp={width:sp.viewport[0],height:sp.viewport[1]};
const frozen=process.env.R19_FROZEN_HERO,saved=fs.readFileSync(frozen),file=work+'/R19-paving-candidate-compact.html',manifest=JSON.parse(fs.readFileSync(work+'/candidate-source-receipt.json'));
if(sh(saved)!=='be8094e6091525719ad3e0bcf10696ef47ba43548bb2ba7d9c149399c10f6fb8'||sh(fs.readFileSync(file))!==manifest.candidateSHA||!hero.flat(3).every(Number.isFinite))throw Error('exact source/pose guard');
const out=work+'/native-paving',q={scope:'private actual matched native WebGL source/material A/B, no water optics changes, no owner parity or iPhone claim',status:'RUNNING',candidateSHA:manifest.candidateSHA,baseSHA:manifest.baseSHA,savedHero:sh(saved),hero,vp,startUTC:new Date().toISOString(),frames:{},errors:[],network:[]};fs.mkdirSync(out,{recursive:true});
const deadline=Date.now()+347000,remaining=()=>deadline-Date.now(),flush=()=>fs.writeFileSync(out+'/receipt.json',JSON.stringify(q,null,2)),log=(...a)=>{console.log(...a);flush()};
async function timed(label,f){let t=remaining(),id;if(t<=0)throw Error('exclusive slot expired '+label);return Promise.race([f(),new Promise((_,rej)=>id=setTimeout(()=>rej(Error('bounded timeout '+label)),Math.min(t,290000)))]).finally(()=>clearTimeout(id))}
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function diff(a,b){const x=PNG.sync.read(a),y=PNG.sync.read(b);if(x.width!==y.width||x.height!==y.height)throw Error('dimensions');let any=0,n=0,max=0,roi=0,outside=0;
 const [l,t,r,bottom]=ref.water_regions.find(x=>x.id==='near-submerged-cobbles').candidate_bbox;
 for(let i=0;i<x.data.length;i+=4){let d=Math.max(...[0,1,2].map(j=>Math.abs(x.data[i+j]-y.data[i+j])));if(d)any++;if(d>=3){n++;const k=i/4,u=(k%x.width+.5)/x.width,v=(Math.floor(k/x.width)+.5)/x.height;if(u>=l&&u<=r&&v>=t&&v<=bottom)roi++;else outside++;}max=Math.max(max,d)}return{changedAny:any,changed3:n,maxRGB:max,roiChanged3:roi,outsideROI3:outside,exact:any===0}}
(async()=>{let browser,c,p;try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
 c=await browser.newContext({offline:true,hasTouch:true,deviceScaleFactor:1,viewport:vp});p=await c.newPage();
 p.on('pageerror',e=>{q.errors.push(e.message);flush()});p.on('console',m=>{if(m.type()==='error'){q.errors.push(m.text());flush()}});p.on('request',r=>{if(/^https?:/.test(r.url())){q.network.push(r.url());flush()}});
 const check=()=>{if(q.errors.length||q.network.length)throw Error('native runtime error/network: '+q.errors.join('; '))};
 const call=(n,args=[])=>timed(n,()=>p.evaluate(([n,a])=>window[n](...a),[n,args]));
 const draw=()=>call('pose',hero);
 async function shot(name){let d=Buffer.from((await timed(name,()=>p.evaluate(()=>document.querySelector('canvas').toDataURL('image/png')))).split(',')[1],'base64');let x=PNG.sync.read(d);if(x.width!==vp.width||x.height!==vp.height)throw Error('frame dimension');q.frames[name]={sha:sh(d),rgba:sh(x.data),bytes:d.length};fs.writeFileSync(out+'/'+name+'.png',d);log('frame',name,sh(d).slice(0,12),remaining());check();return d}
 const s=()=>timed('physical source probe',()=>p.evaluate(()=>({paving:submergedPavingProbe(),route:testState.route,wet:testState.wetBounce,legacy:legacyMapProbe(),asset:assetMaterialProbe(),k4:testState.kioskStudyTransfer.visibility,tram:tramGuideProbe(),interior:tramInteriorProbe(),pane:paneNativeProbe(),cornice:corniceProbe(),capital:capitalProbe(),quay:quayProbe(),waterLevel:waterProbe().level,sourceMaps:testState.detail.finalSizes,cam:cameraState()})));
 log('start exact R19 OFF');const started=Date.now();await timed('goto',()=>p.goto(pathToFileURL(file).href+'?submerged-paving-base&submerged-paving-proof'));
 await timed('preview-ready',()=>p.waitForFunction(()=>testState?.previewReady||testState?.error,null,{timeout:Math.max(2,remaining())}));if(await p.evaluate(()=>testState.error))throw Error(await p.evaluate(()=>testState.error));
 await draw();await timed('worker-ready',()=>p.waitForFunction(()=>testState.ready||testState.error,null,{timeout:Math.max(2,remaining())}));if(await p.evaluate(()=>testState.error))throw Error(await p.evaluate(()=>testState.error));q.workerReadyMs=Date.now()-started;log('ready',q.workerReadyMs);
 await draw();const off=await shot('hero-off');q.offExact=diff(off,saved);q.offState=await s();log('exact frozen OFF',q.offExact);
 if(!q.offExact.exact||q.offState.paving.enabled||!q.offState.paving.originalMapPointersExact||!q.offState.paving.sourceReceiverExact||!q.offState.paving.sourceMapsSynchronized){q.status='REJECT_EXACT_R19_OFF';return;}
 await call('submergedPavingMode',[true]);await draw();const on=await shot('hero-on');q.onState=await s();q.onDiff=diff(off,on);
 q.protected=Object.fromEntries(Object.keys(q.offState).filter(k=>k!=='paving').map(k=>[k,eq(q.offState[k],q.onState[k])]));
 q.geometryExact=q.offState.paving.geometryDigest===q.onState.paving.geometryDigest;
 log('actual ON diff',q.onDiff,'protected',q.protected,'geometry',q.geometryExact);
 if(Object.values(q.protected).some(v=>!v)||!q.geometryExact||!q.onState.paving.enabled||!q.onState.paving.sourceMapsSynchronized||q.onDiff.roiChanged3<42){q.status='REJECT_ON_SCOPE_OR_INEFFECTIVE';return;}
 await call('submergedPavingMode',[false]);await draw();const reoff=await shot('hero-reoff');q.returnOff=diff(off,reoff).exact;
 await call('submergedPavingMode',[true]);await draw();const reon=await shot('hero-reon');q.returnOn=diff(on,reon).exact;
 if(!q.returnOff||!q.returnOn){q.status='REJECT_EXACT_RETURN';return;}
 q.status='SCOPED_HERO_AB';
 // Prove material is observed through existing below-water receiver, not a scene filter.
 if(remaining()>60000){
  await call('waterOptics',['transmission',false]);await draw();const a=await shot('transmission-disabled-paving-on');
  await call('submergedPavingMode',[false]);await draw();const b=await shot('transmission-disabled-paving-off');q.transmissionOffEquality=diff(a,b);
  await call('submergedPavingMode',[true]);await call('waterOptics',['transmission',true]);await draw();const rr=await shot('transmission-restored-hero');q.transmissionHeroReturn=diff(on,rr).exact;log('existing transfer negative',q.transmissionOffEquality,q.transmissionHeroReturn);
  if(!q.transmissionOffEquality.exact||!q.transmissionHeroReturn){q.status='REJECT_RECEIVER_SCOPE_OR_RETURN';return;}
  q.status='SCOPED_HERO_AB_TRANSFER';
 }
 if(remaining()>55000){
  // Source first hit from actual existing game, same frozen pose. Pick one true floor plate.
  let target;for(const [u,v] of [[.47469,.89937],[.46406,.88729],[.50656,.89937],[.45344,.88729],[.51719,.89937]]){let x=u*vp.width,y=v*vp.height,hit=await call('probeTap',[x,y]);if(hit?.startsWith('Broken flooded paving sector 1')){target={x,y,hit};break}}
  if(target){
   q.actualTapTarget=target;const before=await call('cameraState');await timed('real floor touch',()=>p.touchscreen.tap(target.x,target.y));q.actualTap=await call('submergedPavingInspectionState');
   if(q.actualTap.selected?.startsWith('Broken flooded paving sector 1')){
    await call('submergedPavingDrawInspection');const m0=await shot('tap-macro-on');
    await call('submergedPavingMode',[false]);await call('submergedPavingDrawInspection');const m1=await shot('tap-macro-off');q.actualMacroDiff=diff(m0,m1);
    await call('submergedPavingMode',[true]);await call('submergedPavingDrawInspection');const m2=await shot('tap-macro-reon');q.actualMacroReon=diff(m0,m2).exact;
    await call('submergedPavingInspectionLight',[145]);const ml=await shot('tap-macro-rotated-light');q.rotatedLightDifference=diff(m0,ml);
    await p.mouse.move(vp.width*.5,vp.height*.5);await p.mouse.down();await p.mouse.move(vp.width*.66,vp.height*.55,{steps:6});await p.mouse.up();q.actualOrbit=await call('submergedPavingDrawInspection');const rot=await shot('tap-orbit');q.orbitDifference=diff(ml,rot);
    await timed('real return touch',()=>p.touchscreen.tap(vp.width/2,vp.height/2));q.actualReturnState=await call('cameraState');q.actualTouchCameraReturn=eq(before,q.actualReturnState);
    await draw();const h=await shot('tap-return-hero');q.actualTouchHeroReturn=diff(h,on).exact;
    if(q.actualMacroDiff.changed3>100&&q.actualMacroReon&&q.rotatedLightDifference.changed3>100&&q.orbitDifference.changed3>100&&q.actualTouchCameraReturn&&q.actualTouchHeroReturn)q.status='SCOPED_HERO_TRANSFER_MACRO_TOUCH';
   }
  }
 }
 log('final scoped',q.status);
}catch(e){q.priorStatus=q.status;q.status='BLOCKED_OR_NEGATIVE';q.blocker=String(e);log(q.blocker)}finally{q.endUTC=new Date().toISOString();flush();if(c)await c.close().catch(()=>{});if(browser)await browser.close().catch(()=>{})}})().catch(e=>{console.error(e);process.exitCode=1})
