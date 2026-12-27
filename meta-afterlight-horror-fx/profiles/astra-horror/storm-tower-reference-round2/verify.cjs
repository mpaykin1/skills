const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),crypto=require('crypto');
async function capture(p,file){const uri=await p.evaluate(()=>document.querySelector('canvas').toDataURL('image/png'));const b=Buffer.from(uri.split(',')[1],'base64');fs.writeFileSync(file,b);return b}
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{const b=await chromium.launch({executablePath:'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const proof={files:{},runs:[],pairs:[]};
for(const mode of ['compact','hq']){let p=await b.newPage({viewport:{width:844,height:490},deviceScaleFactor:1,hasTouch:true});p.setDefaultTimeout(120000);const errs=[],ext=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',e=>{if(e.type()==='error')errs.push(e.text())});p.on('request',r=>{if(/^https?:/.test(r.url()))ext.push(r.url())});await p.context().setOffline(true);
 console.log('start',mode);let t=Date.now();await p.goto('file://'+path.resolve('Storm-Tower-'+mode+'.html'));await p.waitForFunction(()=>testState?.previewReady||testState?.error,{timeout:60000});let previewMs=Date.now()-t;
 await p.waitForFunction(()=>testState?.frames>=2||testState?.error,{timeout:60000});let previewFrameMs=Date.now()-t;const previewFrames=await p.evaluate(()=>testState.frames);
 await p.waitForFunction(()=>testState?.ready||testState?.error,{timeout:90000});const readyMs=Date.now()-t;let state=await p.evaluate(()=>JSON.parse(JSON.stringify(testState)));if(state.error)throw Error(state.error);
 console.log('ready',mode,readyMs,state.stats,state.exactCompact);const poses=[[.6,0,-.105,.20],[3.4,0,-.105,.20],[12.60,0,-.105,.20],[2.2,27,.16,.21],[2.2,85,.55,.05],[2.2,187,.8,-.17],[2.2,232,-.55,-.20]];let frames=[];
 for(let i=0;i<poses.length;i++){await p.evaluate(a=>pose(...a),poses[i]);let img=await capture(p,mode+'-frame-'+i+'.png');frames.push({i,sha:sha(img),pose:poses[i]});console.log('frame',mode,i);}
 await p.setViewportSize({width:390,height:844});await p.evaluate(()=>{resizeTest();pose(2.2,0,-.105,.20)});let img=await capture(p,mode+'-portrait.png');frames.push({i:'portrait',sha:sha(img)});
 await p.setViewportSize({width:844,height:490});await p.evaluate(()=>resizeTest());let taps=[];
 if(mode==='compact'){
 const names=['Curved staircase: individually worn wood treads, iron balusters and rail','Lower 36-tooth brass flywheel','Moon and storm stained-glass lancet'];
 for(const [k,name] of names.entries()){
 const base=k===2?[2.2,0,-.46,.35]:[2.2,0,-.105,.20];await p.evaluate(a=>pose(...a),base);
 // Raster search uses genuine scene ray tests, then a native touchscreen event.
 const xy=await p.evaluate(name=>{let c=project(name);if(!c)return null;let best=null,bd=Infinity;
 for(let y=16;y<innerHeight-16;y+=14)for(let x=16;x<innerWidth-16;x+=14){if(probe(x,y)===name){let d=Math.hypot(c[0]-x,c[1]-y);if(d<bd){bd=d;best=[x,y]}}}return best},name);
 if(!xy){taps.push({name,found:false});continue}
 console.log('tap',name,xy);const before=await p.evaluate(()=>cameraState());await p.touchscreen.tap(...xy);const selected=await p.evaluate(()=>cameraState());
 if(selected.inspection!==name)throw Error('touch selection mismatch '+name+' '+selected.inspection);
 // Actual isolated object from six sides; user can drag and pinch naturally too.
 // use natural fitted camera determined by inspection, plus front and rear six sides at practical scale.
 const distance=name.startsWith('Curved')?13.4:name.startsWith('Lower')?3.6:9.5;
 let orbit=[];for(let j=0;j<6;j++){await p.evaluate(([j,d])=>inspectPose(j*Math.PI/3,.24,d),[j,distance]);let im=await capture(p,'inspect-'+k+'-'+j+'.png');orbit.push(sha(im));}
 await p.touchscreen.tap(8,8);const after=await p.evaluate(()=>cameraState());const returned=JSON.stringify(before)===JSON.stringify(after);
 taps.push({name,found:true,xy,selected:selected.inspection,returned,orbit});
 }
 }
 proof.runs.push({mode,previewMs,previewFrameMs,previewFrames,readyMs,state,frames,taps,errors:errs,externalHTTP:ext});
 proof.files[mode]={bytes:fs.statSync('Storm-Tower-'+mode+'.html').size,sha256:sha(fs.readFileSync('Storm-Tower-'+mode+'.html'))};
 await p.close();
 }await b.close();fs.writeFileSync('proof.json',JSON.stringify(proof,null,2));console.log(JSON.stringify(proof.runs.map(r=>({mode:r.mode,previewMs:r.previewMs,previewFrameMs:r.previewFrameMs,readyMs:r.readyMs,stats:r.state.stats,route:r.state.route,taps:r.taps.map(t=>({n:t.name,found:t.found,returned:t.returned})),errors:r.errors,ext:r.externalHTTP})),null,2));
})().catch(e=>{console.error(e);process.exit(1)});
