const P=require('/opt/codex/cua_node/lib/node_modules/playwright'),B=require('./chromium'),fs=require('fs'),path=require('path'),assert=require('assert'),{pathToFileURL}=require('url'),T=require('./three.cjs');
const native=JSON.parse(fs.readFileSync('native-V-proof.json')).render_receivers;
const cv=x=>[x[0],x[2],-x[1]],vec=x=>new T.Vector3(...cv(x));
(async()=>{let b=await P.chromium.launch({headless:true,executablePath:await B.executablePath(),args:B.args.filter(x=>x!=='--single-process')});let result={};
for(let [o,v]of [['landscape',{width:844,height:390}],['portrait',{width:390,height:730}]]){
 let p=await b.newPage({viewport:v,hasTouch:true}),err=[],http=[];p.on('pageerror',e=>err.push(e.message));p.on('console',m=>{if(m.type()==='error')err.push(m.text())});p.on('request',r=>{if(/^https?:/.test(r.url()))http.push(r.url())});await p.goto(pathToFileURL(path.resolve('Violet-Titan-Window-Light-V-Mobile.html')).href,{timeout:120000});await p.waitForFunction(()=>__unified?.ready||window.__unified_error,{},{timeout:120000});assert(!(await p.evaluate(()=>window.__unified_error)));
 await p.evaluate(()=>__unified.seek(0));const records=await p.evaluate(()=>__unified.vLightAll());assert.equal(records.filter(r=>r.staticDepth).length,47);
 let images={};const take=async(name)=>{let a=await p.evaluate(()=>({img:document.querySelector('canvas').toDataURL().split(',')[1],active:__unified.vLightStats.selected,phase:__unified.phase}));fs.writeFileSync('V-receiver-'+o+'-'+name+'.png',Buffer.from(a.img,'base64'));delete a.img;return a};
 for(let [kind,r]of Object.entries(native)){
  let point=vec(r.point),N=vec(r.normal),D=vec(r.dir),t=N.clone().cross(D).normalize(),eye=point.clone().addScaledVector(N,kind==='ground'?1.5:1.15).addScaledVector(t,.65).add(new T.Vector3(0,.35,0));
  // exact actual native receiver is a real existing browser world point, cross-engine source alignment checked separately.
  await p.evaluate(([a,b])=>__unified.vLightCamera(a,b),[eye.toArray(),point.toArray()]);
  await p.evaluate(([family,id])=>__unified.vLightControl(true,{family,id}),[r.family,r.id]);let on=await take(kind+'-on');assert.equal(on.active.length,1);assert(on.active[0].family===r.family&&on.active[0].id===r.id);
  await p.evaluate(()=>__unified.vLightControl(false));let off=await take(kind+'-off');
  // Use an actual unlit source from this family or another family. No source selected, exact control.
  let unlit=await p.evaluate(()=>{let a=__unified.windowStats.buildings;for(let [family,b]of Object.entries(a))for(let z of b.low.records)if(!z.warm)return {family,id:z.id};return null});assert(unlit);
  await p.evaluate(q=>__unified.vLightControl(true,q),unlit);let control=await take(kind+'-unlit-control');assert.equal(control.active.length,0);
  images[kind]={receiver:r,eye:eye.toArray(),target:point.toArray(),on,off,control,unlit};
 }
 await p.evaluate(()=>{__unified.vLightCamera(null,null);__unified.vLightControl(false);__unified.seek(0)});let base=await take('prior-disabled');assert(!err.length&&!http.length,err);await p.close();
 // Exact old, unmodified HTML at same phase to ensure zero-light shader leaves prior scene unaltered.
 p=await b.newPage({viewport:v,hasTouch:true});await p.goto(pathToFileURL(path.resolve('mobile-rollback.html')).href,{timeout:120000});await p.waitForFunction(()=>__unified?.ready||window.__unified_error,{},{timeout:120000});await p.evaluate(()=>__unified.seek(0));let old=await p.evaluate(()=>document.querySelector('canvas').toDataURL().split(',')[1]);fs.writeFileSync('V-receiver-'+o+'-prior-exact.png',Buffer.from(old,'base64'));await p.close();
 result[o]={images,base,err,http};fs.writeFileSync('receiver-V-proof.json',JSON.stringify(result,null,2));console.log(o,'actual receiver passes')
}await b.close()})().catch(e=>{console.error(e);process.exit(1)})
