/* R19 exact-source combined candidate. No browser unless root grants this exclusive slot.
   Only offline actual WebGL frames. This QA script does not modify the HTML/art. */
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{pathToFileURL}=require('url');
const {assertFinitePose,resolveFrozenPose}=require('./frozen-pose-guard.cjs');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const home=__dirname;
const contract=JSON.parse(fs.readFileSync(path.join(home,'frozen-native-guards.json'))),warm=contract.warm;
const manifest=JSON.parse(fs.readFileSync(process.env.R19_MANIFEST||path.join(home,'..','evidence','R19-COMBINED-SOURCE-REBUILD.json'))),mode=process.env.MODE||'chain',quality=process.env.QUALITY||'compact',orientation=process.env.ORIENTATION||'landscape',portrait=orientation==='portrait';
if(!['chain','masks','default','live','geometry','inspection','motion'].includes(mode)||!['compact','hq'].includes(quality)||!['landscape','portrait'].includes(orientation))throw Error('bad mode/quality/orientation');
if((mode==='chain'||mode==='masks')&&(portrait||quality!=='compact'))throw Error('frozen comparator/mask evidence defined for compact 844x490 only; use native default/geometry/inspection in portrait');
const spec=contract.camera[orientation],hero=resolveFrozenPose(contract,orientation),vp={width:spec.viewport[0],height:spec.viewport[1]};
const file=process.env.R19_HTML||(()=>{throw Error('R19_HTML exact external artifact path required')})(),artifact=sha(fs.readFileSync(file));
if(artifact!==manifest.candidateOutputs[quality].sha256||fs.statSync(file).size!==manifest.candidateOutputs[quality].bytes)throw Error('wrong exact R19 candidate artifact');
const f=manifest.frozenComparators,c25=manifest.selectedDefault.includes('C25'),c13=manifest.selectedDefault.includes('C13'),offQuery=manifest.sourceModesOffQuery;
const chain=[['R2_ALL_OFF','c4b8d3077b319a3bd03d7422b61a1a747bc5c4f0279d2fad9c594b8490b52bac'],['R18_K4_ON',f.R18_K4_ON],['C10_ON',f.C10_ON],['C09_C15_C30_ON',f.C09_C15_C30_ON],['C24_ON',f.C24_ON],...(c25?[['C25_ON',f.C25_ON]]:[]),...(c13?[['C13_ON_PROSPECTIVE',f.C13_ON]]:[])];
if(chain.some(x=>!/^([0-9a-f]{64})$/.test(x[1]||'')))throw Error('missing exact comparator');
const wanted=chain.at(-1)[1],maskSpecs=[contract.wet_bounce_pair,...contract.source_pairs,...contract.optics_pairs,warm];
if(maskSpecs.length!==9||new Set(maskSpecs.map(s=>s.source_id)).size!==9)throw Error('frozen mask contract wrong');
const maskIds=process.env.MASK_IDS?.split(',').filter(Boolean)||maskSpecs.map(s=>s.source_id);if(maskIds.some(id=>!maskSpecs.some(s=>s.source_id===id)))throw Error('unknown frozen mask ID');const maskSubset=maskSpecs.filter(s=>maskIds.includes(s.source_id));
const plan={mode,quality,orientation,artifact,hero,vp,query:mode==='chain'?offQuery:'',chain,selectedMaskIds:maskIds,prospectiveCombinedHeroNote:manifest.provisionalCombinedHeroNote,expectedDefaultHero:quality==='compact'&&!portrait?wanted:null,originalSourceMasks:maskSpecs.map(s=>({id:s.source_id,maximumOutside:s.outside_max_ratio,minChanged:Math.max(5,vp.width*vp.height*.0001),thresholdRGB:3})),contractSHA:contract.originalContractSHA256,finiteGuardSHA:sha(fs.readFileSync(path.join(home,'frozen-pose-guard.cjs')))};
if(process.env.DRY_RUN==='1'){console.log(JSON.stringify(plan,null,2));process.exit(0);}
if(process.env.ROOT_EXCLUSIVE_CHROMIUM!=='YES')throw Error('ROOT_EXCLUSIVE_CHROMIUM required after explicit slot grant');
const {chromium}=require('playwright'),{PNG}=require('pngjs');
const dir=process.env.R19_NATIVE_OUT||(()=>{throw Error('R19_NATIVE_OUT external private directory required')})();fs.mkdirSync(dir,{recursive:true});const info=path.join(dir,'receipt.json'),q={...plan,status:'RUNNING',startUTC:new Date().toISOString(),scope:'actual fixed/native private QA only; no owner art/physical iPhone or criteria promotion',errors:[],network:[],frames:{},stages:[],sourceMasks:[]};const slotStart=Date.now(),slotMs=Math.min(330000,Number(process.env.SLOT_MS||330000)),rawFrames=new Map(),flush=()=>fs.writeFileSync(info,JSON.stringify(q,null,2));
const stage=(label,data={})=>{q.stages.push({label,UTC:new Date().toISOString(),...data});flush();console.log(mode,label,JSON.stringify(data).slice(0,300));};
async function timed(label,fn,max=295000){stage(label+'.begin');let t=Date.now(),id;max=Math.min(max,slotMs-(t-slotStart));if(max<=0)throw Error('EXCLUSIVE_SLOT_END '+label);try{const value=await Promise.race([fn(),new Promise((_,reject)=>id=setTimeout(()=>reject(new Error('BLOCKED_NATIVE_TIMEOUT '+label+' > '+max+'ms')),max))]);stage(label+'.end',{ms:Date.now()-t});return value;}finally{clearTimeout(id);}}
function differential(on,off,s){const a=PNG.sync.read(on),b=PNG.sync.read(off);if(a.width!==b.width||a.height!==b.height)throw Error('frozen viewport changed');let n=0,o=0,any=0;for(let y=0;y<a.height;y++)for(let x=0;x<a.width;x++){let i=4*(y*a.width+x),d=Math.max(...[0,1,2].map(k=>Math.abs(a.data[i+k]-b.data[i+k])));if(d)any++;if(d<3)continue;n++;let X=(x+.5)/a.width,Y=(y+.5)/a.height;if(!s.intended_masks.some(([l,t,r,b])=>l<=X&&X<=r&&t<=Y&&Y<=b))o++;}const minimum=Math.max(5,a.width*a.height*.0001),flags=[];if(n<minimum)flags.push('SOURCE_LIGHT_INEFFECTIVE');if(o/Math.max(n,1)>s.outside_max_ratio)flags.push('SOURCE_LIGHT_SPILL');return{source_id:s.source_id,changed_pixels:n,changedAny:any,outside_pixels:o,outside_ratio:o/Math.max(n,1),minimum,flags};}
function waterDiff(norm,on,off){let m=PNG.sync.read(norm),a=PNG.sync.read(on),b=PNG.sync.read(off),n=0,any=0,ge3=0,warm=0;for(let i=0;i<m.data.length;i+=4){let [r,g,bl]=m.data.subarray(i,i+3);if(!(g>205&&g>r+55&&g>bl+55))continue;n++;let d=[0,1,2].map(k=>a.data[i+k]-b.data[i+k]),v=Math.max(...d.map(Math.abs));if(v)any++;if(v<3)continue;ge3++;if(d[0]>d[1]&&d[1]>=d[2]&&d[0]>0)warm++;}return{normalMaskPixels:n,changedAny:any,changedGe3:ge3,warmPixels:warm};}
async function run(){
 let browser,context,p;
 try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});q.browser=browser.version();
 context=await browser.newContext({offline:true,hasTouch:true,deviceScaleFactor:1,viewport:vp});
 p=await context.newPage();
 p.on('pageerror',e=>{q.errors.push(e.message);flush()});p.on('console',m=>{if(m.type()==='error'){q.errors.push(m.text());flush()}});p.on('request',r=>{if(/^https?:/.test(r.url())){q.network.push(r.url());flush()}});
 const check=()=>{if(q.errors.length||q.network.length)throw Error('native page/console or network errors');};
 const draw=async(a=hero)=>{assertFinitePose(...a);return timed('actual.pose',()=>p.evaluate(z=>{if(!Number.isFinite(z[0])||!z[1].every(Number.isFinite)||!z[2].every(Number.isFinite))throw Error('INVALID_QA_INPUT');return pose(...z)},a));};
 const shot=async(name,keep=true)=>{const b=await timed('actual.readback.'+name,async()=>Buffer.from((await p.evaluate(()=>document.querySelector('canvas').toDataURL('image/png'))).split(',')[1],'base64'));const m=PNG.sync.read(b);if(m.width!==vp.width||m.height!==vp.height)throw Error('actual viewport mismatch');
 const hash=sha(b),rgba=sha(m.data);q.frames[name]={png:hash,rgba,bytes:b.length,viewport:[m.width,m.height]};if(keep&&!rawFrames.has(hash)){fs.writeFileSync(path.join(dir,hash+'.png'),b);rawFrames.set(hash,true);}flush();console.log('actual frame',name,hash);check();return b;};
 const exact=(a,b,msg)=>{if(a!==b)throw Error(msg+' actual='+a+' expected='+b);};
 const snap=()=>p.evaluate(()=>({camera:cameraState(),ready:testState.ready,detail:testState.detail,legacyMaps:legacyMapProbe(),route:testState.route,wetBounce:testState.wetBounce,kiosk:kioskStudyProbe().actualSourceState,water:waterProbe(),intrados:intradosProbe(),capital:capitalProbe(),quay:quayProbe(),cornice:corniceProbe(),tram:tramGuideProbe(),interior:typeof tramInteriorProbe==='function'?tramInteriorProbe():null,pane:typeof paneNativeProbe==='function'?paneNativeProbe():null,activeMaterials:materialInventory(),components:componentNames()}));
 const assertPose=()=>p.evaluate(()=>({camera:cameraState(),waterTime:waterProbe().time}));
 await p.goto(pathToFileURL(file).href+(mode==='chain'?offQuery:''));await timed('preview.ready',()=>p.waitForFunction(()=>testState?.previewReady||testState?.error,null,{timeout:295000}));if(await p.evaluate(()=>testState.error))throw Error(await p.evaluate(()=>testState.error));
 if(mode==='live'){await timed('ordinary.live.actual.ready',()=>p.waitForFunction(()=>testState.ready||testState.error,null,{timeout:295000}));const a=await p.evaluate(()=>({frames:testState.frames,time:waterProbe().time}));await timed('ordinary.live.frame.advance',()=>p.waitForFunction(a=>testState.frames>a.frames&&(waterProbe().time>a.time),a,{timeout:295000}));q.liveNativeStart=a;q.liveNativeEnd=await p.evaluate(()=>({frames:testState.frames,time:waterProbe().time}));await shot('ordinary-live-final');flush();}else await draw();await timed('worker.maps.ready',()=>p.waitForFunction(()=>testState.ready||testState.error,null,{timeout:295000}));if(await p.evaluate(()=>testState.error))throw Error(await p.evaluate(()=>testState.error));await draw();
 const pose0=await assertPose();exact(JSON.stringify(pose0.camera.pos),JSON.stringify(hero[1]),'fixed position');exact(pose0.camera.yaw,hero[2][0],'fixed yaw');exact(pose0.camera.pitch,hero[2][1],'fixed pitch');exact(pose0.waterTime,hero[0],'fixed phase');q.actualPose=pose0;flush();
 if(mode==='chain'){
   const a=await shot(chain[0][0]);exact(sha(a),chain[0][1],'all sources OFF comparator');q.baseSource=await timed('actual.allOff.probe',snap);flush();
   const changes=[()=>kioskStudyMode(true),()=>intradosMode(true),()=>tripleMode(true,true,true),()=>tramGuideMode(true),...(c25?[()=>tramInteriorMode(true)]:[]),...(c13?[()=>paneSourceMode(true)]:[])];
   for(let i=0;i<changes.length;i++){await timed('enable.'+chain[i+1][0],()=>p.evaluate(changes[i]));await draw();const b=await shot(chain[i+1][0]);exact(sha(b),chain[i+1][1],chain[i+1][0]+' comparator');}
   q.selectedSource=await timed('actual.allOn.probe',snap);if(c13&&(q.selectedSource.pane?.batch?.selectedTriangles!==152||!q.selectedSource.pane?.hero?.negativeControl||q.selectedSource.pane?.hero?.positiveCount!==6))throw Error('actual C13 source rays/owner negative fail');exact(JSON.stringify(q.selectedSource.legacyMaps),JSON.stringify(q.baseSource.legacyMaps),'source maps');flush();
   // Source exact reverse chain, then exact re-ON. No thresholds adjusted.
   const reverse=[...(c13?[()=>paneSourceMode(false)]:[]),...(c25?[()=>tramInteriorMode(false)]:[]),()=>tramGuideMode(false),()=>tripleMode(false,false,false),()=>intradosMode(false),()=>kioskStudyMode(false)];
   for(let i=0;i<reverse.length;i++){await timed('disable.'+chain[chain.length-1-i][0],()=>p.evaluate(reverse[i]));await draw();const b=await shot('reverse-'+chain[chain.length-2-i][0],false);exact(sha(b),chain[chain.length-2-i][1],'reverse comparator');}
   for(let i=0;i<changes.length;i++)await timed('re-enable.'+chain[i+1][0],()=>p.evaluate(changes[i]));
   await draw();exact(sha(await shot('chain-reon',false)),wanted,'all ON reversion');q.chainVerified=true;flush();
 }else{
   const on=await shot('hero');
   if(quality==='compact'&&!portrait)exact(sha(on),wanted,'normal default exact selected ON comparator');
   q.selectedSource=await timed('actual.default.probe',snap);flush();check();
   if(mode==='masks'){
      q.initialHero=sha(on);
      for(const s of maskSubset){
        const n=s.source_id;const toggler=arg=>{const [n,on,warmID]=arg;if(n===warmID)return localContrastSource('warm',on);if(['wet-bounce','kiosk','cold-arch','cold-tram'].includes(n))return semanticSource(n,on);return waterOptics(n,on);};
        // Actual negative and exact source revert, using unchanged original frozen masks/differential.
        await timed(n+'.off',()=>p.evaluate(toggler,[n,false,warm.source_id]));await draw();const off=await shot(n+'-off');
        await timed(n+'.reon',()=>p.evaluate(toggler,[n,true,warm.source_id]));await draw();const re=await shot(n+'-reon',false);
        const d=differential(on,off,s);d.exactReon=sha(on)===sha(re);q.sourceMasks.push(d);flush();
        if(d.flags.length||!d.exactReon||(n===warm.source_id&&d.outside_pixels!==0)||(n==='wet-bounce'&&d.changed_pixels<42))throw Error('FROZEN_NATIVE_GATE '+JSON.stringify(d));
      }
      q.subsetVerified=true;q.allEightAndWarmVerified=maskSubset.length===9;
   }else if(mode==='geometry'){
      for(const m of ['neutral','silhouette','depth']){q[m]=await timed('actual.geometry.'+m,()=>p.evaluate(m=>geometryView(m),m));await shot(m);}
      q.semantic=await timed('actual.semanticAssets',()=>p.evaluate(()=>semanticAssetView()));await shot('semantic-assets');
      q.city=await timed('actual.cityLayerIds',()=>p.evaluate(()=>cityLayerIdView()));await shot('city-layer-ids');
      q.overlay=await timed('actual.overlay',()=>p.evaluate(()=>geometryOverlay()));await shot('geometry-overlay');
      await draw();exact(sha(await shot('geometry-return',false)),sha(on),'geometry inspection return');
      if(process.env.C13_PAIR==='1'&&c13){
        const target=await timed('actual.C13.macro.target',()=>p.evaluate(()=>paneMacroTarget()));assertFinitePose(...target.camera);
        q.paneMacroTarget=target;await draw(target.camera);q.paneMacroOnProbe=await timed('C13.macroOn.probe',()=>p.evaluate(()=>paneNativeProbe()));
        await shot('C13-macro-on');q.paneSideOn=await timed('C13.sideOn.actual',()=>p.evaluate(()=>paneInspectSide()));await shot('C13-side-on');
        await timed('C13.source.off',()=>p.evaluate(()=>paneSourceMode(false)));await draw(target.camera);q.paneMacroOffProbe=await timed('C13.macroOff.probe',()=>p.evaluate(()=>paneNativeProbe()));
        await shot('C13-macro-off');q.paneSideOff=await timed('C13.sideOff.actual',()=>p.evaluate(()=>paneInspectSide()));await shot('C13-side-off');
        await timed('C13.source.reon',()=>p.evaluate(()=>paneSourceMode(true)));await draw(target.camera);exact(sha(await shot('C13-macro-reon',false)),q.frames['C13-macro-on'].png,'C13 actual macro reON');
        q.paneSideReon=await timed('C13.sideReon.actual',()=>p.evaluate(()=>paneInspectSide()));exact(sha(await shot('C13-side-reon',false)),q.frames['C13-side-on'].png,'C13 actual side reON');
        if(q.paneMacroOnProbe.batch.selectedTriangles!==152||q.paneMacroOffProbe.batch.selectedTriangles!==19||q.frames['C13-side-on'].png===q.frames['C13-side-off'].png)throw Error('C13 actual selected geometry missing');
        await draw();exact(sha(await shot('C13-hero-return',false)),sha(on),'C13 actual hero reON');
      }

   }else if(mode==='inspection'){
      const targets=(process.env.INSPECT_PREFIXES||'flooded ticket kiosk;original damaged tram body;fallen station clock;arcade pier').split(';').filter(Boolean);
      const angles=[[0,0],[Math.PI/2,0],[Math.PI,0],[-Math.PI/2,0],[0,1.2],[0,-1.2]];
      q.inspections=[];
      for(const prefix of targets){
        await draw();const pre=await p.evaluate(()=>cameraState());
        const hit=await timed('actual.ray.find.'+prefix,()=>p.evaluate(prefix=>{for(let y=15;y<innerHeight-10;y+=13)for(let x=10;x<innerWidth-10;x+=13){let r=probeTap(x,y);if(r?.startsWith(prefix))return{x,y,r}}return null},prefix));
        if(!hit){q.inspections.push({prefix,blocked:'no actual visible ray hit in frozen camera'});flush();continue;}
        await p.touchscreen.tap(hit.x,hit.y);const selected=await p.evaluate(()=>cameraState());if(!selected.inspect||!Number.isFinite(selected.dist))throw Error('actual touch failed '+prefix);
        const sides=[];for(let i=0;i<angles.length;i++){await timed('inspect.pose.'+prefix+'.'+i,()=>p.evaluate(z=>inspectPose(...z),[...angles[i],selected.dist]));sides.push(sha(await shot(prefix+'-side'+i)));}
        await timed('inspect.macro.'+prefix,()=>p.evaluate(d=>inspectPose(.85,.28,d*.52),selected.dist));const macro=sha(await shot(prefix+'-macro'));
        await p.touchscreen.tap(vp.width/2,vp.height/2);const returned=await p.evaluate(()=>cameraState());await draw();const restored=sha(await shot(prefix+'-return',false));const r={prefix,hit,selected,sides,distinct:new Set(sides).size,macro,stateReturn:JSON.stringify(pre)===JSON.stringify(returned),pixelReturn:restored===sha(on)};q.inspections.push(r);flush();if(!r.stateReturn||!r.pixelReturn||r.distinct!==6)throw Error('real inspection or return mismatch '+prefix);
      }
      q.inspectionScope='sampled actual visible components; Q04 every object NOT claimed';
   }else if(mode==='motion'){
      q.motion=[];const times=[hero[0],hero[0]+.125,hero[0]+.25,hero[0]+.5];
      for(const t of times){await draw([t,hero[1],hero[2]]);const frame=sha(await shot('motion-'+t));const state=await assertPose();exact(state.waterTime,t,'motion time');q.motion.push({t,frame,state});flush();}
      if(new Set(q.motion.map(m=>m.frame)).size!==times.length)throw Error('actual motion frames unchanged');
      await draw();exact(sha(await shot('motion-return',false)),sha(on),'motion return');q.motionScope='actual sampled temporal frames, not physical-device FPS or complete motion review';
   }else if(mode==='default'||mode==='live'){
      // Normal startup, post-worker actual fixed frame captured; no live motion claim until motion mode.
      q.document=await p.evaluate(()=>({canvas:[document.querySelector('canvas').width,document.querySelector('canvas').height],viewport:[innerWidth,innerHeight],scroll:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],buttons:document.querySelectorAll('button').length,state:testState.ready,memory:performance.memory?{usedJSHeapSize:performance.memory.usedJSHeapSize,totalJSHeapSize:performance.memory.totalJSHeapSize}:null}));
      if(q.document.scroll[0]>vp.width||q.document.scroll[1]>vp.height)throw Error('mobile viewport overflow');
   }
 }
 check();q.status='SCOPED_NATIVE_CAPTURED';flush();
 }catch(e){q.status='BLOCKED_OR_REJECTED';q.blocker=String(e);stage('blocked',{error:q.blocker});process.exitCode=2;}
 finally{q.endUTC=new Date().toISOString();flush();if(context)await context.close().catch(()=>{});if(browser)await browser.close();}
}
run().catch(e=>{q.status='FATAL';q.blocker=String(e);flush();process.exitCode=2;});
