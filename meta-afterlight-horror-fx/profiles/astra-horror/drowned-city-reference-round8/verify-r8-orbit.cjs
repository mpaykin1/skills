const{chromium}=require('playwright'),fs=require('fs'),path=require('path'),crypto=require('crypto');const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const angles=[[0,0],[Math.PI/2,0],[Math.PI,0],[-Math.PI/2,0],[0,1.2],[0,-1.2]];
(async()=>{const b=await chromium.launch({executablePath:'/tmp/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});let out={};
for(const spec of [{id:'compact',mode:'compact',vp:{width:844,height:490},pos:[.2,1.48,8.45],angle:[-.055,.034]},{id:'hq',mode:'hq',vp:{width:844,height:490},pos:[.2,1.48,8.45],angle:[-.055,.034]},{id:'portrait',mode:'compact',vp:{width:390,height:844},pos:[.2,1.48,10.8],angle:[.04,.035]},{id:'unbatched',mode:'compact',vp:{width:844,height:490},pos:[.2,1.48,8.45],angle:[-.055,.034],query:'?unbatched&city-unbatched'}]){
 const c=await b.newContext({viewport:spec.vp,deviceScaleFactor:1,hasTouch:true,offline:true}),p=await c.newPage(),errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});let source=path.resolve('Drowned-City-Surface-Forge-'+spec.mode+'.html'),t=Date.now();await p.goto('file://'+source+(spec.query||''));await p.waitForFunction(()=>testState?.previewReady||testState?.error,null,{timeout:420000});let preview=Date.now()-t;await p.evaluate(a=>pose(...a),[1.15,spec.pos,spec.angle]);await p.waitForFunction(()=>testState?.ready||testState?.error,null,{timeout:420000});let ready=Date.now()-t;
 const q={spec,sha:sha(fs.readFileSync(source)),preview,ready,errors,external,frames:{},roots:{},taps:{},state:await p.evaluate(()=>testState)};out[spec.id]=q;
 const shot=async name=>{const v=Buffer.from((await p.evaluate(()=>document.querySelector('canvas').toDataURL('image/png'))).split(',')[1],'base64');fs.writeFileSync(spec.id+'-'+name+'.png',v);return q.frames[name]=sha(v)};
 const pose=async(time=1.15,pos=spec.pos,angle=spec.angle)=>p.evaluate(a=>window.pose(...a),[time,pos,angle]);
 await pose();await shot('hero');for(const t of [0,2.3]){await pose(t);await shot('phase-'+t)}
 await pose(1.15,[.2,1.2,4.5],[.08,-.46]);await shot('near');
 for(const [id,name] of [['tram','original damaged tram body'],['kiosk','flooded ticket kiosk'],['clock','fallen station clock'],['city','terraced city house 199']]){
 await pose();const baseline=await p.evaluate(()=>cameraState());let selected=await p.evaluate(n=>pickPropTest(n),name);let dist=await p.evaluate(()=>cameraState().dist);const before=await p.evaluate(()=>weatherRestProbe());q.roots[id]={selected,dist,source:await p.evaluate(n=>weatherWorldProbe(n),name),before,hashes:[]};
 await p.evaluate(()=>inspectNeutral(.4));for(const [i,a]of angles.entries()){await p.evaluate(([a,e,d])=>inspectPose(a,e,d),[...a,dist]);q.roots[id].hashes.push(await shot(id+'-side-'+i))}
 await p.evaluate(([a,e,d])=>inspectPose(a,e,d),[.85,.28,dist*.53]);await shot(id+'-macro');q.roots[id].after=await p.evaluate(()=>weatherRestProbe());await p.evaluate(()=>restoreInspectLights());await p.evaluate(()=>exitInspectTest());q.roots[id].returned=JSON.stringify(baseline)===JSON.stringify(await p.evaluate(()=>cameraState()));
 }
 if(!['hq','unbatched'].includes(spec.id)){
 for(const [id,prefix]of [['tram','original damaged tram body /'],['kiosk','flooded ticket kiosk /'],['clock','fallen station clock /'],['city','terraced city house']]){
 await pose();const hit=await p.evaluate(n=>{for(let y=20;y<innerHeight-15;y+=17)for(let x=15;x<innerWidth-15;x+=17){let a=probeTap(x,y);if(a?.startsWith(n))return{x,y,name:a}}return null},prefix);if(!hit){q.taps[id]={miss:true};continue}
 let before=await p.evaluate(()=>cameraState());let source=await p.evaluate(n=>weatherWorldProbe(n),hit.name);await p.touchscreen.tap(hit.x,hit.y);let picked=await p.evaluate(()=>cameraState());let digest=await p.evaluate(()=>weatherRestProbe());let hashes=[];for(const [i,a]of angles.entries()){await p.evaluate(([a,e,d])=>inspectPose(a,e,d),[...a,picked.dist]);hashes.push(await shot('tap-'+id+'-'+i))}
 await p.touchscreen.tap(spec.vp.width/2,spec.vp.height/2);let after=await p.evaluate(()=>cameraState());q.taps[id]={hit,picked,source,digest,hashes,returned:JSON.stringify(before)===JSON.stringify(after)};
 }
 }
 q.city=await p.evaluate(()=>cityProbe());q.legacyMaps=await p.evaluate(()=>legacyMapProbe());q.materialHashes=await p.evaluate(()=>assetMaterialProbe());q.contact=await p.evaluate(()=>assetContactProbe());q.blocked=await p.evaluate(()=>[routeProbe([-.1,1.52,0]),routeProbe([-.1,1.52,-26]),routeProbe([5.7,2.16,-7.3])]);
 console.log(spec.id,ready,errors,q.roots.tram.returned,q.taps,q.state.route);fs.writeFileSync('orbit-native-r8.json',JSON.stringify(out,null,2));await c.close();
}
await b.close()})().catch(e=>{console.error(e);process.exit(1)})
