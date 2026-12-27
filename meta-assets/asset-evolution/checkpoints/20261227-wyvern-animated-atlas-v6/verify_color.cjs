const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),crypto=require('crypto'),http=require('http');
const root=path.resolve(__dirname,'..');const mime={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.glb':'model/gltf-binary'};
const server=http.createServer((req,res)=>{let p=path.join(root,decodeURIComponent(req.url.split('?')[0]));if(!fs.existsSync(p)||fs.statSync(p).isDirectory()){res.statusCode=404;return res.end('not found')}res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');fs.createReadStream(p).pipe(res)});function hash(b){return crypto.createHash('sha256').update(b).digest('hex')}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.META_CHROMIUM||'/tmp/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});let receipts=[];fs.mkdirSync(path.join(root,'qa','color-close-frames'),{recursive:true});
try{for(const name of ['Ironback','Needlewing','Crownback','Reedclaw']){
 const page=await browser.newPage({viewport:{width:512,height:512},deviceScaleFactor:1});let errs=[];page.on('pageerror',e=>errs.push(e.message));page.on('requestfailed',r=>errs.push(r.url()+':'+r.failure()?.errorText));await page.goto('http://127.0.0.1:'+server.address().port+'/qa/index.html');await page.waitForFunction(()=>window.ready,{timeout:30000});
 const frames={};let meta={};
 for(const kind of ['source','candidate']){
  const url=kind==='source'?'/shared/'+name+'-Animated-Atlas.gltf':'/shared-q98/'+name+'-Animated-Atlas.gltf';
  meta[kind]=await page.evaluate(async url=>loadModel(url),url);
  let hashes=[];for(let [clip,t,v] of [['Walk_InPlace',0,0.85],['Walk_InPlace',.4,.85],['QuadWalk_InPlace',0,.85],['QuadWalk_InPlace',.45,.85],['Walk_RootMotion',.64,2.4],['QuadWalk_RootMotion',.9,3.1]]){
   const data=await page.evaluate(([c,t,v])=>pose(c,t,v,1.55),[clip,t,v]);
   const buffer=await page.screenshot({type:'png'});const h=hash(buffer);hashes.push({clip,t,v,sha256:h,...data});fs.writeFileSync(path.join(root,'qa','color-close-frames',name+'-'+kind+'-'+hashes.length+'.png'),buffer)}
  frames[kind]=hashes
 }
 let same=frames.source.every((x,i)=>x.sha256===frames.candidate[i].sha256);let moved=frames.candidate[0].sha256!==frames.candidate[1].sha256&&frames.candidate[2].sha256!==frames.candidate[3].sha256;
 receipts.push({name,meta,frames,exactFrames:same,motionChanged:moved,errors:errs});console.log(name,'exact',same,'motion',moved,'errors',errs.length,meta.candidate.verts,meta.candidate.faces,meta.candidate.images);
 fs.writeFileSync(path.join(root,'qa','color-close-runtime-receipt.json'),JSON.stringify({receipts},null,2));await page.close();
 }
}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exit(1)})
