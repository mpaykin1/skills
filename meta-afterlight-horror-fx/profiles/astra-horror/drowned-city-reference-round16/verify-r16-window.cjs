const imageStore=require('./native-image-store.cjs');const{chromium}=require('playwright'),fs=require('fs'),path=require('path'),crypto=require('crypto'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{let b=await chromium.launch({executablePath:'/tmp/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']}),out={runs:[]};
for(let mode of ['compact','hq','portrait']){
 const portrait=mode==='portrait',file='Drowned-City-Surface-Forge-'+(mode==='hq'?'hq':'compact')+'.html',vp=portrait?{width:390,height:844}:{width:844,height:490},ctx=await b.newContext({viewport:vp,offline:true,deviceScaleFactor:1,hasTouch:portrait,isMobile:portrait}),p=await ctx.newPage(),errors=[],external=[],frames={},pairs={},projection={};p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
 await p.goto('file://'+path.resolve(file));await p.waitForFunction(()=>testState?.previewReady||testState?.error,null,{timeout:300000});if(await p.evaluate(()=>testState.error))throw Error(await p.evaluate(()=>testState.error));
 const q=await p.evaluate(()=>cityWindowProbe()),h=await p.evaluate(()=>cityProbe().houses.find(x=>x.id===199)),r=q.roomRecords.find(x=>x.index===199),cy=h.y+3.74+(r.bottom+r.head)/2,wx=h.x+r.wx,wz=h.z+h.d/2;
 const poses={hero:[portrait?[.2,1.48,10.8]:[.2,1.48,8.45],portrait?[.04,.035]:[-.055,.034]],deep:[[.1,1.52,-17],[.02,.02]],close:[[wx,cy,wz+2.2],[0,0]],oblique:[[wx+.55,cy+.08,wz+1.85],[-Math.atan2(.55,1.85),-.025]]};
 const pose=async(n='hero',t=1.15)=>p.evaluate(([t,pos,a])=>window.pose(t,pos,a),[t,...poses[n]]);
 await pose();await p.waitForFunction(()=>testState?.ready||testState?.error,null,{timeout:300000});if(await p.evaluate(()=>testState.error))throw Error(await p.evaluate(()=>testState.error));console.log(mode,'ready',q.rooms,q.sourceRays,q.attributeBytes);
 const shot=async name=>{let f=Buffer.from((await p.evaluate(()=>document.querySelector('canvas').toDataURL('image/png'))).split(',')[1],'base64');return frames[name]=imageStore.put('window-'+mode+'-'+name+'.png',f)};
 const apply=async(n,m)=>{await p.evaluate(m=>cityWindowSource(m),m);await pose(n)}; // R15 pose itself performs two settled invalidate/draw passes.
 for(let n of ['hero','deep','close','oblique']){await apply(n,1);await shot(n);projection[n]=await p.evaluate(()=>cityWindowProjection());}
 for(let n of(mode==='compact'?['hero','deep','close']:['hero','close'])){await apply(n,1);let on=await shot(n+'-on');await apply(n,0);let off=await shot(n+'-off');await apply(n,2);let negative=await shot(n+'-uniform');await apply(n,1);let reon=await shot(n+'-reon');pairs[n]={on,off,negative,reon,exact:on===reon,changed:on!==off,negativeDifferent:on!==negative};}
 if(mode==='compact'){
  for(let n of ['hero','deep','close']){await p.evaluate(()=>waterOptics('debug-normal',true));await pose(n);await shot(n+'-water-mask');await p.evaluate(()=>waterOptics('debug-normal',false));}
  // Inherited eight physical/water source pairs are independently captured on the exact same artifact by verify-r15-water.

 }
 let interaction=null;if(portrait){await apply('close',1);let before=await p.evaluate(()=>cameraState());let hit=await p.evaluate(()=>{for(let y=Math.round(innerHeight*.2);y<innerHeight*.8;y+=13)for(let x=Math.round(innerWidth*.15);x<innerWidth*.85;x+=13){let n=probeTap(x,y);if(n?.startsWith('terraced city house 199'))return{x,y,name:n}}return null});if(hit){await p.touchscreen.tap(hit.x,hit.y);let picked=await p.evaluate(()=>cameraState());let ids=[];for(let [i,a]of [[0,[0,0]],[1,[Math.PI/2,0]],[2,[Math.PI,0]],[3,[-Math.PI/2,0]],[4,[0,1.2]],[5,[0,-1.2]]]){await p.evaluate(([a,e,d])=>inspectPose(a,e,d),[...a,picked.dist]);ids.push(await shot('tap-city-'+i));}await p.touchscreen.tap(195,422);interaction={hit,picked,frames:ids,returned:JSON.stringify(before)===JSON.stringify(await p.evaluate(()=>cameraState()))};}else interaction={miss:true};}
 await apply('hero',1);
 const state=await p.evaluate(()=>({route:testState.route,architecture:testState.architecture,staticBatch:testState.staticBatch,cityBatch:testState.cityBatch,surfaceDigest:testState.surfaceDigest,contact:assetContactProbe(),windows:cityWindowProbe(),localContrast:localContrastProbe()}));
 out.runs.push({mode,artifactSha256:sha(fs.readFileSync(file)),vp,poses,frames,pairs,projection,selectedRoom:r.id,interaction,state,errors,external});fs.writeFileSync('window-native-proof.json',JSON.stringify(out,null,2));console.log(mode,'done',pairs,interaction,errors,external);await ctx.close();
}
await b.close()})().catch(e=>{console.error(e);process.exit(1)});
