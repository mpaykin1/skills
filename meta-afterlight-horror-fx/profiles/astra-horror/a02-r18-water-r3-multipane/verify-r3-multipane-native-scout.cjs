// Exclusive Chromium slot REQUIRED. No acceptance gate changes. All real raster captures; no synthesized masks.
const {chromium}=require('playwright'),fs=require('fs'),crypto=require('crypto'),zlib=require('zlib'),{PNG}=require('pngjs'),path=require('path'),{pathToFileURL}=require('url');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),file='SOL-A02-Water-compact.html',original='../a02-r18-sol-clock-roof-water-r2-cpu/SOL-A02-Water-compact.html';
const exactDiag='ab32c0968b62fdefeb2539f8de50258a6fc982ae5b3a9f6b42fe3ff639a90556',exactOriginal='7e8012aeefd441d33f034e20157c47e34224828dc40171838335376715c109ff';
if(sha(fs.readFileSync(file))!==exactDiag||sha(fs.readFileSync(original))!==exactOriginal)throw Error('artifact mismatch');
const contract=JSON.parse(fs.readFileSync('frozen-art-contract-r16.json')),camera=contract.camera.landscape,W=camera.viewport[0],H=camera.viewport[1],h=[camera.time,camera.position,camera.angles];
const d=process.env.COVERAGE_PROOF||'proof-r3-multipane-scout',bin=path.join(d,'native-rgba.bin'),json=path.join(d,'native-proof.json');fs.mkdirSync(d,{recursive:true});fs.writeFileSync(bin,'');
const out={scope:'Isolated R3 finite glazing native scout. Exact area feature OFF must reproduce R2, then real ON/lamp negatives; no artistic or owner acceptance.',original:exactOriginal,diagnostic:exactDiag,camera,errors:[],network:[],frames:{},records:[],bytes:0,coverage:null};
const raw=[],byHash=new Map();function persist(){fs.writeFileSync(json,JSON.stringify(out))}
function record(name,png){const hash=sha(png);let i=byHash.get(hash);if(i===undefined){const p=PNG.sync.read(png);if(p.width!==W||p.height!==H)throw Error('wrong frame viewport');const bytes=Buffer.from(p.data);let payload=zlib.deflateSync(bytes,{level:6}),base=null;
 for(let j=0;j<raw.length;j++){let delta=Buffer.allocUnsafe(bytes.length);for(let k=0;k<bytes.length;k++)delta[k]=bytes[k]^raw[j][k];let z=zlib.deflateSync(delta,{level:6});if(z.length<payload.length){payload=z;base=j}}
 i=raw.length;raw.push(bytes);byHash.set(hash,i);out.records.push({id:i,name,pngSHA256:hash,rgbaSHA256:sha(bytes),shape:[H,W,4],offset:out.bytes,bytes:payload.length,base});out.bytes+=payload.length;fs.appendFileSync(bin,payload)}
 out.frames[name]={record:i,pngSHA256:hash};persist();console.log(name,hash,out.bytes);return hash;
}
const expectedOn='c4b8d3077b319a3bd03d7422b61a1a747bc5c4f0279d2fad9c594b8490b52bac',expectedOff='39a0b956652e0dd07a029f879668235a584c0e91bcb64a6de6513131c0b41c13';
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
 // Actual ON and live OFF exact R2. A weak or relatively worse gold scout
 // is not an accepted candidate; original fixed ROI analysis follows.
 const baseline=JSON.parse(fs.readFileSync('../a02-r18-sol-clock-roof-water-r2-cpu/proof-r2-matched-sources/native-proof.json')).state.water;
 const receipt=await p.evaluate(()=>waterProbe().state);out.areaReceipt=receipt.areaLamp;out.scalarReceipt=receipt.visibility;
 out.scalarReceiptExact=JSON.stringify(receipt.visibility)===JSON.stringify(baseline.visibility);
 out.actualAreaEnabled=receipt.areaLampEnabled;
 const on=await cap('area-on');
 await toggle('solWaterFeature','areaLamp',false);
 const off=await cap('area-off');out.areaOFFExactR2=off===expectedOn;
 out.actualAreaOFF=await p.evaluate(()=>waterProbe().state.areaLampEnabled===false);
 await toggle('solWaterFeature','areaLamp',true);
 const reon=await cap('area-reon');out.areaReONExact=reon===on;
 if(!out.scalarReceiptExact||!out.actualAreaEnabled||!out.actualAreaOFF||!out.areaOFFExactR2||!out.areaReONExact)throw Error('R3 does not preserve exact old scalar/feature OFF or restore');
 await toggle('solReflectionSource','lamp',false);const lampoff=await cap('lamp-off');
 await toggle('solReflectionSource','lamp',true);const lamprestore=await cap('lamp-restored');
 out.lampChanged=lampoff!==on;out.lampRestoreExact=lamprestore===on;
 if(!out.lampChanged||!out.lampRestoreExact)throw Error('actual lamp source negative/restore failed');
 out.coverage={normalRestoreExact:out.areaReONExact&&out.lampRestoreExact,markersIndependentOfReflectionSource:false,scope:'Native hero scout only. All5 physical marker proof,8 masks, HQ/portrait still separate; no art acceptance.'};
 out.totalMs=Date.now()-start;
}catch(e){out.errors.push(e.message)}finally{out.archiveSHA256=sha(fs.readFileSync(bin));persist();if(c)await c.close();await browser.close();console.log(JSON.stringify({errors:out.errors,network:out.network,coverage:out.coverage,archiveBytes:out.bytes}));if(out.errors.length||out.network.length||!out.coverage?.normalRestoreExact)process.exitCode=1;}})().catch(e=>{console.error(e);process.exitCode=2});
