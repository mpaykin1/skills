// Run only with explicit exclusive Chromium slot. Same browser process, independent offline contexts, exact old R17 startup.
const {chromium}=require('playwright'),fs=require('fs'),crypto=require('crypto'),path=require('path'),{pathToFileURL}=require('url');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),dir=process.env.MATCHED_PROOF||'proof-r2-matched-baseline';fs.mkdirSync(dir,{recursive:true});
const frozen=JSON.parse(fs.readFileSync('frozen-art-contract-r16.json')),c=frozen.camera.landscape,h=[c.time,c.position,c.angles];
const specs=[
 {id:'true-r17',file:'../a02-city-depth-r17/Drowned-City-Surface-Forge-compact.html',sha:'8aea31166e434503f400ff266e13bb4eeef71648003ebb44b734b66d22ad9a5b',query:''},
 {id:'r2-all-off',file:'SOL-A02-Water-compact.html',sha:'7e8012aeefd441d33f034e20157c47e34224828dc40171838335376715c109ff',query:'?water-base&roof-base&clock-art-off&sol-base'}
];
const pre={id:'r18-before-water-off',file:'../a02-r18-sol-clock-roof-integration/SOL-A02-compact.html',sha:'f2f11d9cea6b36ae6ddd3546bc2eedfb0948d83aec72bf3c4cd33531262b447f',query:'?roof-base&clock-art-off&sol-base'};
const out={scope:'Fresh true R17 vs R2 all-source OFF; same Chromium process/config, exact old previewReady then frozen pose before final readiness. Separate contexts. No art acceptance.',viewport:c.viewport,camera:c,referenceArchivedPNG:'75510d319d8fa0f40c85173053f6255305947298adeb919a44b4f33271d48596',modes:{}};
const persist=()=>fs.writeFileSync(path.join(dir,'matched-baseline-proof.json'),JSON.stringify(out));
(async()=>{const b=await chromium.launch({executablePath:'/tmp/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 out.browserVersion=b.version();
 async function run(spec){const actual=sha(fs.readFileSync(spec.file));if(actual!==spec.sha)throw Error('artifact SHA mismatch '+spec.id);const context=await b.newContext({viewport:{width:c.viewport[0],height:c.viewport[1]},deviceScaleFactor:1,offline:true,hasTouch:true}),p=await context.newPage(),start=Date.now();const rec=out.modes[spec.id]={artifact:actual,query:spec.query,errors:[],network:[],frames:{}};
 p.on('pageerror',e=>rec.errors.push(e.message));p.on('console',m=>{if(m.type()==='error')rec.errors.push(m.text())});p.on('request',r=>{if(/^https?:/.test(r.url()))rec.network.push(r.url())});
 const timed=async(fn)=>{let id;return await Promise.race([fn(),new Promise((_,rej)=>id=setTimeout(()=>rej(Error('native frame deadline 240s')),240000))]).finally(()=>clearTimeout(id));};
 const pose=()=>timed(()=>p.evaluate(a=>window.pose(...a),h));
 try{
  await p.goto(pathToFileURL(path.resolve(spec.file)).href+spec.query);
  await p.waitForFunction(()=>testState?.previewReady||testState?.error,null,{timeout:295000});
  if(await p.evaluate(()=>testState.error))throw Error(await p.evaluate(()=>testState.error));await pose();rec.previewMs=Date.now()-start;
  await p.waitForFunction(()=>testState?.ready||testState?.error,null,{timeout:295000});
  if(await p.evaluate(()=>testState.error))throw Error(await p.evaluate(()=>testState.error));rec.readyMs=Date.now()-start;
  async function capture(name){await pose();const bytes=await timed(async()=>Buffer.from((await p.evaluate(()=>document.querySelector('canvas').toDataURL('image/png'))).split(',')[1],'base64'));const hash=sha(bytes);if(name==='hero')fs.writeFileSync(path.join(dir,spec.id+'.png'),bytes);rec.frames[name]=hash;persist();}
  await capture('hero');
  rec.state=await p.evaluate(()=>({architecture:testState.architecture,cityRelief:cityFacadeReliefProbe(),route:testState.route,tramArt:tramArtProbe(),tramArtMaps:tramArtMapProbe(),
   cableSource:testState.cableSource,masonry:testState.masonryLayer,clockTerrain:testState.clockTerrainContact,clockPier:testState.clockPierContact,clockRubble:testState.clockRubbleContact,
   surfaceDigest:testState.surfaceDigest,asset:testState.assetIntegration,bankCobbles:testState.bankCobbles,debrisGroundContacts:testState.debrisGroundContacts,
   weather:testState.weatherIntegration,localContrast:localContrastProbe(),windows:cityWindowProbe(),wetBounce:testState.wetBounce,legacyMaps:legacyMapProbe(),
   materialHashes:assetMaterialProbe(),staticBatch:testState.staticBatch,cityBatch:testState.cityBatch,materialInventory:materialInventory(),
   roof:window.roofFabricProbe?.(),clockArt:testState.clockArt,sol:window.solProbe?.()?.enabled,waterEnvelope:waterProbe().state.waveEnvelopeM,waterSize:waterProbe().state.reflectionTarget}));
  await capture('repeat');rec.repeatExact=rec.frames.hero===rec.frames.repeat;rec.totalMs=Date.now()-start;
 }catch(e){rec.errors.push(e.message)}finally{persist();await context.close();console.log(spec.id,rec.frames,rec.repeatExact,rec.errors,rec.network);}
 }
 try{
 for(const spec of specs)await run(spec);
 out.baselineMatchesArchived=out.modes['true-r17'].frames.hero===out.referenceArchivedPNG;
 out.freshSameProcessExact=out.modes['true-r17'].frames.hero===out.modes['r2-all-off'].frames.hero;
 // Optional third diagnostic requires explicit request, not automatic repeated work.
 if(process.env.INCLUDE_PREWATER==='1'&&!out.freshSameProcessExact){await run(pre);out.preWaterExactR17=out.modes[pre.id].frames.hero===out.modes['true-r17'].frames.hero;out.preWaterExactR2=out.modes[pre.id].frames.hero===out.modes['r2-all-off'].frames.hero;}
 }finally{persist();await b.close();console.log('matched',out.baselineMatchesArchived,out.freshSameProcessExact,out.preWaterExactR17,out.preWaterExactR2);if(!out.freshSameProcessExact||Object.values(out.modes).some(r=>r.errors.length||r.network.length||!r.repeatExact))process.exitCode=1;}
})().catch(e=>{console.error(e);process.exitCode=2});
