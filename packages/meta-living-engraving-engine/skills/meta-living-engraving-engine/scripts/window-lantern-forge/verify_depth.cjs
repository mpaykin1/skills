const {chromium}=require('/opt/codex/cua_node/lib/node_modules/playwright'),fs=require('fs'),path=require('path');
(async()=>{const b=await chromium.launch({executablePath:'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const receipts=[];
for(let [lab,file] of [['candidate','Violet4-Source-Lanterns.html']]){
 const p=await b.newPage({viewport:{width:360,height:240},deviceScaleFactor:1,isMobile:true,hasTouch:true}),errs=[],net=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
 await p.goto('file://'+path.resolve(__dirname,file));await p.waitForFunction(()=>window.__unified?.ready||window.__unified_error,undefined,{timeout:180000});let err=await p.evaluate(()=>window.__unified_error);if(err)throw Error(err);
 let r=await p.evaluate(()=>{let D=__unified;D.seek(0);return {models:D.models,draws:D.draws,triangles:D.triangles,actors:D.models.filter(x=>['hero','titan'].includes(x.kind)).map(x=>D.actorPose(x.id)),windows:Object.fromEntries(Object.entries(D.windowStats.buildings).map(([k,v])=>[k,v.low.records])),fixtures:D.w20Fixtures||null,vLights:D.vLightAll().length,depthStatus:D.w20DepthStatus()}});if(r.depthStatus.oldRowsUsed!==0||r.depthStatus.activeApertures!==47)throw Error('stale depth accepted');console.log(lab,'models',r.models.length,'draws',r.draws,'triangles',r.triangles,'fixtures',r.fixtures?Object.values(r.fixtures).reduce((a,b)=>a+b.count,0):null);
 let shots=[];
 async function capture(name){try{let d=await p.evaluate(()=>document.querySelector('canvas').toDataURL('image/png'));fs.writeFileSync(path.join(__dirname,lab+'-depth-'+name+'.png'),Buffer.from(d.split(',')[1],'base64'));shots.push(name)}catch(e){console.log('capture error',String(e))}}
 await capture('world');
 // Actual close-up of six street models: target original source placement, not proxy ray. 
 const first=r.models.find(x=>x.kind==='street-lantern');let tests=[];
 if(lab==='candidate'){
  let xy=await p.evaluate(m=>{let D=__unified,tar=[m.position[0],m.position[1]+2.8,m.position[2]];D.vLightCamera([tar[0]+.5,tar[1]+.1,tar[2]+3],tar);return D.findTap(m.id)},first);console.log('street tap',xy);
  if(!xy)throw Error('street actual geometry pickable witness missing');
  await p.touchscreen.tap(xy.x,xy.y);let got=await p.evaluate(()=>__unified.inspect);if(got?.id!==first.id)throw Error('street inspect mismatch '+JSON.stringify(got));tests.push({street:got});await capture('street-inspect');await p.touchscreen.tap(180,120);if(await p.evaluate(()=>__unified.inspect))throw Error('return mismatch');
  // Actual window fixture camera in 3 different source families, use known visible aperture.
  let tested=new Set();for(const [house,v] of Object.entries(r.fixtures))for(const f of v.instances){if(tested.has(f.i))continue;tested.add(f.i);let v=await p.evaluate(({house,id})=>__unified.w20FixtureCamera(house,id),{house,id:f.id});if(!v||v.source!==f.source)throw Error('actual fixture camera source');tests.push({house,id:f.id,source:f.source,camera:v});await capture('fixture-'+f.i);let hit=await p.evaluate(({house,id})=>__unified.w20FindFixtureTap(house,id),{house,id:f.id});console.log('inner real tap',hit);if(hit){await p.touchscreen.tap(hit.x,hit.y);let ii=await p.evaluate(()=>__unified.inspect);if(ii?.id!==house+'#fixture-'+f.id)throw Error('individual inspect failed '+JSON.stringify(ii));await capture('inner-inspect-'+f.i);await p.touchscreen.tap(180,120);if(await p.evaluate(()=>__unified.inspect))throw Error('inner return failed');tests.push({fixtureHit:hit,inspect:ii,returned:true})}if(tested.size===3)break}
 }
 let res={lab,draws:r.draws,triangles:r.triangles,models:r.models,actors:r.actors,windows:Object.fromEntries(Object.entries(r.windows).map(([k,v])=>[k,v.map(r=>({id:r.id,warm:r.warm,fixture:r.fixture,depth:r.backZ}))])),fixtures:r.fixtures,vLights:r.vLights,depthStatus:r.depthStatus,errors:errs,externalRequests:net,shots,tests};receipts.push(res);fs.writeFileSync(path.join(__dirname,'runtime-depth-receipt.json'),JSON.stringify(receipts,null,2));await p.close();if(errs.length||net.length)throw Error('runtime failure');
}
await b.close();
})().catch(e=>{console.error(e);process.exit(1)})
