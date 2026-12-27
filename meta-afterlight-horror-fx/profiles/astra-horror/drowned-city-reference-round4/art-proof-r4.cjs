const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{const b=await chromium.launch({executablePath:'/tmp/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});const c=await b.newContext({viewport:{width:844,height:490},deviceScaleFactor:1,hasTouch:true,offline:true}),p=await c.newPage(),errors=[],ext=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('request',r=>{if(/^https?:/.test(r.url()))ext.push(r.url())});
await p.goto('file://'+path.resolve('Drowned-City-Surface-Forge-compact.html'));await p.waitForFunction(()=>testState?.ready||testState?.error,{timeout:120000});const t=1.15,pos=[.20,1.48,8.45],ang=[-.055,.034],capture={time:t,pos,ang,frames:{}};
const shot=async name=>{const buf=await p.screenshot({path:name+'.png'});capture.frames[name]=sha(buf);return sha(buf)};
const pose=async()=>p.evaluate(a=>window.pose(...a),[t,pos,ang]);
await pose();await shot('hero-on');capture.overlay=await p.evaluate(()=>geometryOverlay());await shot('geometry-overlay');
 capture.geometry=[];for(const kind of ['neutral','silhouette','depth']){await pose();let q=await p.evaluate(k=>geometryView(k),kind);capture.geometry.push(q);await shot('geometry-'+kind);}
 
await pose();await p.evaluate(()=>semanticSource('kiosk',false));await pose();await shot('hero-kiosk-off');capture.kioskOff=await p.evaluate(()=>semanticSource('kiosk',false));await p.evaluate(()=>semanticSource('kiosk',true));await pose();await shot('hero-kiosk-reon');
for(const source of ['cold-arch','cold-tram']){await p.evaluate(n=>semanticSource(n,false),source);await pose();await shot('hero-'+source+'-off');capture[source+'Off']=await p.evaluate(n=>semanticSource(n,false),source);await p.evaluate(n=>semanticSource(n,true),source);await pose();await shot('hero-'+source+'-reon');}
capture.materials=[];
for(const [id,prefix] of [['stone','arcade pier'],['tram','original damaged tram body'],['clock','fallen station clock'],['kiosk','flooded ticket kiosk'],['rail','curved embedded twin tram rails'],['city','terraced city house'],['arch','open stone arcade bay'],['roof','riveted steel roof truss']]){
 await pose();const hit=await p.evaluate(n=>{let candidates=[[30,140],[100,180],[220,235],[600,260],[740,250],[150,340],[440,440],[510,382],[420,230],[299,92],[370,56],[540,62],[300,38],[330,115],[405,110],[270,160]];for(const [x,y]of candidates){const name=probeTap(x,y);if(name?.startsWith(n))return{x,y,name}}for(let y=12;y<innerHeight-12;y+=12)for(let x=8;x<innerWidth-8;x+=12){const name=probeTap(x,y);if(name?.startsWith(n))return{x,y,name}}return null},prefix);
 if(!hit){capture.materials.push({id,miss:true});continue;}const source=await p.evaluate(n=>weatherWorldProbe(n),hit.name);await p.touchscreen.tap(hit.x,hit.y);const before=await p.evaluate(()=>weatherRestProbe());
 if(!before){capture.materials.push({id,miss:true,hit});continue;}
 const d=await p.evaluate(()=>cameraState().dist);
 await p.evaluate(d=>inspectPose(.85,.28,d*.52),d);await shot('macro-'+id);const after=await p.evaluate(()=>weatherRestProbe());
 await p.evaluate(()=>inspectNeutral(.40));await shot('macro-'+id+'-neutral');await p.evaluate(()=>inspectNeutral(2.65));await shot('macro-'+id+'-rotated-light');
 await p.evaluate(d=>inspectPose(.85,.28,d*.95),d);await p.evaluate(()=>inspectNeutral(.40));await shot('neutral-'+id+'-full');await p.evaluate(()=>restoreInspectLights());
 await p.evaluate(d=>inspectPose(-1.75,.42,d*.70),d);await shot('macro-'+id+'-side');const other=await p.evaluate(()=>weatherRestProbe());
 await p.touchscreen.tap(422,245);const returned=await p.evaluate(()=>cameraState());capture.materials.push({id,hit,source,before,after,other,stable:JSON.stringify(before)===JSON.stringify(after)&&JSON.stringify(before)===JSON.stringify(other)&&(source===null||JSON.stringify(source)===JSON.stringify(before)),returned});
}
await p.evaluate(()=>window.pose(1.15,[-.1,1.20,4.5],[.08,-.62]));await shot('macro-water');
await p.evaluate(()=>window.pose(1.15,[.20,1.48,1.0],[.02,.035]));await shot('near-route');capture.walkthrough=[];
 for(let i=0;i<9;i++){const xyz=[.20,1.48,8.45-i*2.4],t=1.15+i*.25;const state=await p.evaluate(a=>window.pose(...a),[t,xyz,[-.055,.034]]);await shot('walk-'+i);capture.walkthrough.push({xyz,time:t,state});}
 
capture.errors=errors;capture.external=ext;capture.exposure=capture.overlay.exposure;capture.state=await p.evaluate(()=>testState);fs.writeFileSync('art-native-proof-r3.json',JSON.stringify(capture,null,2));console.log(JSON.stringify({materials:capture.materials.map(m=>[m.id,m.miss,m.stable,m.before]),overlay:capture.overlay,errors,ext},null,2));await b.close();if(errors.length||ext.length||capture.materials.some(m=>m.miss||!m.stable)||capture.walkthrough.some(q=>q.state.colliding))process.exit(2)})().catch(e=>{console.error(e);process.exit(1)})
