const{chromium}=require('playwright'),fs=require('fs'),path=require('path'),crypto=require('crypto');const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),json=f=>JSON.parse(fs.readFileSync(f,'utf8'));
(async()=>{
const old=json('artifact-manifest-r10.json'),oldFrames=json('baseline-R10-orbit.json'),oldWater=json('water-native-proof-r10.json');
if(sha(fs.readFileSync('R10-immutable-compact.html'))!==old.artifacts.compact.sha256||sha(fs.readFileSync('R10-immutable-hq.html'))!==old.artifacts.hq.sha256||sha(fs.readFileSync('baseline-R10-actual.png'))!==oldWater.frames['hero-on']||sha(fs.readFileSync('baseline-R10-hq.png'))!==oldFrames.hq.frames.hero||sha(fs.readFileSync('baseline-R10-portrait.png'))!==oldFrames.portrait.frames.hero)throw Error('R10 exact archived baseline missing');
const b=await chromium.launch({executablePath:'/tmp/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});let out={baseline:{compact:old.artifacts.compact.sha256,hq:old.artifacts.hq.sha256,hero:oldWater.frames['hero-on'],hqHero:oldFrames.hq.frames.hero,portraitHero:oldFrames.portrait.frames.hero},runs:{}};
for(const mode of (process.argv.length>2?process.argv.slice(2):['compact','hq','portrait'])){
const portrait=mode==='portrait',vp=portrait?{width:390,height:844}:{width:844,height:490},file='Drowned-City-Surface-Forge-'+(mode==='hq'?'hq':'compact')+'.html',c=await b.newContext({viewport:vp,deviceScaleFactor:1,hasTouch:true,offline:true}),p=await c.newPage(),errors=[],external=[];p.on('pageerror',e=>{errors.push(e.message);console.log('PAGE',e.message)});p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log('ERR',m.text())}});p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
const start=Date.now();await p.goto('file://'+path.resolve(file));await p.waitForFunction(()=>testState?.previewReady||testState?.error,null,{timeout:600000});if(await p.evaluate(()=>testState.error))throw Error(await p.evaluate(()=>testState.error));const preview=Date.now()-start;
const hero=[1.15,portrait?[.20,1.48,10.8]:[.20,1.48,8.45],portrait?[.04,.035]:[-.055,.034]],detail=[1.15,[.2,1.52,4.5],[-.8,.035]],deep=[1.15,[.1,1.52,-17],[.02,.02]],near=[1.15,[.2,1.2,4.5],[.08,-.46]],close=[1.15,[.10,1.13,2.55],[.02,-.70]];
const render=async(a=hero)=>p.evaluate(a=>pose(...a),a);await render();await p.waitForFunction(()=>testState?.ready||testState?.error,null,{timeout:600000});if(await p.evaluate(()=>testState.error))throw Error(await p.evaluate(()=>testState.error));
const run={mode,vp,file,artifact:sha(fs.readFileSync(file)),previewMs:preview,readyMs:Date.now()-start,errors,external,frames:{},pairs:{},negative:{},inherited:{},views:{},taps:{},source:await p.evaluate(()=>localContrastProbe())};out.runs[mode]=run;console.log(mode,'ready',run.readyMs);
const shot=async n=>{const v=Buffer.from((await p.evaluate(()=>document.querySelector('canvas').toDataURL('image/png'))).split(',')[1],'base64');fs.writeFileSync(mode+'-'+n+'.png',v);return run.frames[n]=sha(v)};
await render();const on=await shot('hero-on');await render();run.heroRepeat=on===await shot('hero-repeat');
for(const n of ['warm']){
 await p.evaluate(n=>localContrastSource(n,false),n);await render();const off=await shot(n+'-off');
 await p.evaluate(n=>localContrastSource(n,true),n);await render();const reon=await shot(n+'-reon');run.pairs[n]={on,off,reon,changed:on!==off,exact:on===reon};
 if(mode==='compact'){await p.evaluate(n=>localContrastNegative(n,true),n);await render();const neg=await shot(n+'-negative');let probe=await p.evaluate(()=>localContrastProbe());await p.evaluate(n=>localContrastNegative(n,false),n);await render();let clear=await shot(n+'-negative-clear');run.negative[n]={negativeEqualsOff:neg===off,clearEqualsOn:clear===on,actualTriangle:probe.negativeProof[n]};}
}
await p.evaluate(()=>{localContrastSource('warm',false)});await render();let both=await shot('both-off');let expected=mode==='compact'?oldWater.frames['hero-on']:oldFrames[mode].frames.hero;run.bothOffExactR10=both===expected;
await p.evaluate(()=>{localContrastSource('warm',true)});await render();run.bothReonExact=on===await shot('both-reon');
if(mode==='compact'){
for(const [n,f]of [['kiosk','semanticSource'],['cold-arch','semanticSource'],['cold-tram','semanticSource'],['reflection','waterOptics'],['transmission','waterOptics'],['moon-glint','waterOptics'],['rain-impact','waterOptics'],['wet-bounce','semanticSource']]){
 await p.evaluate(([n,f])=>window[f](n,false),[n,f]);await render();let off=await shot('inherited-'+n+'-off');
 if(n==='kiosk'){await p.evaluate(()=>localContrastSource('warm',false));await render();let q=await shot('kiosk-both-off');run.kioskEmitterDependency=q===off;await p.evaluate(()=>localContrastSource('warm',true));}
 await p.evaluate(([n,f])=>window[f](n,true),[n,f]);await render();let reon=await shot('inherited-'+n+'-reon');run.inherited[n]={on,off,reon,exact:reon===on,changed:on!==off};
}
}
for(const [n,a]of [['detail',detail],['deep',deep],['near',near],['close-water',close]]){
 await render(a);const aOn=await shot(n+'-on');run.views[n]={on:aOn};
 if(mode==='compact'&&n==='detail'){const k='warm';await p.evaluate(k=>localContrastSource(k,false),k);await render(a);let off=await shot(n+'-'+k+'-off');await p.evaluate(k=>localContrastSource(k,true),k);await render(a);let reon=await shot(n+'-'+k+'-reon');run.views[n]={on:aOn,off,reon,source:k,changed:aOn!==off,exact:aOn===reon};}
}
if(mode==='compact'||portrait){
 const rootNames=[['warm','flooded ticket kiosk']];
 for(const [id,prefix]of rootNames){if(!prefix){run.taps[id]={missingSource:true};continue;}await render();let before=await p.evaluate(()=>cameraState());
 const hit=await p.evaluate(({prefix,screen,portrait})=>{if(screen&&!portrait){const x=Math.round(screen[0]*innerWidth),y=Math.round(screen[1]*innerHeight);for(let dy of [0,-5,5,-12,12,-20,20])for(let dx of [0,-5,5,-12,12,-20,20]){let n=probeTap(x+dx,y+dy);if(n?.startsWith(prefix))return{x:x+dx,y:y+dy,name:n}}}for(let y=15;y<innerHeight-15;y+=14)for(let x=10;x<innerWidth-10;x+=14){let n=probeTap(x,y);if(n?.startsWith(prefix))return{x,y,name:n}}return null},{prefix,screen:id==='cold'?run.source.cold.receiver.screen:run.source.warm.receivers[0].screen,portrait});
 if(!hit){run.taps[id]={miss:true,prefix};continue;}let source=await p.evaluate(n=>weatherWorldProbe(n),hit.name);await p.touchscreen.tap(hit.x,hit.y);let state=await p.evaluate(()=>cameraState()),digest=await p.evaluate(()=>weatherRestProbe());const hashes=[];for(const [i,ang]of [[.2,.20], [Math.PI/2,.20],[Math.PI,.20],[-Math.PI/2,.20],[.2,1.25],[.2,-1.25]].entries()){await p.evaluate(([a,e,d])=>inspectPose(a,e,d),[...ang,state.dist]);hashes.push(await shot('tap-'+id+'-'+i));}await p.touchscreen.tap(vp.width/2,vp.height/2);run.taps[id]={hit,source,digest,hashes,sourceExact:JSON.stringify(source)===JSON.stringify(digest),returned:JSON.stringify(before)===JSON.stringify(await p.evaluate(()=>cameraState()))};
 }
}
if(mode!=='portrait'){
 run.legacy={maps:await p.evaluate(()=>legacyMapProbe()),roles:{}};await render();
 for(const role of ['limestone','lime-shell','mortar','roof-iron','roof-glass','rail-web','rail-fastener','rail-crown','rail-wood']){const b=await p.evaluate(()=>cameraState()),q=await p.evaluate(n=>legacySample(n),role);if(!q)throw Error('actual legacy macro missing '+role);let d=q.dist*(role==='rail-web'?.15:.46);await p.evaluate(d=>inspectPose(.78,.44,d),d);await p.evaluate(()=>inspectNeutral(.40));let f=await shot('legacy-'+role+'-neutral');let digest=await p.evaluate(()=>weatherRestProbe());await p.evaluate(()=>restoreInspectLights());await p.evaluate(()=>exitInspectTest());run.legacy.roles[role]={frame:f,digest,returned:JSON.stringify(b)===JSON.stringify(await p.evaluate(()=>cameraState()))};}
}
await render();run.state=await p.evaluate(()=>testState);run.contacts=await p.evaluate(()=>assetContactProbe());run.maps=await p.evaluate(()=>assetMaterialProbe());run.finalSource=await p.evaluate(()=>localContrastProbe());fs.writeFileSync('local-source-native-proof.json',JSON.stringify(out,null,2));console.log(mode,'done',run.pairs,run.bothOffExactR10,run.negative,errors,external);
await c.close();
}
await b.close();
})().catch(e=>{console.error(e);process.exit(1)});
