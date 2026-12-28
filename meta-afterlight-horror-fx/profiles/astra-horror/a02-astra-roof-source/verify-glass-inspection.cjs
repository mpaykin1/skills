// Targeted supplemental C14: real tap into a fractured sheet assembly; no shader or source changes.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex'),time=1.15,viewport={width:844,height:490};
const angles=[[0,0],[Math.PI/2,0],[Math.PI,0],[-Math.PI/2,0],[0,1.32],[0,-1.32]];
const aim=(eye,at)=>{let d=at.map((x,i)=>x-eye[i]);return [time,eye,[Math.atan2(d[0],-d[2]),Math.asin(d[1]/Math.hypot(...d))]]};
const glass=aim([-.72,8.32,-3.33],[-2.18,10.6,-5.25]),file='Drowned-City-Surface-Forge-compact.html';
(async()=>{const b=await chromium.launch({executablePath:'/tmp/chromium',headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const c=await b.newContext({viewport,deviceScaleFactor:1,offline:true,hasTouch:true}),p=await c.newPage(),errors=[],external=[],frames={},started=Date.now();
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
 const pose=async()=>p.evaluate(a=>window.pose(...a),glass);const cap=async(n,save=true)=>{const buf=Buffer.from((await p.evaluate(()=>document.querySelector('canvas').toDataURL('image/png'))).split(',')[1],'base64');if(save)fs.writeFileSync('glass-inspect-'+n+'.png',buf);return frames[n]=sha(buf)};
 await p.goto('file://'+path.resolve(file)+'?roof-proof');await p.waitForFunction(()=>testState?.previewReady||testState?.error,null,{timeout:420000});await pose();await p.waitForFunction(()=>testState?.ready||testState?.error,null,{timeout:420000});if(await p.evaluate(()=>testState.error))throw Error(await p.evaluate(()=>testState.error));console.log('targeted glass ready',Date.now()-started);
 await pose();await cap('before');const pre=await p.evaluate(()=>cameraState());
 const hit=await p.evaluate(()=>{let uniq=new Set;for(let [name,x,y]of roofFabricProbes()){if(!name.startsWith('Canopy fractured glass saddle')||x<4||x>innerWidth-4||y<4||y>innerHeight-4)continue;for(let [dx,dy]of[[0,0],[1,1],[-1,1],[1,-1],[-1,-1]]){let px=Math.round(x+dx),py=Math.round(y+dy),k=px+':'+py;if(uniq.has(k))continue;uniq.add(k);let found=probeTap(px,py);if(found&&found.startsWith('Canopy fractured glass saddle'))return {x:px,y:py,name:found};}}return null;});
 let selected=null,restored=false,returnExact=false,fullShots=[];
 if(hit){await p.touchscreen.tap(hit.x,hit.y);selected=await p.evaluate(()=>cameraState());if(!selected.inspect||selected.selected!==hit.name)throw Error('tap selected wrong root: '+JSON.stringify(selected)); await p.evaluate(()=>inspectNeutral(.57));
 for(let [i,[a,e]]of angles.entries()){await p.evaluate(v=>inspectPose(...v),[a,e,selected.dist*.68]);fullShots.push(await cap('side-'+i));}
 await p.evaluate(()=>restoreInspectLights());await p.touchscreen.tap(420,300);restored=JSON.stringify(pre)===JSON.stringify(await p.evaluate(()=>cameraState()));await pose();returnExact=frames.before===await cap('return',false);}
 const result={artifact:sha(fs.readFileSync(file)),viewport,camera:glass,scope:'actual glass-root touchscreen selection, six real native orientations and exact frozen world return; not complete scene acceptance',hit,selected,pre,restored,returnExact,fullShots,frames,errors,external,totalMs:Date.now()-started};
 fs.writeFileSync('proof-glass-inspection.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));await c.close();await b.close();if(!hit||!restored||!returnExact||new Set(fullShots).size!==6||errors.length||external.length)process.exit(2);
})().catch(e=>{console.error(e);process.exit(1)})
