const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
async function cap(p,f){let u=await p.evaluate(()=>document.querySelector('canvas').toDataURL('image/png')),b=Buffer.from(u.split(',')[1],'base64');fs.writeFileSync(f,b);return sha(b)}
(async()=>{let b=await chromium.launch({executablePath:'/tmp/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});let p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,hasTouch:true});p.setDefaultTimeout(120000);let errs=[],ext=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',e=>{if(e.type()==='error')errs.push(e.text())});p.on('request',r=>{if(/^https?:/.test(r.url()))ext.push(r.url())});await p.context().setOffline(true);await p.goto('file://'+path.resolve('Storm-Tower-compact.html'));await p.waitForFunction(()=>testState?.ready||testState?.error,{timeout:120000});await p.evaluate(()=>pose(2.2,0,-.105,.20));const start=await p.evaluate(()=>cameraState());const target='Curved staircase: individually worn wood treads, iron balusters and rail';
 const xy=await p.evaluate(name=>{let c=project(name),best=null,bd=Infinity;for(let y=18;y<innerHeight-18;y+=12)for(let x=18;x<innerWidth-18;x+=12){if(probe(x,y)===name){let d=Math.hypot(c[0]-x,c[1]-y);if(d<bd){bd=d;best=[x,y]}}}return best},target);
 if(!xy)throw Error('No actual portrait stair pick');
 await p.touchscreen.tap(...xy);const picked=await p.evaluate(()=>cameraState());if(picked.inspection!==target)throw Error('Wrong picked object');
 const a=await cap(p,'portrait-inspect-before.png');
 const c=await p.context().newCDPSession(p);
 const dispatch=(type,touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints});
 // Native touch drag, with movement greater than tap threshold: rotate.
 await dispatch('touchStart',[{x:122,y:436,id:1}]);await dispatch('touchMove',[{x:214,y:416,id:1}]);await dispatch('touchMove',[{x:272,y:397,id:1}]);await dispatch('touchEnd',[]);
 // Draw via actual renderer at current inspection pose (RAF paused by deterministic pose helper).
 await p.evaluate(()=>{resume()});await p.waitForTimeout(120);await p.evaluate(()=>{});
 const d=await cap(p,'portrait-inspect-drag.png');
 // Native two-touch pinch, outward.
 await dispatch('touchStart',[{x:153,y:402,id:1},{x:236,y:402,id:2}]);await dispatch('touchMove',[{x:132,y:402,id:1},{x:257,y:402,id:2}]);await dispatch('touchMove',[{x:105,y:402,id:1},{x:284,y:402,id:2}]);await dispatch('touchEnd',[]);
 await p.waitForTimeout(120);const z=await cap(p,'portrait-inspect-pinch.png');
 await p.touchscreen.tap(8,8);const end=await p.evaluate(()=>cameraState());const out={viewport:[390,844],touch:xy,selection:picked.inspection,start,end,returnedCameraRouteAndVisualTime:JSON.stringify(start)===JSON.stringify(end),before:a,drag:d,pinch:z,actualDifferentDrag:a!==d,actualDifferentPinch:d!==z,errors:errs,externalHTTP:ext};
 fs.writeFileSync('portrait-touch-proof.json',JSON.stringify(out,null,2));console.log(JSON.stringify(out));await b.close()})().catch(e=>{console.error(e);process.exit(1)})
