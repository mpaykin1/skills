const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),crypto=require('crypto'),http=require('http');
const root=path.resolve(__dirname,'../..'),out=path.join(root,'anatomy-forge/qa');const mime={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.json':'application/json'};
const server=http.createServer((req,res)=>{let p=path.join(root,decodeURIComponent(req.url.split('?')[0]));if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){res.statusCode=404;return res.end('not found')}res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:'/tmp/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});let receipts=[];
try{for(const [idx,name] of ['Ironback','Needlewing','Crownback','Reedclaw'].entries()){const page=await browser.newPage({viewport:{width:512,height:512},deviceScaleFactor:1});let errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('requestfailed',r=>errs.push(r.url()+':'+r.failure()?.errorText));page.on('console',m=>{if(m.type()==='error')errs.push(m.text())});await page.goto('http://127.0.0.1:'+server.address().port+'/anatomy-forge/qa/index.html');await page.waitForFunction(()=>window.ready,{timeout:30000});
const meta=await page.evaluate(async name=>loadModel('/w10/proc-models/'+name+'-Animated-Atlas.gltf'),name);
const info=await page.evaluate(name=>prepareAnatomy(name),name);
let original=await page.evaluate(()=>motionDigest());let frames={source:[],variant:[],reset:[]},roles=['iris','tooth','claw','tail'];
for(const role of roles){const d=await page.evaluate(role=>anatomyMacro(role,.42,true),role);const b=await page.screenshot();fs.writeFileSync(path.join(out,name+'-'+role+'-source.png'),b);frames.source.push({role,hash:hash(b),...d})}
const selected=(idx+1)%3+1;const a=await page.evaluate(([p,s])=>applyAnatomy(p,s),[selected,733]),b=await page.evaluate(([p,s])=>applyAnatomy(p,s),[selected,733]);if(JSON.stringify(a)!==JSON.stringify(b))throw Error('nondeterministic');
let changed=await page.evaluate(()=>motionDigest());if(JSON.stringify(original)!==JSON.stringify(changed))throw Error('animation changed');if(a.integrity.hash!==info.integrity.hash||a.result.anchorDisplacement>1e-6||!a.result.irisChanged||!a.result.tailChanged||!a.result.teethChanged||!a.result.clawsChanged)throw Error('invariant/empty deformation');
for(const role of roles){const d=await page.evaluate(role=>anatomyMacro(role,.42),role);const b=await page.screenshot();fs.writeFileSync(path.join(out,name+'-'+role+'-variant.png'),b);frames.variant.push({role,hash:hash(b),...d})}
const reset=await page.evaluate(()=>applyAnatomy(0,733));for(const role of roles){await page.evaluate(role=>anatomyMacro(role,.42),role);let b=await page.screenshot();frames.reset.push({role,hash:hash(b)})}
const exactReset=frames.reset.every((x,i)=>x.hash===frames.source[i].hash),differences=frames.variant.map((x,i)=>x.hash!==frames.source[i].hash);
if(!exactReset||!differences.every(Boolean)||errs.length)throw Error('render gate '+name+' '+JSON.stringify({exactReset,differences,errs}));
receipts.push({name,meta,info,variant:a,reset,frames,exactReset,differences,motionOriginal:original,motionAfter:changed,errors:errs});fs.writeFileSync(path.join(out,'native-proof.json'),JSON.stringify({receipts},null,2));console.log(name,a.result,exactReset,differences);await page.close()}
}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exit(1)});
