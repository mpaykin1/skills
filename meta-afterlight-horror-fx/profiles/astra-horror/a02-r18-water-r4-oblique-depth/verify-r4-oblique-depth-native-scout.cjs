// Exclusive Chromium slot REQUIRED. No acceptance gate changes. All real raster captures; no synthesized masks.
const {chromium}=require('playwright'),fs=require('fs'),crypto=require('crypto'),zlib=require('zlib'),{PNG}=require('pngjs'),path=require('path'),{pathToFileURL}=require('url');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),file='SOL-A02-Water-Oblique-Depth-Diagnostic-compact.html',original='SOL-A02-Water-compact.html';
const exactDiag='946f8fb1dbb65e13922e4e204c81a026191c2c0c5cfe5a25d43d0bb8c802e90f',exactOriginal='38cf33ced83caa0e002e87a2502f35730c33e86206c8b1520006a09d5417b513';
if(sha(fs.readFileSync(file))!==exactDiag||sha(fs.readFileSync(original))!==exactOriginal)throw Error('artifact mismatch');
const contract=JSON.parse(fs.readFileSync('frozen-art-contract-r16.json')),camera=contract.camera.landscape,W=camera.viewport[0],H=camera.viewport[1],h=[camera.time,camera.position,camera.angles];
const d=process.env.COVERAGE_PROOF||'proof-r4-oblique-depth-scout',bin=path.join(d,'native-rgba.bin'),json=path.join(d,'native-proof.json');fs.mkdirSync(d,{recursive:true});fs.writeFileSync(bin,'');
const out={scope:'Actual lamp mirror-only old filter/unfiltered and new physically metric opaque depth candidate. Old R3 exact fallback guards, no art or 85 acceptance.',original:exactOriginal,diagnostic:exactDiag,camera,errors:[],network:[],frames:{},records:[],bytes:0,coverage:null};
const raw=[],byHash=new Map();function persist(){fs.writeFileSync(json,JSON.stringify(out))}
function record(name,png){const hash=sha(png);let i=byHash.get(hash);if(i===undefined){const p=PNG.sync.read(png);if(p.width!==W||p.height!==H)throw Error('wrong frame viewport');const bytes=Buffer.from(p.data);let payload=zlib.deflateSync(bytes,{level:6}),base=null;
 for(let j=0;j<raw.length;j++){let delta=Buffer.allocUnsafe(bytes.length);for(let k=0;k<bytes.length;k++)delta[k]=bytes[k]^raw[j][k];let z=zlib.deflateSync(delta,{level:6});if(z.length<payload.length){payload=z;base=j}}
 i=raw.length;raw.push(bytes);byHash.set(hash,i);out.records.push({id:i,name,pngSHA256:hash,rgbaSHA256:sha(bytes),shape:[H,W,4],offset:out.bytes,bytes:payload.length,base});out.bytes+=payload.length;fs.appendFileSync(bin,payload)}
 out.frames[name]={record:i,pngSHA256:hash};persist();console.log(name,hash,out.bytes);return hash;
}
const expectedOn='713b72e1b7b912612029946d8f46d8de7f6556690a671b201cd093e87aca225a',expectedOff='fe2ea27061e83419689064441430b95ef8c937a1235a7fcc6878775b1b4b3987';
(async()=>{const browser=await chromium.launch({executablePath:'/tmp/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});let c;const start=Date.now();out.browser=browser.version();
try{
 c=await browser.newContext({viewport:{width:W,height:H},deviceScaleFactor:1,offline:true,hasTouch:true});const p=await c.newPage();
 p.on('pageerror',e=>out.errors.push(e.message));p.on('console',m=>{if(m.type()==='error')out.errors.push(m.text())});p.on('request',r=>{if(/^https?:/.test(r.url()))out.network.push(r.url())});
 const timed=async fn=>{let timer;return await Promise.race([fn(),new Promise((_,rej)=>timer=setTimeout(()=>rej(Error('native frame deadline240s')),240000))]).finally(()=>clearTimeout(timer))};
 const pose=()=>timed(()=>p.evaluate(a=>window.pose(...a),h));
 await p.goto(pathToFileURL(path.resolve(file)).href);await p.waitForFunction(()=>testState?.previewReady||testState?.error,null,{timeout:295000});
 if(await p.evaluate(()=>testState.error))throw Error(await p.evaluate(()=>testState.error));await pose();out.previewMs=Date.now()-start;
 await p.waitForFunction(()=>testState?.ready||testState?.error,null,{timeout:295000});if(await p.evaluate(()=>testState.error))throw Error(await p.evaluate(()=>testState.error));out.readyMs=Date.now()-start;
 const cap=async n=>{await pose();return record(n,await timed(async()=>Buffer.from((await p.evaluate(()=>document.querySelector('canvas').toDataURL('image/png'))).split(',')[1],'base64')))};
 const toggle=(f,n,on)=>timed(()=>p.evaluate(([f,n,on])=>window[f](n,on),[f,n,on]));
 const source=(name,on)=>toggle('solReflectionSource',name,on),feature=(name,on)=>toggle('solWaterFeature',name,on),getState=()=>p.evaluate(()=>solReflectionSource('lamp-depth-split-state'));
 out.verifiedStates={};
 const state=async(name,mirror,local,filter,metric)=>{let s=await getState();out.verifiedStates[name]=s;persist();if(!s||s.mirrorEnabled!==mirror||s.localEnabled!==local||s.depthFilterEnabled!==filter||s.metricDepthEnabled!==metric)throw Error('unexpected source state '+name);};
 await state('metric-on-normal',true,true,true,true);const candidate=await cap('metric-on-normal');
 out.actualMetricProjection=await p.evaluate(()=>waterProbe().state.mirrorMetricDepth);persist();
 if(!out.actualMetricProjection?.projection||!out.actualMetricProjection?.inverse)throw Error('actual virtual oblique projection not present');
 // Exact original R3 normal and previously split negatives are mandatory.
 await feature('mirrorMetricDepth',false);await state('legacy-normal',true,true,true,false);
 const legacy=await cap('legacy-normal');if(legacy!==expectedOn)throw Error('metric OFF differs from original R3');
 await source('lamp-local-diagnostic',false);await state('legacy-filtered-mirror-on',true,false,true,false);
 const oldMirror=await cap('legacy-filtered-mirror-on');if(oldMirror!=='f581136a3b0fe8f90bd2eca37cd5e9ef2ed5e9a572001b0841b447c18524d4fd')throw Error('old filtered mirror-only differs from prior R3 split');
 await source('lamp-mirror-diagnostic',false);await state('legacy-filtered-background',false,false,true,false);
 const oldBg=await cap('legacy-filtered-background');if(oldBg!==expectedOff)throw Error('old filtered both-off differs from prior R3 split');
 // Causal old-filter diagnostic. Depth bypass is QA only, never selected as a fix.
 await feature('depthFilter',false);await state('unfiltered-background',false,false,false,false);const unfilteredBg=await cap('unfiltered-background');
 await source('lamp-mirror-diagnostic',true);await state('unfiltered-mirror-on',true,false,false,false);const unfilteredMirror=await cap('unfiltered-mirror-on');
 // Real metric-depth candidate at original thresholds and filter enabled.
 await feature('depthFilter',true);await feature('mirrorMetricDepth',true);await state('metric-filtered-mirror-on',true,false,true,true);const metricMirror=await cap('metric-filtered-mirror-on');
 await source('lamp-mirror-diagnostic',false);await state('metric-filtered-background',false,false,true,true);const metricBg=await cap('metric-filtered-background');
 await source('lamp',true);await state('metric-normal-restored',true,true,true,true);const restore=await cap('metric-normal-restored');
 out.coverage={normalRestoreExact:restore===candidate,legacyNormalExact:legacy===expectedOn,legacyMirrorOnlyExact:true,legacyNegativeExact:oldBg===expectedOff,metricChanged:candidate!==legacy,unfilteredLampDistinct:unfilteredMirror!==unfilteredBg,metricLampDistinct:metricMirror!==metricBg,scope:'Native causal mirror lamp-only filtered/unfiltered, corrected metric depth still opaque receiver; no art acceptance.'};
 if(!out.coverage.normalRestoreExact)throw Error('metric normal restoration differs');
 out.totalMs=Date.now()-start;
}catch(e){out.errors.push(e.message)}finally{out.archiveSHA256=sha(fs.readFileSync(bin));persist();if(c)await c.close();await browser.close();console.log(JSON.stringify({errors:out.errors,network:out.network,coverage:out.coverage,archiveBytes:out.bytes}));if(out.errors.length||out.network.length||!out.coverage?.normalRestoreExact)process.exitCode=1;}})().catch(e=>{console.error(e);process.exitCode=2});
