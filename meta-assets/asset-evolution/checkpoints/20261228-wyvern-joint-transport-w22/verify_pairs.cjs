const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),crypto=require('crypto');const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const prior=JSON.parse(fs.readFileSync(path.resolve(process.env.WYVERN_RECOVERY_ROOT,'w21/offline/pairs-proof.json')));const names=['Ironback','Needlewing','Crownback','Reedclaw'],poses=[['Walk_InPlace',0,.85],['Walk_InPlace',.4,.85],['QuadWalk_InPlace',0,.85],['QuadWalk_InPlace',.45,.85],['Walk_RootMotion',.64,2.4],['QuadWalk_RootMotion',.9,3.1]];
const views=[...['near','far','close'].flatMap(r=>poses.map(([clip,t,v],i)=>({kind:r,clip,t,v,z:r==='near'?1.55:r==='far'?2.8:1.0,id:r+'-'+i}))),...poses.map(([clip,t,v],i)=>({kind:'reverseClose',clip,t,v:v+Math.PI,z:1.05,id:'reverseClose-'+i}))];
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});let all=[];try{for(const name of names){let result={name,rows:{}};for(const kind of ['source','candidate']){const context=await browser.newContext({viewport:{width:512,height:512},deviceScaleFactor:1,offline:true,hasTouch:true});const p=await context.newPage();const errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});const html=kind==='source'?'/tmp/w21-candidate/'+name+'-W21-Exact-Armor.html':'/tmp/w22-candidate/'+name+'-W22-Exact-Joint-Source.html';const begun=performance.now();await p.goto('file://'+path.resolve(__dirname,html)+'#qa');await p.waitForFunction(()=>window.testState?.textureReady||window.testState?.errors.length||document.body.dataset.error,undefined,{timeout:90000});const st=await p.evaluate(()=>window.testState);const readyMs=performance.now()-begun;if(!st.textureReady||st.errors.length)throw Error('not loaded '+JSON.stringify(st));
const payload=await p.evaluate(async kind=>{
 const sha=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
 const base=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));let rows=[];
 for(const [key,v] of Object.entries(window.EMBEDDED_MODEL)){
  if(key==='recipes'){rows.push({key,index:0,sha256:await sha(new TextEncoder().encode(JSON.stringify(v)))});continue}
  for(const [index,x] of (Array.isArray(v)?v:[v]).entries()){
   const b=base(x),wrapper=b[0]===31&&b[1]===139?'gzip':b[0]===120?'deflate':null;
   const raw=wrapper?new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream(wrapper))).arrayBuffer()):b;
   rows.push({key,index,bytes:raw.length,sha256:await sha(raw)})
  }
 }
 return{rows,packingReceipt:window.packReceipt||null,packedReleased:packed===null}
},kind);
let hashes=[],firstFrameMs=null;for(const v of views){await p.evaluate(v=>testPose(v.clip,v.t,v.v,v.z),v);const b=await p.screenshot({timeout:90000});if(firstFrameMs===null)firstFrameMs=performance.now()-begun;hashes.push({id:v.id,sha:hash(b)});}
result.rows[kind]={st,payload,hashes,errors,external,readyMs,firstFrameMs};await context.close();if(errors.length||external.length)throw Error('native errors '+JSON.stringify({errors,external}));}
const a=result.rows.source,b=result.rows.candidate;result.exact={
 nativeFrames:JSON.stringify(a.hashes)===JSON.stringify(b.hashes),
 freshSourceFrozen:JSON.stringify(a.hashes)===JSON.stringify(prior.find(x=>x.name===name).rows.candidate.hashes),
 canonicalPayloads:JSON.stringify(a.payload.rows)===JSON.stringify(b.payload.rows),
 receipt:b.payload.packingReceipt.segments===11&&b.payload.packingReceipt.restoredJobs===16&&b.payload.packedReleased,
 clipNames:JSON.stringify(a.st.clips)===JSON.stringify(b.st.clips),
 triangleCount:a.st.modelTris===b.st.modelTris
};all.push(result);fs.writeFileSync(path.join(__dirname,'pairs-proof.json'),JSON.stringify(all,null,2));console.log(name,JSON.stringify(result.exact),b.st.clips.length,b.st.modelTris,b.payload.packingReceipt);if(Object.values(result.exact).some(v=>!v))throw Error('pair gate '+name+JSON.stringify(result.exact));}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)})
