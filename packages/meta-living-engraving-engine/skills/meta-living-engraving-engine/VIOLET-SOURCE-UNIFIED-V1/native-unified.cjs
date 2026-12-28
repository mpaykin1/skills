const fs=require('node:fs'),crypto=require('node:crypto'),path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const file=path.resolve(process.argv[2]||'Violet8-SafeUnified-Transport.html'),root=path.resolve(process.env.V_PROOF_DIR||path.dirname(file)),portrait=process.env.V_ORIENTATION==='portrait',start=Date.now(),deadline=start+Number(process.env.V_CAP_MS||305000);
const report={status:'RUNNING',sourceSHA:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),scope:'ordinary actual full-world software WebGL renderer, not physical iPhone/FPS; source art parity separately requires old matched frame',orientation:portrait?'portrait':'landscape',events:[],errors:[],network:[]};
function record(k,v){report.events.push({step:k,elapsedMS:Date.now()-start,...v});fs.writeFileSync(path.join(root,'native-'+report.orientation+'.json'),JSON.stringify(report,null,2));console.log(k,JSON.stringify(v).slice(0,1800));}
const left=()=>deadline-Date.now();
async function run(){
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
 try{
  const context=await browser.newContext({viewport:portrait?{width:390,height:844}:{width:844,height:390},deviceScaleFactor:1,isMobile:portrait,hasTouch:portrait,offline:true});
  const page=await context.newPage();
  page.on('pageerror',e=>{report.errors.push(String(e));record('error',{value:String(e)})});page.on('request',r=>{if(/^https?:/.test(r.url()))report.network.push(r.url())});page.on('console',m=>{if(m.type()==='error'){report.errors.push(m.text());record('console-error',{value:m.text().slice(0,400)})}});
  await page.goto(pathToFileURL(file).href,{waitUntil:'domcontentloaded',timeout:Math.min(left(),120000)});record('DOM',{});
  await page.waitForFunction(()=>window.__unified?.dataReady||window.__unified_error,null,{timeout:Math.min(left()-3000,210000)});
  const data=await page.evaluate(()=>({error:window.__unified_error||null,dataReady:!!window.__unified?.dataReady,ready:!!window.__unified?.ready,models:window.__unified?.models?.map(o=>({id:o.id,kind:o.kind,triangles:o.triangles,rigged:o.rigged,clips:o.clips,source:o.source,bodyMotion:o.bodyMotion})),frame:window.__unified?.actualFrameProbe?.()}));record('source-data',data);
  if(data.error||!data.dataReady)throw Error(data.error||'source not ready');
  await page.waitForFunction(()=>window.__unified?.ready||window.__unified_error,null,{timeout:Math.min(left()-3000,230000)});
  const result=await page.evaluate(()=>{const d=window.__unified;const models=d.models||[],fixtures=Object.values(d.w20Fixtures||{}).reduce((n,m)=>n+m.count,0);return {ready:d.ready,error:window.__unified_error||null,actualPresented:d.actualPresentedPhase,frame:d.actualFrameProbe(),draws:d.draws,triangles:d.triangles,models:models.length,kindCounts:models.reduce((a,m)=>(a[m.kind]=(a[m.kind]||0)+1,a),{}),fixtureCount:fixtures,actorSchedule:d.actorSchedule(),heroSource:models.find(m=>m.id==='Archivist')?.source,hasOriginalHeroBody:models.find(m=>m.id==='Archivist')?.bodyMotion};});record('first-actual-live',result);
  if(!result.ready||!result.frame.completed||result.frame.pacer.maximumOutstanding!==1||result.models!==18||result.fixtureCount!==47)throw Error('actual presentation/inventory mismatch');
  // An actual full RGBA frame only after a settled finite test phase; no stale screenshot.
  if(left()>60000){
   const phase=0;
   const frame=await page.evaluate(async phase=>{const d=window.__unified;await d.seek(phase);await d.awaitActualFrame({t:phase,timeout:100000});const c=document.querySelector('canvas');return {png:c.toDataURL('image/png').split(',')[1],phase:d.actualPresentedPhase,frame:d.actualFrameProbe(),inspect:d.inspect,draws:d.draws,triangles:d.triangles}} ,phase);
   const p=Buffer.from(frame.png,'base64');delete frame.png;const out=path.join(root,'native-'+report.orientation+'-finite.png');fs.writeFileSync(out,p);frame.pngSha=crypto.createHash('sha256').update(p).digest('hex');frame.bytes=p.length;record('frozen-native-pixels',frame);
   if(left()>55000&&process.env.V_TAP==='1'){
    const pos=await page.evaluate(()=>__unified.project('Archivist'));record('hero-projection',pos);
    if(Number.isFinite(pos.x)&&Number.isFinite(pos.y)&&pos.x>=0&&pos.y>=0&&pos.x<(portrait?390:844)&&pos.y<(portrait?844:390)){
     if(portrait)await page.touchscreen.tap(pos.x,pos.y);else await page.mouse.click(pos.x,pos.y);
     const tapped=await page.evaluate(async()=>{const d=__unified;await d.awaitActualFrame({timeout:90000});return {inspect:d.inspect,hero:d.actorPose('Archivist'),frame:d.actualFrameProbe()}});record('actual-hero-tap',tapped);
    }
   }
  }else record('frozen-native-pixels',{status:'NOT_RUN; time cap after actual startup'});
  report.status='SCOPED_NATIVE_STARTUP_PASS';
 }catch(e){report.status='HOLD';report.error=String(e);record('HOLD',{reason:String(e)});}
 finally {try{await browser.close()}catch(e){}}
 fs.writeFileSync(path.join(root,'native-'+report.orientation+'.json'),JSON.stringify(report,null,2));console.log('DONE',report.status,'errors',report.errors.length,'network',report.network.length);
 if(report.status==='HOLD'||report.errors.length||report.network.length)process.exitCode=2;
}
run().catch(e=>{report.status='HOLD';record('fatal',{reason:String(e)});process.exitCode=2});
