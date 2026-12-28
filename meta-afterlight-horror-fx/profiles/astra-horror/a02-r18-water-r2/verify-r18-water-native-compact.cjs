// Exact offline native evidence. Lossless RGBA XOR archive saves disk; no synthetic images or altered camera/thresholds.
const {chromium}=require('playwright'),fs=require('fs'),zlib=require('zlib'),crypto=require('crypto'),{PNG}=require('pngjs'),path=require('path'),{pathToFileURL}=require('url');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),contract=JSON.parse(fs.readFileSync('frozen-art-contract-r16.json')),local=JSON.parse(fs.readFileSync('local-source-contract.json'));
const mode=process.env.R18_MODE||'sources',quality=mode==='hq'?'hq':'compact',orient=mode==='portrait'?'portrait':'landscape',c0=contract.camera[orient],file='SOL-A02-Water-'+quality+'.html';
const dir=process.env.R18_PROOF||'proof-r2-'+mode;fs.mkdirSync(dir,{recursive:true});
const proof={mode,quality,orient,artifact:sha(fs.readFileSync(file)),camera:c0,viewport:c0.viewport,frames:{},sources:{},errors:[],network:[],records:[],archiveBytes:0};
const bin=path.join(dir,'native-rgba.bin'),info=path.join(dir,'native-proof.json');fs.writeFileSync(bin,Buffer.alloc(0));
const raws=[],byPNG=new Map();function persist(){fs.writeFileSync(info,JSON.stringify(proof));}
function save(name,buf,extra){
 const png=sha(buf);let id=byPNG.get(png);
 if(id===undefined){
   const im=PNG.sync.read(buf),raw=Buffer.from(im.data),shape=[im.height,im.width,4],possible=[];
   for(let i=0;i<raws.length;i++){if(raws[i].length!==raw.length)continue;let err=0;for(let j=0;j<raw.length;j+=53)err+=Math.abs(raw[j]-raws[i][j]);possible.push([err,i]);}
   possible.sort((a,b)=>a[0]-b[0]);let payload=zlib.deflateSync(raw,{level:6}),base=null;
   for(const [,i]of possible.slice(0,2)){const d=Buffer.allocUnsafe(raw.length);for(let j=0;j<d.length;j++)d[j]=raw[j]^raws[i][j];const packed=zlib.deflateSync(d,{level:6});if(packed.length<payload.length){payload=packed;base=i;}}
   id=raws.length;raws.push(raw);byPNG.set(png,id);
   const rec={id,firstName:name,pngSHA256:png,rgbaSHA256:sha(raw),shape,offset:proof.archiveBytes,bytes:payload.length,base};
   fs.appendFileSync(bin,payload);proof.archiveBytes+=payload.length;proof.records.push(rec);
 }
 proof.frames[name]={record:id,pngSHA256:png,...extra};persist();console.log('frame',name,png,proof.archiveBytes);return png;
}
const aim=(eye,at)=>{const d=at.map((x,i)=>x-eye[i]);return {position:eye,angles:[Math.atan2(d[0],-d[2]),Math.asin(d[1]/Math.hypot(...d))]};};
const hero={position:c0.position,angles:c0.angles},near={position:[.2,1.2,4.5],angles:[.08,-.46]},front={position:[.2,1.48,8.45],angles:[-.055,-.08]},glass=aim([-.72,8.32,-3.33],[-2.18,10.6,-5.25]),time=c0.time??1.15;
(async()=>{let browser=await chromium.launch({executablePath:'/tmp/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});const start=Date.now();try{
 const context=await browser.newContext({offline:true,hasTouch:true,deviceScaleFactor:1,viewport:{width:c0.viewport[0],height:c0.viewport[1]}}),p=await context.newPage();
 p.on('pageerror',e=>{proof.errors.push(e.message);persist()});p.on('console',m=>{if(m.type()==='error'){proof.errors.push(m.text());persist()}});p.on('request',r=>{if(/^https?:/.test(r.url()))proof.network.push(r.url());});
 await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});
 const query=mode==='r17off'?'water-base&roof-base&clock-art-off&sol-base&roof-proof':'roof-proof';
 await p.goto(pathToFileURL(path.resolve(file)).href+'?'+query);
 await p.waitForFunction(()=>testState?.ready||testState?.error,null,{timeout:295000,polling:250});
 const e=await p.evaluate(()=>testState.error);if(e)throw Error(e);proof.readyMs=Date.now()-start;console.log(mode,'ready',proof.readyMs);
 proof.state=await p.evaluate(()=>({ready:testState.ready,route:testState.route,architecture:testState.architecture,
   roof:roofFabricProbe(),roofBatches:testState.roofBatches,clockArt:testState.clockArt,clockTerrain:testState.clockTerrainContact,clockPier:testState.clockPierContact,
   clockRubble:testState.clockRubbleContact,cityFacade:cityFacadeReliefProbe(),asset:testState.assetIntegration,surface:testState.surfaceDigest,
   windows:cityWindowProbe(),maps:legacyMapProbe(),tram:tramArtProbe(),weather:roofRainProbe(),water:waterProbe().state,reflectionSources:solWaterSources(),sol:solProbe()}));persist();
 const timed=async(fn)=>{let id;return await Promise.race([fn(),new Promise((_,rej)=>id=setTimeout(()=>rej(Error('native frame deadline 240s')),240000))]).finally(()=>clearTimeout(id));};
 const cap=(name,view=hero,t=time)=>timed(async()=>{const v=await p.evaluate(([view,t])=>({stats:pose(t,view.position,view.angles,true),png:document.querySelector('canvas').toDataURL('image/png').split(',')[1]}),[view,t]);return save(name,Buffer.from(v.png,'base64'),{time:t,view,stats:v.stats});});
 const toggle=(fn,n,on)=>p.evaluate(([f,n,on])=>window[f](n,on),[fn,n,on]);
 const exact=(name,on)=>proof.sources[name]={restored:on,changed:null};
 const main=await cap('hero');
 if(mode==='sources'){
   for(const source of ['lamp','moon','arches','city','tram']){
    await toggle('solReflectionSource',source,false);const off=await cap('reflection-'+source+'-off');await toggle('solReflectionSource',source,true);proof.sources['reflection-'+source]={changed:off!==main};
   }
   proof.sources.reflectionRestored=(await cap('reflection-restored'))===main;
   const pairs=[...contract.source_pairs.map(x=>[x.source_id,'semanticSource']),...contract.optics_pairs.map(x=>[x.source_id,'waterOptics']),[contract.wet_bounce_pair.source_id,'semanticSource'],['warm','localContrastSource']];
   for(const [n,fn]of pairs){await toggle(fn,n,false);const off=await cap('mask-'+n+'-off');await toggle(fn,n,true);proof.sources['mask-'+n]={changed:off!==main};}
   proof.sources.masksRestored=(await cap('masks-restored'))===main;
   await toggle('waterOptics','debug-normal',true);await cap('water-source-mask');await toggle('waterOptics','debug-normal',false);
   proof.sources.debugMaskRestored=(await cap('source-mask-restored'))===main;
   await p.evaluate(()=>roofBatchTest(false));const rb=await cap('roof-unbatched');await p.evaluate(()=>roofBatchTest(true));proof.sources.roofBatch={unbatchedExact:rb===main,restored:(await cap('roof-batch-restored'))===main};
   await p.evaluate(()=>solSource(false));const off=await cap('sol-off');await p.evaluate(()=>solSource(true));proof.sources.sol={changed:off!==main,restored:(await cap('sol-restored'))===main};
 }
 if(mode==='motion'){
   for(const [label,view]of [['near',near],['front',front]])for(const t of [.60,1.15,1.70])await cap(label+'-'+t,view,t);
   await toggle('waterOptics','debug-normal',true);for(const [label,view]of [['near',near],['front',front]])for(const t of [.60,1.15,1.70])await cap('normal-'+label+'-'+t,view,t);await toggle('waterOptics','debug-normal',false);
   for(const [feature,n]of [['depthFilter','depth'],['useIncident','incident']]){await toggle('solWaterFeature',feature,false);const off=await cap('w05-'+n+'-off',near);await toggle('solWaterFeature',feature,true);proof.sources['w05-'+n]={changed:off!==proof.frames['near-1.15'].pngSHA256,restored:(await cap('w05-'+n+'-restored',near))===proof.frames['near-1.15'].pngSHA256};}
   proof.Q05=await p.evaluate(()=>solCollisionAudit([0,.55,1.15,1.375,1.6,1.825,2.05,2.275,2.5,2.725,2.95,3.6,4.5,5.4]));
 }
 if(['sources','portrait'].includes(mode)){
   await cap('before-tap');const initial=await p.evaluate(()=>({camera:cameraState(),t:waterProbe().time}));const bbox=contract.landmarks.find(x=>x.id==='kiosk').candidate;
   const hit=await p.evaluate(rect=>{for(let i=0;i<19;i++)for(let j=0;j<19;j++){let x=Math.round((rect[0]+(rect[2]-rect[0])*(i+.5)/19)*innerWidth),y=Math.round((rect[1]+(rect[3]-rect[1])*(j+.5)/19)*innerHeight);let n=probeTap(x,y);if(n&&n.startsWith('flooded ticket kiosk'))return{x,y,name:n}}return null;},bbox);
   if(!hit)throw Error('no real kiosk tap target');await p.touchscreen.tap(hit.x,hit.y);const selected=await p.evaluate(()=>cameraState());if(!selected.inspect||!String(selected.selected).startsWith('flooded ticket kiosk'))throw Error('wrong actual tap selection');
   const sides=[];for(let [i,[a,e]]of [[0,0],[Math.PI/2,0],[Math.PI,0],[-Math.PI/2,0],[0,1.32],[0,-1.32]].entries()){
      const buf=await timed(async()=>{await p.evaluate(([a,e,d])=>inspectPose(a,e,d),[a,e,selected.dist*.68]);return Buffer.from((await p.evaluate(()=>document.querySelector('canvas').toDataURL('image/png'))).split(',')[1],'base64')});sides.push(save('tap-side-'+i,buf,{a,e}));
   }
   await p.touchscreen.tap(c0.viewport[0]*.45,c0.viewport[1]*.6);const ret=await p.evaluate(()=>({camera:cameraState(),t:waterProbe().time}));
   proof.tap={hit,selected,unique:new Set(sides).size,restored:JSON.stringify(initial)===JSON.stringify(ret),pixels:(await cap('tap-restored'))===main};
 }
 if(mode==='hq'||mode==='portrait')for(const [n,v]of [['near-1.15',near],['front-1.15',front],['glass-close',glass]])await cap(n,v);
 proof.finalExact=(await cap('final'))===main;proof.totalMs=Date.now()-start;await context.close();
}catch(e){proof.errors.push(e.message)}finally{proof.archiveSHA256=sha(fs.readFileSync(bin));persist();await browser.close();console.log(mode,'complete',proof.errors,proof.network,proof.tap,proof.finalExact,proof.archiveBytes);if(proof.errors.length||proof.network.length||proof.finalExact===false)process.exitCode=1;}})().catch(e=>{console.error(e);process.exitCode=2});
