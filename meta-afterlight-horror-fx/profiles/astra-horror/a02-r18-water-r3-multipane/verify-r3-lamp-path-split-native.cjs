// Exclusive Chromium slot REQUIRED. No acceptance gate changes. All real raster captures; no synthesized masks.
const {chromium}=require('playwright'),fs=require('fs'),crypto=require('crypto'),zlib=require('zlib'),{PNG}=require('pngjs'),path=require('path'),{pathToFileURL}=require('url');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),file='SOL-A02-Water-Lamp-Path-Diagnostic-compact.html',original='SOL-A02-Water-compact.html';
const exactDiag='446e2b0ba600ebac1f7e62e52b904decae8cd812eead4c3d088545cfa9467058',exactOriginal='ab32c0968b62fdefeb2539f8de50258a6fc982ae5b3a9f6b42fe3ff639a90556';
if(sha(fs.readFileSync(file))!==exactDiag||sha(fs.readFileSync(original))!==exactOriginal)throw Error('artifact mismatch');
const contract=JSON.parse(fs.readFileSync('frozen-art-contract-r16.json')),camera=contract.camera.landscape,W=camera.viewport[0],H=camera.viewport[1],h=[camera.time,camera.position,camera.angles];
const d=process.env.COVERAGE_PROOF||'proof-r3-lamp-path-split',bin=path.join(d,'native-rgba.bin'),json=path.join(d,'native-proof.json');fs.mkdirSync(d,{recursive:true});fs.writeFileSync(bin,'');
const out={scope:'Independent actual reflected lamp mirror vs analytic lobe path. Exact original R3 ON and combined negative required, no production/art gate change.',original:exactOriginal,diagnostic:exactDiag,camera,errors:[],network:[],frames:{},records:[],bytes:0,coverage:null};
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
 const source=(name,on)=>toggle('solReflectionSource',name,on),getState=()=>p.evaluate(()=>solReflectionSource('lamp-path-split-state'));
 out.verifiedStates={};
 const state=async(name,mirror,local)=>{let s=await getState();out.verifiedStates[name]=s;persist();if(!s||s.mirrorEnabled!==mirror||s.localEnabled!==local)throw Error('unexpected split path state '+name);};
 await state('normal-on',true,true);const on=await cap('normal-on');if(on!==expectedOn)throw Error('diagnostic default differs from original R3');
 await source('lamp-mirror-diagnostic',false);await state('mirror-off',false,true);const mirrorOff=await cap('mirror-off');
 await source('lamp-mirror-diagnostic',true);await state('mirror-restored',true,true);const mirrorRestore=await cap('mirror-restored');if(mirrorRestore!==on)throw Error('mirror restoration differs');
 await source('lamp-local-diagnostic',false);await state('local-off',true,false);const localOff=await cap('local-off');
 await source('lamp-mirror-diagnostic',false);await state('both-split-off',false,false);const bothOff=await cap('both-split-off');if(bothOff!==expectedOff)throw Error('independent both OFF differs from original combined lamp negative');
 await source('lamp',true);await state('normal-restored',true,true);const restore=await cap('normal-restored');
 out.coverage={normalRestoreExact:restore===on,combinedNegativeExact:bothOff===expectedOff,mirrorDistinct:mirrorOff!==on&&mirrorOff!==bothOff,localDistinct:localOff!==on&&localOff!==bothOff,scope:'Actual separated path contribution in final rendered encoded color, not radiometric flux; old artistic gates unchanged.'};
 if(!out.coverage.normalRestoreExact)throw Error('full restoration differs');
 out.totalMs=Date.now()-start;
}catch(e){out.errors.push(e.message)}finally{out.archiveSHA256=sha(fs.readFileSync(bin));persist();if(c)await c.close();await browser.close();console.log(JSON.stringify({errors:out.errors,network:out.network,coverage:out.coverage,archiveBytes:out.bytes}));if(out.errors.length||out.network.length||!out.coverage?.normalRestoreExact)process.exitCode=1;}})().catch(e=>{console.error(e);process.exitCode=2});
