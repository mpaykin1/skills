// Exclusive Chromium slot REQUIRED. No acceptance gate changes. All real raster captures; no synthesized masks.
const {chromium}=require('playwright'),fs=require('fs'),crypto=require('crypto'),zlib=require('zlib'),{PNG}=require('pngjs'),path=require('path'),{pathToFileURL}=require('url');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),file='SOL-A02-Water-Coverage-Diagnostic-compact.html',original='SOL-A02-Water-compact.html';
const exactDiag='9b3e53765aa85682c7595e68943797f113534c1805fcaedd1fbe4e43a28d6981',exactOriginal='7e8012aeefd441d33f034e20157c47e34224828dc40171838335376715c109ff';
if(sha(fs.readFileSync(file))!==exactDiag||sha(fs.readFileSync(original))!==exactOriginal)throw Error('artifact mismatch');
const contract=JSON.parse(fs.readFileSync('frozen-art-contract-r16.json')),camera=contract.camera.landscape,W=camera.viewport[0],H=camera.viewport[1],h=[camera.time,camera.position,camera.angles];
const d=process.env.COVERAGE_PROOF||'proof-r2-universal-coverage',bin=path.join(d,'native-rgba.bin'),json=path.join(d,'native-proof.json');fs.mkdirSync(d,{recursive:true});fs.writeFileSync(bin,'');
const out={scope:'Prospective all5 source independent physical isolation plus unchanged historical strict normal proxy. No new artistic threshold or owner acceptance.',original:exactOriginal,diagnostic:exactDiag,camera,errors:[],network:[],frames:{},records:[],bytes:0,coverage:null};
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
 // Hard guard against changes to the base normal scene or either independent marker pair.
 if((await cap('normal-on'))!==expectedOn)throw Error('diagnostic default not pixel-identical to exact R2 native ON');
 const setDebug=(name,on)=>toggle('waterOptics',name,on),source=(name,on)=>toggle('solReflectionSource',name,on),get=n=>raw[out.frames[n].record];
 await setDebug('debug-normal',true);if((await cap('strict-normal-debug'))!=='e2e4d1a252b08cf4bf0da13d38381ab470a27abfa5805b6385a905519984b78b')throw Error('prior strict normal proxy changed');
 await setDebug('debug-coverage-black',true);const black=await cap('black-on');
 await setDebug('debug-coverage-white',true);const white=await cap('white-on');
 if(black!=='5fb285cbe407aad35f73c8d2546832b890c380adec482ab2805b75fbe217ff47'||white!=='1aeba1321b5a66dd9e44a53f5844f173e50290337afbd4d0e26ac816cbe96270')throw Error('previous independent markers changed');
 await setDebug('debug-coverage-white',false);if((await cap('normal-after-mask'))!==expectedOn)throw Error('marker restore not exact');
 const A=get('normal-on'),B=get('black-on'),Q=get('white-on'),N=get('strict-normal-debug');
 // The support is determined ONCE, before any source toggle, from each actual pixel
 // and may never be extended by looking at a normal-negative pixel or source.
 const pure=new Uint8Array(W*H),dilated=new Uint8Array(W*H),physical=new Uint8Array(W*H),amount=new Uint8Array(W*H);
 for(let k=0;k<W*H;k++){let z=4*k;
  if(N[z+1]>205&&N[z+1]>N[z]+55&&N[z+1]>N[z+2]+55)pure[k]=1;
  let delta=[0,1,2].map(i=>Q[z+i]-B[z+i]);if(delta.some(x=>x<0))throw Error('invalid non-monotonic marker');
  if(delta.some(x=>x>0)){physical[k]=1;amount[k]=Math.max(...delta)}
 }
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(pure[y*W+x])for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++)if(Math.abs(dx)+Math.abs(dy)<=3&&x+dx>=0&&x+dx<W&&y+dy>=0&&y+dy<H)dilated[(y+dy)*W+x+dx]=1;
 const sum=v=>v.reduce((a,b)=>a+b,0);
 out.mask={oldPixels:sum(dilated),physicalPixels:sum(physical),oldMaskSHA256:sha(dilated),physicalMaskSHA256:sha(physical),markerNegativePixels:0};
 if(out.mask.oldPixels!==123213||out.mask.physicalPixels!==118524||out.mask.oldMaskSHA256!=='6e92acc61a72ba5632872f0ee464d088345218b1ede00fd27f3b1516ff8aa4d5'||out.mask.physicalMaskSHA256!=='d6fa449a730ce20d85a78b80fd10f2f2e44dde9d08fc0771b48f23d1ce114dca')throw Error('previous frozen or physical support mismatch');
 out.sources={};persist();
 const prior={lamp:'fe2ea27061e83419689064441430b95ef8c937a1235a7fcc6878775b1b4b3987',moon:'cb1e1703e7078d38f9c112f31859890105b6e20fedd466728407f36a13298ef1',arches:expectedOff};
 for(const n of ['lamp','moon','arches','city','tram']){
  await source(n,false);
  const state=await p.evaluate(()=>solWaterSources().hidden);
  if(JSON.stringify(state)!==JSON.stringify([n]))throw Error('source not independently selected '+n);
  const normalNegative=await cap('normal-'+n+'-off');
  const O=get('normal-'+n+'-off');let changedAt2=0,changedAt3=0,oldOutsideAt3=0,physicalOutsideAt3=0,minVisible=Infinity,maxVisible=0;
  for(let k=0;k<W*H;k++){let z=4*k,delta=Math.max(...[0,1,2].map(i=>Math.abs(O[z+i]-A[z+i])));if(delta>=2)changedAt2++;if(delta<3)continue;changedAt3++;if(!dilated[k])oldOutsideAt3++;if(!physical[k])physicalOutsideAt3++;else{minVisible=Math.min(minVisible,amount[k]);maxVisible=Math.max(maxVisible,amount[k]);}}
  await setDebug('debug-coverage-black',true);const blackOff=await cap('black-'+n+'-off');
  await setDebug('debug-coverage-white',true);const whiteOff=await cap('white-'+n+'-off');
  await source(n,true);await setDebug('debug-coverage-white',false);const restored=await cap('normal-'+n+'-restored');
  const hiddenNow=await p.evaluate(()=>solWaterSources().hidden),markerInvariant=blackOff===black&&whiteOff===white,restoreExact=restored===expectedOn&&hiddenNow.length===0,priorExact=prior[n]?normalNegative===prior[n]:null,enough=changedAt2>=Math.max(5,W*H*.0001);
  const v={state,hiddenAfterRestore:hiddenNow,normalNegative,priorExact,changedAt2,changedAt3,unchangedMinAt2:Math.max(5,W*H*.0001),oldOutsideAt3,oldStrictProxyPass:enough&&oldOutsideAt3===0,physicalOutsideAt3,physicalObservedIsolation:enough&&physicalOutsideAt3===0,markerInvariance:markerInvariant,restoreExact,prospectivePhysicalCandidatePass:enough&&physicalOutsideAt3===0&&markerInvariant&&restoreExact&&priorExact!==false,minVisibleDelta:Number.isFinite(minVisible)?minVisible:null,maxVisibleDelta:maxVisible};
  out.sources[n]=v;persist();console.log('source result',n,JSON.stringify(v));
  if(!v.prospectivePhysicalCandidatePass){out.decisiveNegative=n;break;}
 }
 out.coverage={oldStrictProxyAll5Pass:Object.keys(out.sources).length===5&&Object.values(out.sources).every(x=>x.oldStrictProxyPass),prospectiveAll5TechnicalCandidate:Object.keys(out.sources).length===5&&Object.values(out.sources).every(x=>x.prospectivePhysicalCandidatePass),formalW04Accepted:false};
 out.totalMs=Date.now()-start;
}catch(e){out.errors.push(e.message)}finally{out.archiveSHA256=sha(fs.readFileSync(bin));persist();if(c)await c.close();await browser.close();console.log(JSON.stringify({errors:out.errors,network:out.network,coverage:out.coverage,archiveBytes:out.bytes}));if(out.errors.length||out.network.length||!out.coverage?.prospectiveAll5TechnicalCandidate)process.exitCode=1;}})().catch(e=>{console.error(e);process.exitCode=2});
