// Exclusive Chromium slot REQUIRED. No acceptance gate changes. All real raster captures; no synthesized masks.
const {chromium}=require('playwright'),fs=require('fs'),crypto=require('crypto'),zlib=require('zlib'),{PNG}=require('pngjs'),path=require('path'),{pathToFileURL}=require('url');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),file='SOL-A02-Water-Coverage-Diagnostic-compact.html',original='SOL-A02-Water-compact.html';
const exactDiag='9b3e53765aa85682c7595e68943797f113534c1805fcaedd1fbe4e43a28d6981',exactOriginal='7e8012aeefd441d33f034e20157c47e34224828dc40171838335376715c109ff';
if(sha(fs.readFileSync(file))!==exactDiag||sha(fs.readFileSync(original))!==exactOriginal)throw Error('artifact mismatch');
const contract=JSON.parse(fs.readFileSync('frozen-art-contract-r16.json')),camera=contract.camera.landscape,W=camera.viewport[0],H=camera.viewport[1],h=[camera.time,camera.position,camera.angles];
const d=process.env.COVERAGE_PROOF||'proof-r2-water-coverage',bin=path.join(d,'native-rgba.bin'),json=path.join(d,'native-proof.json');fs.mkdirSync(d,{recursive:true});fs.writeFileSync(bin,'');
const out={scope:'Separate black/white actual full-scene composited water coverage diagnostic. Unchanged W04 FAIL, no new mask/threshold or owner acceptance.',original:exactOriginal,diagnostic:exactDiag,camera,errors:[],network:[],frames:{},records:[],bytes:0,coverage:null};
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
 // Fail closed: diagnostic default and known negative must reproduce exact unmodified R2 frames.
 if((await cap('normal-on'))!==expectedOn)throw Error('diagnostic default not pixel-identical to exact R2 native ON');
 await toggle('solReflectionSource','arches',false);
 if((await cap('normal-arches-off'))!==expectedOff)throw Error('diagnostic negative not pixel-identical to exact R2 prior negative');
 await toggle('waterOptics','debug-coverage-black',true);const blackOff=await cap('black-arches-off');
 await toggle('waterOptics','debug-coverage-white',true);const whiteOff=await cap('white-arches-off');
 await toggle('solReflectionSource','arches',true);const whiteOn=await cap('white-on');
 await toggle('waterOptics','debug-coverage-black',true);const blackOn=await cap('black-on');
 await toggle('waterOptics','debug-coverage-black',false);const reOn=await cap('normal-restored');
 const g=n=>raw[out.frames[n].record],a=g('normal-on'),b=g('normal-arches-off'),B=g('black-on'),Q=g('white-on');
 const exactMarkers=blackOff===blackOn&&whiteOff===whiteOn,targets=[];
 for(let x=324;x<=331;x++){let y=294,k=4*(y*W+x),delta=[0,1,2].map(j=>Q[k+j]-B[k+j]);targets.push({x,y,black:[...B.subarray(k,k+3)],white:[...Q.subarray(k,k+3)],delta,nonzeroVisibleWaterContribution:delta.some(d=>d>0),normalReflectionDelta:[0,1,2].map(j=>b[k+j]-a[k+j])})}
 let changed=0,changedWithoutVisibleContribution=0,minVisibleDelta=Infinity,maximum=0,misses=[];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let k=4*(y*W+x),d=Math.max(...[0,1,2].map(j=>Math.abs(b[k+j]-a[k+j])));if(d<3)continue;changed++;let q=Math.max(...[0,1,2].map(j=>Q[k+j]-B[k+j]));if(q<=0){changedWithoutVisibleContribution++;if(misses.length<64)misses.push({x,y,d})}else minVisibleDelta=Math.min(minVisibleDelta,q);maximum=Math.max(maximum,q)}
 out.coverage={diagnosticDefaultExact:true,diagnosticOriginalNegativeExact:true,markersIndependentOfReflectionSource:exactMarkers,normalRestoreExact:reOn===expectedOn,targets,allEightActualNonzeroCoverage:targets.every(x=>x.nonzeroVisibleWaterContribution),oldStrictGateStillFailed:true,allChangedPixels:{changedAt3:changed,changedWithoutVisibleContribution,minVisibleDelta:Number.isFinite(minVisibleDelta)?minVisibleDelta:null,maximum,misses},scope:'Black/white final rendered color difference is an independent observable of visible water contribution through actual scene rasterization and compositing, not exact MSAA sample percentage, not a replacement frozen gate.'};
 out.totalMs=Date.now()-start;
}catch(e){out.errors.push(e.message)}finally{out.archiveSHA256=sha(fs.readFileSync(bin));persist();if(c)await c.close();await browser.close();console.log(JSON.stringify({errors:out.errors,network:out.network,coverage:out.coverage,archiveBytes:out.bytes}));if(out.errors.length||out.network.length||!out.coverage?.normalRestoreExact||!out.coverage?.markersIndependentOfReflectionSource)process.exitCode=1;}})().catch(e=>{console.error(e);process.exitCode=2});
