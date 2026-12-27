const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),crypto=require('crypto'),http=require('http');
const root=path.resolve(__dirname,'../..');const mime={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{let p=path.join(root,decodeURIComponent(req.url.split('?')[0]));if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){res.statusCode=404;return res.end('not found')}res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});function hash(b){return crypto.createHash('sha256').update(b).digest('hex')}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:'/tmp/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});let receipts=[];fs.mkdirSync(path.join(root,'w13m','qa','macro-frames'),{recursive:true});
try{for(const name of ['Ironback','Needlewing','Crownback','Reedclaw']){
 const page=await browser.newPage({viewport:{width:512,height:512},deviceScaleFactor:1});let reqs=[];page.on('request',r=>reqs.push(r.url()));let errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('requestfailed',r=>errs.push(r.url()+':'+r.failure()?.errorText));await page.goto('http://127.0.0.1:'+server.address().port+'/w13m/qa/index.html');await page.waitForFunction(()=>window.ready,{timeout:30000});
 const frames={};let meta={};let motion={};
 for(const kind of ['source','candidate']){
  const url=kind==='source'?'/w12/proc-models/'+name+'-Animated-Atlas.gltf':'/w13m/proc-models/'+name+'-Animated-Atlas.gltf';
  meta[kind]=await page.evaluate(async url=>loadModel(url),url); motion[kind]=await page.evaluate(()=>motionSamples());
  let hashes=[];for(let [clip,t,v] of [['Walk_InPlace',0,0.85],['Walk_InPlace',.4,.85],['QuadWalk_InPlace',0,.85],['QuadWalk_InPlace',.45,.85],['Walk_RootMotion',.64,2.4],['QuadWalk_RootMotion',.9,3.1]]){
   const data=await page.evaluate(([c,t,v])=>poseMacro(c,t,v),[clip,t,v]);
   const buffer=await page.screenshot({type:'png'});const h=hash(buffer);hashes.push({clip,t,v,sha256:h,...data});fs.writeFileSync(path.join(root,'w13m','qa','macro-frames',name+'-'+kind+'-'+hashes.length+'.png'),buffer)}
  frames[kind]=hashes
 }
 const s=motion.source,d=motion.candidate;let count=0,maxPosition=0,maxAngle=0,maxMorph=0;let worst='';
 if(JSON.stringify(s.bones)!==JSON.stringify(d.bones)||JSON.stringify(s.morphs)!==JSON.stringify(d.morphs))throw Error('bone/morph mismatch');
 for(let k=0;k<s.clips.length;k++){const a=s.clips[k],b=d.clips[k];if(a.name!==b.name||a.duration!==b.duration||JSON.stringify(a.times)!==JSON.stringify(b.times))throw Error('timeline differs');
  for(let i=0;i<a.rows.length;i++){const x=a.rows[i],y=b.rows[i];count++;
   for(let j=0;j<s.bones.length;j++){const p=j*7,e=Math.hypot(x[p]-y[p],x[p+1]-y[p+1],x[p+2]-y[p+2]);if(e>maxPosition){maxPosition=e;worst=s.bones[j]+' '+a.name+' '+a.times[i]};maxAngle=Math.max(maxAngle,2*Math.acos(Math.min(1,Math.abs(x[p+3]*y[p+3]+x[p+4]*y[p+4]+x[p+5]*y[p+5]+x[p+6]*y[p+6]+0*x[p]))))}
   for(let p=s.bones.length*7;p<x.length;p++)maxMorph=Math.max(maxMorph,Math.abs(x[p]-y[p]));
  }
 }
 const procReceipt=await page.evaluate(()=>({textures:window.textureReceipt,horn:window.hornReceipt,scute:window.scuteReceipt,hide:window.hideReceipt}));const motionError={sampleCount:count,bones:s.bones.length,maxPosition,maxAngle,maxMorph,worst};
 let same=frames.source.every((x,i)=>x.sha256===frames.candidate[i].sha256);let moved=frames.candidate[0].sha256!==frames.candidate[1].sha256&&frames.candidate[2].sha256!==frames.candidate[3].sha256;
 receipts.push({name,meta,frames,exactFrames:same,motionChanged:moved,errors:errs,motionError,procReceipt,requests:reqs});console.log(name,'exact',same,'motion',moved,'errors',errs.length,meta.candidate.verts,meta.candidate.faces,meta.candidate.images);
 fs.writeFileSync(path.join(root,'w13m','qa','macro-runtime-receipt.json'),JSON.stringify({receipts},null,2));await page.close();
 }
}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exit(1)})
