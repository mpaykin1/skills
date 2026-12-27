const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{const browser=await chromium.launch({executablePath:'/tmp/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});const proofs={};
for(const spec of [{mode:'compact',viewport:{width:844,height:490},position:[.20,1.48,8.45],angles:[-.055,.034]},{mode:'portrait',viewport:{width:390,height:844},position:[.20,1.48,10.8],angles:[.04,.035]}]){
 const ctx=await browser.newContext({viewport:spec.viewport,deviceScaleFactor:1,hasTouch:true,offline:true}),p=await ctx.newPage(),errs=[],requests=[];
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('request',r=>requests.push(r.url()));const ts=Date.now();
 await p.goto('file://'+path.join(__dirname,'Drowned-City-Surface-Forge-'+(spec.mode==='hq'?'hq':'compact')+'.html'));await p.waitForFunction(()=>window.testState?.previewReady||window.testState?.error||document.body.dataset.error,null,{timeout:120000});const previewMs=Date.now()-ts;await p.evaluate(a=>pose(...a),[0,spec.position,spec.angles]);await p.waitForFunction(()=>window.testState?.ready||window.testState?.error||document.body.dataset.error,null,{timeout:120000});const readyMs=Date.now()-ts;
 const state=await p.evaluate(()=>window.testState);if(state.error||!state.ready)throw Error(JSON.stringify(state));let frames=[];for(let i=0;i<3;i++){
  const q=await p.evaluate(a=>pose(...a),[i*1.15,spec.position,spec.angles]);const b=await p.screenshot({path:spec.mode+'-ref-'+i+'.png'});frames.push({hash:sha(b),...q});
 }
 let taps=[];
 for(const target of ['original damaged tram body','flooded ticket kiosk','fallen station clock']){
   if(spec.mode==='hq')break;
   await p.evaluate(a=>pose(...a),[1,spec.position,spec.angles]);const fixed=(spec.mode==='portrait'?{'original damaged tram body':[345,388],'flooded ticket kiosk':[15,366],'fallen station clock':[48,432]}:{'original damaged tram body':[774,168],'flooded ticket kiosk':[158,157],'fallen station clock':[235,245]})[target];const hit=await p.evaluate(([n,xy])=>window.probeTap(...xy)===n?xy:null,[target,fixed]);
   if(!hit){taps.push({target,miss:true});continue}
   const before=await p.evaluate(()=>cameraState());await p.touchscreen.tap(hit[0],hit[1]);const picked=await p.evaluate(()=>cameraState());let hashes=[];
   if(picked.inspect){for(const [a,e] of [[0,0],[Math.PI/2,0],[Math.PI,0],[-Math.PI/2,0],[0,1.20],[0,-1.20]]){await p.evaluate(([a,e])=>inspectPose(a,e,undefined===null?null:cameraState().dist),[a,e]);const b=await p.screenshot({path:spec.mode+'-inspect-'+target.replace(/ /g,'-')+'-'+hashes.length+'.png'});hashes.push(sha(b))}
     await p.touchscreen.tap(spec.viewport.width/2,spec.viewport.height/2)}
   const after=await p.evaluate(()=>cameraState());taps.push({target,pixel:hit,selected:picked.selected,inspected:picked.inspect,returns:JSON.stringify(before.pos)===JSON.stringify(after.pos)&&before.yaw===after.yaw&&before.pitch===after.pitch&&!after.inspect,hashes});
 }
 const blocked=await p.evaluate(()=>[routeProbe([-.1,1.52,0]),routeProbe([-.1,1.52,-26]),routeProbe([5.7,2.16,-7.3])]);
 proofs[spec.mode]={previewMs,readyMs,state,frames,taps,blocked,errors:errs,external:requests.filter(u=>/^https?:/.test(u)).length};console.log(spec.mode,previewMs,readyMs,state.route,frames.map(f=>f.stats),taps.map(t=>[t.target,t.inspected,t.returns,t.miss]),'errors',errs.length);await ctx.close();
}
await browser.close();fs.writeFileSync('proof-reference.json',JSON.stringify(proofs,null,2));if(Object.values(proofs).some(v=>v.errors.length||v.external||v.state.route.collisionHits||v.frames.some(f=>f.colliding)||v.frames[0].hash===v.frames[2].hash||v.taps.some(t=>t.miss||!t.inspected||!t.returns)))process.exit(2)
})().catch(e=>{console.error(e);process.exit(1)})
