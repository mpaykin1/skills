const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const h=b=>crypto.createHash('sha256').update(b).digest('hex');
const base=__dirname, url='file://'+path.join(base,'Violet7-Bevy-OBB-Candidate.html');
function mul(m,p){return [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];}
function check(e){let total=0,reject=0,falseReject=0,conservative=0,duplicates=0;const p=e.planes;
 for(let b of e.batches){if(!b.visible)continue;let set=new Set(b.active);duplicates+=b.active.length-set.size;
 for(let i=0;i<b.count;i++){const m=b.matrices.slice(i*16,i*16+16),cx=[];
  for(let j=0;j<8;j++)cx.push(mul(b.parent,mul(m,[b.box[j&1?3:0],b.box[j&2?4:1],b.box[j&4?5:2]])));
  let out=false;for(let k=0;k<24;k+=4){const max=Math.max(...cx.map(q=>p[k]*q[0]+p[k+1]*q[1]+p[k+2]*q[2]+p[k+3]));if(max<-.0000001)out=true;}
  total++;if(!set.has(i)){reject++;if(!out)falseReject++;}else if(out)conservative++;
 }}return {total,reject,falseReject,conservative,duplicates};}
async function main(){
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const errors=[],net=[],records=[];
for(const cfg of [{name:'landscape',width:844,height:390,phases:[0,12,24,48,72,96]},{name:'portrait',width:390,height:844,phases:[0,12,24,48,72,96]}].slice(0,process.env.QUICK?1:2)){
 const c=await browser.newContext({viewport:{width:cfg.width,height:cfg.height},deviceScaleFactor:1,isMobile:cfg.name==='portrait',hasTouch:cfg.name==='portrait',offline:true});
 const page=await c.newPage();page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000});await page.waitForFunction(()=>window.__unified?.ready||window.__unified_error,null,{timeout:420000});console.log('ready',cfg.name,await page.evaluate(()=>({ready:__unified?.ready,error:window.__unified_error})));
 if(!await page.evaluate(()=>__unified.ready))throw Error(await page.evaluate(()=>window.__unified_error));
 for(const t of cfg.phases.slice(0,process.env.QUICK?1:cfg.phases.length)){
   const row={orientation:cfg.name,phase:t,modes:{}};console.log('seek',cfg.name,t);await page.evaluate(t=>__unified.seek(t),t);
   for(const mode of ['off','sphere','obb','off']){
    const tag=mode==='off'&&row.modes.off?'off2':mode;
    console.log('start',mode);const res=await page.evaluate(({mode,t})=>{const d=window.__unified;const start=performance.now();d.metaVisibilityMode(mode);const elapsed=performance.now()-start;return {png:document.querySelector('canvas').toDataURL('image/png').split(',')[1],stats:d.metaVisibility,triangles:d.triangles,draws:d.draws,elapsed,evidence:mode==='obb'?d.metaVisibilityEvidence():null}},{mode,t});
    let png=Buffer.from(res.png,'base64');fs.writeFileSync(path.join(base,`${cfg.name}-${t}-${tag}.png`),png);delete res.png;res.sha=h(png);
    if(res.evidence){res.corner=check(res.evidence);delete res.evidence;if(res.corner.falseReject||res.corner.duplicates)throw Error(JSON.stringify(res.corner))}
    row.modes[tag]=res;console.log(cfg.name,t,tag,res.stats,res.sha.slice(0,12),res.corner||'');
   }
   records.push(row);fs.writeFileSync(path.join(base,process.env.QUICK?'quick-proof.json':'native-proof.json'),JSON.stringify({records,errors,net},null,2));
 }
 await c.close();
}
await browser.close();console.log('done',errors,net);if(errors.length||net.length)process.exit(2);
}
main().catch(e=>{console.error(e);process.exit(1)});
