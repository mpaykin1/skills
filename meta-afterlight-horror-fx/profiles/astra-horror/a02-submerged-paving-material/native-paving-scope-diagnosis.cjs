/* Source attribution only; exact previous artifact, no material/optics code edits.
   Exclusive root approval required. */
const {chromium}=require('playwright'),{PNG}=require('pngjs'),fs=require('fs'),crypto=require('crypto'),{pathToFileURL}=require('url');
if(process.env.ROOT_EXCLUSIVE_CHROMIUM!=='YES')throw Error('exclusive grant required');
const sh=b=>crypto.createHash('sha256').update(b).digest('hex'),dir=process.env.A02_WORKDIR||__dirname,prior=JSON.parse(fs.readFileSync(dir+'/native-paving/receipt.json')),file=dir+'/R19-paving-candidate-compact.html',saved=fs.readFileSync(dir+'/native-paving/hero-off.png'),expectedOn=fs.readFileSync(dir+'/native-paving/hero-on.png'),hero=prior.hero,vp=prior.vp;
if(prior.status!=='REJECT_RECEIVER_SCOPE_OR_RETURN'||sh(fs.readFileSync(file))!==prior.candidateSHA||sh(saved)!==prior.frames['hero-off'].sha||sh(expectedOn)!==prior.frames['hero-on'].sha)throw Error('exact previous negative control required');
const targetDir=dir+'/native-paving-scope-diagnosis',q={status:'RUNNING',scope:'actual direct-fringe diagnostic of preserved exact transfer-negative; no thresholds, source or material changes',candidateSHA:prior.candidateSHA,startUTC:new Date().toISOString(),frames:{},errors:[],network:[]};fs.mkdirSync(targetDir,{recursive:true});
const deadline=Date.now()+347000,remain=()=>deadline-Date.now(),flush=()=>fs.writeFileSync(targetDir+'/receipt.json',JSON.stringify(q,null,2)),log=(...a)=>{console.log(...a);flush()};
async function timed(label,f){let a=remain(),id;if(a<=0)throw Error('exclusive end '+label);return Promise.race([f(),new Promise((_,r)=>id=setTimeout(()=>r(Error('timeout '+label)),Math.min(a,290000)))]).finally(()=>clearTimeout(id))}
function dif(a,b){let x=PNG.sync.read(a),y=PNG.sync.read(b),pixels=new Map();for(let i=0;i<x.data.length;i+=4){let d=[0,1,2].map(k=>x.data[i+k]-y.data[i+k]),v=Math.max(...d.map(Math.abs));if(v)pixels.set(i/4,{d,v})}return pixels}
function compare(a,b){let d=dif(a,b);return{changedAny:d.size,changed3:[...d.values()].filter(x=>x.v>=3).length,max:Math.max(0,...[...d.values()].map(x=>x.v)),exact:!d.size}}
function compareResidual(actual,base){let a=actual,b=base,missing=[],added=[],different=[];for(const [i,d] of b){if(!a.has(i)){missing.push({i,v:d.v});continue}if(a.get(i).d.some((x,k)=>x!==d.d[k]))different.push({i,v:d.v,next:a.get(i).v})}for(const [i,d]of a)if(!b.has(i))added.push({i,v:d.v});
return{baselineCount:b.size,actualCount:a.size,missing,added,different,exactDeltaMap:!missing.length&&!added.length&&!different.length}}
(async()=>{let b,c,p;try{
 b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']});
 c=await b.newContext({offline:true,hasTouch:true,deviceScaleFactor:1,viewport:vp});p=await c.newPage();p.on('pageerror',e=>{q.errors.push(e.message);flush()});p.on('console',m=>{if(m.type()==='error'){q.errors.push(m.text());flush()}});p.on('request',r=>{if(/^https?:/.test(r.url()))q.network.push(r.url())});
 const call=(n,a=[])=>timed(n,()=>p.evaluate(([n,a])=>window[n](...a),[n,a])),draw=()=>call('pose',hero);
 const shot=async(n)=>{const a=Buffer.from((await timed(n,()=>p.evaluate(()=>document.querySelector('canvas').toDataURL('image/png')))).split(',')[1],'base64');const z=PNG.sync.read(a);q.frames[n]={sha:sh(a),rgba:sh(z.data)};fs.writeFileSync(targetDir+'/'+n+'.png',a);log(n,sh(a).slice(0,12),remain());if(q.errors.length||q.network.length)throw Error('runtime/network');return a}
 const start=Date.now();await timed('goto',()=>p.goto(pathToFileURL(file).href+'?submerged-paving-base&submerged-paving-proof'));await timed('preview',()=>p.waitForFunction(()=>testState?.previewReady||testState?.error,null,{timeout:remain()}));if(await p.evaluate(()=>testState.error))throw Error(await p.evaluate(()=>testState.error));await draw();
 await timed('worker-ready',()=>p.waitForFunction(()=>testState.ready||testState.error,null,{timeout:remain()}));if(await p.evaluate(()=>testState.error))throw Error(await p.evaluate(()=>testState.error));q.readyMs=Date.now()-start;await draw();const off=await shot('cold-r19-off');if(!compare(off,saved).exact)throw Error('cold prior exact OFF mismatch');
 await call('submergedPavingMode',[true]);await draw();const on=await shot('cold-candidate-on');if(!compare(on,expectedOn).exact)throw Error('candidate exact ON mismatch');
 const baseResidual=dif(fs.readFileSync(dir+'/native-paving/transmission-disabled-paving-on.png'),fs.readFileSync(dir+'/native-paving/transmission-disabled-paving-off.png'));
 await call('waterOptics',['transmission',false]);await call('waterOptics',['reflection',false]);await draw();const bothOn=await shot('both-optical-paths-disabled-on');
 await call('submergedPavingMode',[false]);await draw();const bothOff=await shot('both-optical-paths-disabled-off');
 q.bothOffAgainstPriorResidual=compareResidual(dif(bothOn,bothOff),baseResidual);
 await call('waterOptics',['debug-fresnel',true]);await draw();const debugOff=await shot('material-independent-water-debug-off');
 await call('submergedPavingMode',[true]);await draw();const debugOn=await shot('material-independent-water-debug-on');
 // Water shader mode 1 returns vec3(fresnel), never sampled stone radiance.
 q.debugAgainstBothDisabled=compareResidual(dif(debugOn,debugOff),dif(bothOn,bothOff));
 q.debugAgainstPriorResidual=compareResidual(dif(debugOn,debugOff),baseResidual);
 log('source fringe exact?',q.bothOffAgainstPriorResidual,q.debugAgainstBothDisabled);
 await call('waterOptics',['debug-fresnel',false]);await call('waterOptics',['reflection',true]);await call('waterOptics',['transmission',true]);await draw();const restored=await shot('restored-exact-native-on');q.returnOn=compare(restored,on).exact;
 if(!q.returnOn)throw Error('exact optical state return failed');
 if(!q.bothOffAgainstPriorResidual.exactDeltaMap||!q.debugAgainstBothDisabled.exactDeltaMap){q.status='HOLD_SOURCE_PATH_UNRESOLVED';return}
 q.status='SCOPED_DIRECT_FRINGE_ATTRIBUTED';
 if(remain()>55000){
 let target;for(const [u,v]of [[.47469,.89937],[.46406,.88729],[.50656,.89937],[.45344,.88729],[.51719,.89937]]){let x=u*vp.width,y=v*vp.height,hit=await call('probeTap',[x,y]);if(hit?.startsWith('Broken flooded paving sector 1')){target={x,y,hit};break}}
 if(!target){q.status='HOLD_REAL_TAP_TARGET';return}
 q.target=target;const camera=await call('cameraState');await timed('actual touch',()=>p.touchscreen.tap(target.x,target.y));q.inspection=await call('submergedPavingInspectionState');if(!q.inspection.selected?.startsWith('Broken flooded paving sector 1')){q.status='HOLD_REAL_TAP';return}
 await call('submergedPavingDrawInspection');const mOn=await shot('actual-tap-near-on');await call('submergedPavingMode',[false]);await call('submergedPavingDrawInspection');const mOff=await shot('actual-tap-near-off');q.macroDiff=compare(mOn,mOff);
 await call('submergedPavingMode',[true]);await call('submergedPavingDrawInspection');q.macroExactReon=compare(mOn,await shot('actual-tap-near-reon')).exact;
 const d=q.inspection.dist,an=q.inspection.view.angle,el=q.inspection.view.el;await call('inspectPose',[an,el,d*1.8]);const far=await shot('actual-inspect-far-on');await call('submergedPavingMode',[false]);await call('submergedPavingDrawInspection');q.farDiff=compare(far,await shot('actual-inspect-far-off'));await call('submergedPavingMode',[true]);await call('inspectPose',[an,el,d]);q.nearExactReturn=compare(mOn,await shot('actual-inspect-near-return')).exact;
 await call('submergedPavingInspectionLight',[145]);const lit=await shot('actual-rotated-light');q.rotatedLightDiff=compare(mOn,lit);
 await p.mouse.move(vp.width*.5,vp.height*.5);await p.mouse.down();await p.mouse.move(vp.width*.66,vp.height*.54,{steps:5});await p.mouse.up();q.orbitState=await call('submergedPavingDrawInspection');q.orbitDiff=compare(lit,await shot('actual-orbit'));
 await timed('actual return touch',()=>p.touchscreen.tap(vp.width/2,vp.height/2));q.touchReturn=JSON.stringify(camera)===JSON.stringify(await call('cameraState'));await draw();q.exactHeroReturn=compare(on,await shot('actual-touch-return-hero')).exact;
 if(q.macroDiff.changed3>100&&q.macroExactReon&&q.farDiff.changed3>100&&q.nearExactReturn&&q.rotatedLightDiff.changed3>100&&q.orbitDiff.changed3>100&&q.touchReturn&&q.exactHeroReturn)q.status='SCOPED_DIRECT_FRINGE_AND_REAL_INSPECTION';
 }
 log('final',q.status);
}catch(e){q.priorStatus=q.status;q.status='BLOCKED_OR_NEGATIVE';q.error=String(e);log(q.error)}finally{q.endUTC=new Date().toISOString();flush();if(c)await c.close().catch(()=>{});if(b)await b.close().catch(()=>{})}})().catch(e=>{console.error(e);process.exitCode=1})
