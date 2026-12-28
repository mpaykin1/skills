#!/usr/bin/env node
// Actual standalone HTML + Chromium WebGL2. Opens no external URLs. No H.p writes.
// Usage: node verify_native.cjs BASE_V17.html CANDIDATE_V18.html OUT_DIR [chromium]
const {chromium}=require('playwright'),fs=require('fs'),{pathToFileURL}=require('url'),path=require('path'),A=require('assert/strict');
const [base,candidate,out,exe='/usr/bin/chromium']=process.argv.slice(2);
if(!out)throw Error('supply baseline, candidate, output directory');fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({executablePath:exe,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disk-cache-size=1048576']});
 const receipt={renderer:'Chromium desktop/SwiftShader; no physical iOS or hardware FPS',runs:[]};
 try{
 for(const [w,h,src,label] of [[390,844,base,'v17-portrait'],[390,844,candidate,'v18-portrait'],[844,390,candidate,'v18-landscape']]){
 const cx=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:true,offline:true}),p=await cx.newPage(),errs=[],warn=[],net=[];
 p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text());if(m.type()==='warning')warn.push(m.text())});p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
 await p.addInitScript(()=>{let seed=24811;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 let id=0,q=new Map(),t=50000;window.requestAnimationFrame=f=>{q.set(++id,f);return id};window.cancelAnimationFrame=i=>q.delete(i);
 window._advanceDisplay=()=>{let snap=[...q.values()];q.clear();t+=1000/60;snap.forEach(f=>f(t));return snap.length};window._pending=()=>q.size;
 window._trusted={count:0,kinds:[]};for(const k of ['pointerdown','keydown'])addEventListener(k,e=>{if(e.isTrusted){_trusted.count++;_trusted.kinds.push([e.type,e.pointerType||e.code])}},true);
 });
 const u=pathToFileURL(path.resolve(src)).href+'?qa=1';await p.goto(u,{waitUntil:'domcontentloaded',timeout:90000});
 try{await p.waitForFunction(()=>window.StreamCityRuntime&&window._pending()>0,null,{polling:80,timeout:120000})}catch(e){throw Error(label+' bootstrap: '+JSON.stringify({errs,body:(await p.locator('body').innerText()).slice(-800)}))}
 const render=async()=>p.evaluate(()=>window._advanceDisplay());await render();await render();await render();
 const f=await p.evaluate(()=>({p:NC.H.p.slice(),frame:NC.frames,draw:[NC.GW,NC.GH],assets:[...document.querySelectorAll('script[id^="d-"]')].map(q=>[q.id,q.textContent.length])}));
 await p.screenshot({path:path.join(out,label+'-initial.png'),animations:'allow',timeout:30000});
 const row={label,viewport:[w,h],frame:f.frame,draw:f.draw,embeddedBlocks:f.assets,initial:f.p,errs,net,warn:warn.slice(0,4)};receipt.runs.push(row);
 if(src===candidate){
 // Original keyboard input enters the streamed district naturally from the unmodified game spawn.
 await p.keyboard.down('s');const entry=await p.evaluate(()=>{let n=0;while(!StreamCityRuntime.state.active&&n++<240)DistrictRouteQA.advance(1);return {active:StreamCityRuntime.state.active,ticks:n,p:NC.H.p.slice(),cell:StreamCityRuntime.cell(...[NC.H.p[0],NC.H.p[2]])}});await p.keyboard.up('s');A(entry.active,'entrance '+JSON.stringify(entry));row.entry=entry;
 await render();
 // Browser-injected trusted multitouch: joystick + actual gameplay button, not DOM click.
 const cdp=await cx.newCDPSession(p),btn=await p.locator('#bJump').boundingBox(),sx=Math.round(w*.20),sy=Math.round(h*.63),one={x:sx,y:sy,id:1};
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[one]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...one,x:sx+21}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...one,x:sx+21},{x:Math.round(btn.x+btn.width/2),y:Math.round(btn.y+btn.height/2),id:2}]});
 row.touch=await p.evaluate(()=>{const before=NC.H.p.slice(),j=PK6.jumps;DistrictRouteQA.advance(10);return {dx:NC.H.p[0]-before[0],dy:NC.H.p[1]-before[1],jumps:PK6.jumps-j,trusted:_trusted}});A(row.touch.jumps===1&&row.touch.dy>.2);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 // Fixed-step native browser replay feeds the SAME pointer handlers and world-step as presentation.
 // Intermittent real WebGL frames expose rendering state at the dock, aboard, and after the transfer.
 await p.evaluate(()=>{const Q=DistrictRouteQA,ox=Math.floor(innerWidth*.2),oy=Math.floor(innerHeight*.64),E=(k,x,y)=>window.dispatchEvent(new PointerEvent(k,{pointerType:'touch',pointerId:451,clientX:x,clientY:y,bubbles:true}));E('pointerdown',ox,oy);
 const P=()=>NC.H.p,S=()=>Q.getState();let max=0;
 window.joyStep=(target=null,jump=false)=>{const from=P().slice();let vx=0,vz=0;if(target){const x=target[0]-from[0],z=target[2]-from[2],d=Math.hypot(x,z),q=Math.min(1,Math.sqrt(d/.98));if(d>.025){vx=x/d*q;vz=z/d*q}}
 const y=NC.CAM.yaw,ix=vx*Math.cos(y)-vz*Math.sin(y),iy=vx*Math.sin(y)+vz*Math.cos(y);E('pointermove',ox+46*ix,oy+46*iy);
 if(jump){const el=document.getElementById('bJump');el.dispatchEvent(new PointerEvent('pointerdown',{pointerId:452,pointerType:'touch',bubbles:true}));el.dispatchEvent(new PointerEvent('pointerup',{pointerId:452,pointerType:'touch',bubbles:true}))}
 Q.advance(1);max=Math.max(max,Math.hypot(...P().map((v,k)=>v-from[k])))};
 window.walk=(to,limit)=>{for(let k=0;k<limit;k++){if(Math.hypot(P()[0]-to[0],P()[2]-to[2])<.18&&PK6.mode==='run')break;joyStep(to)}return S()};
 window.ferryTest=Q.DP.lines.get('0:0:E').l;const l=ferryTest;window.pierA=[l.a[0],l.h,l.a[2]+2.2];window.pierB=[l.b[0],l.h,l.b[2]+2.2];window.peakStep=()=>max;
 });
 row.dock=await p.evaluate(()=>{const r=walk(pierA,300);return {p:r.p,s:r.support,dock:r.dock}});A(row.dock.dock?.id==='0:0:E','dock '+JSON.stringify(row.dock));
 await render();await p.screenshot({path:path.join(out,label+'-dock.png'),timeout:30000});
 row.board=await p.evaluate(()=>{const Q=DistrictRouteQA,l=ferryTest;let n=0;while(Q.DRT.wait(l,0,Q.DP.clock,2.2)>0&&n++<6500)joyStep(pierA);
 for(let k=0;k<85;k++)joyStep(l.a,k===0);const r=Q.getState();return {waitTicks:n,p:r.p,s:r.support,ferry:r.ferry,events:r.events.slice(-3)}});
 A(row.board.ferry==='0:0:E','boarding '+JSON.stringify(row.board));
 await render();
 row.ride=await p.evaluate(()=>{const l=ferryTest,Q=DistrictRouteQA;let n=0,c=0;while(n++<8000){let p=Q.DRT.phase(l,Q.DP.clock);if(p.rest&&p.side===1)break;joyStep();if(PK6.sup?.ferry?.id===l.id)c++}
 return {ticks:n,contacts:c,p:NC.H.p.slice(),s:PK6.sup?.tag}});A(row.ride.contacts>400);
 await render();await p.screenshot({path:path.join(out,label+'-aboard.png'),timeout:30000});
 row.landing=await p.evaluate(()=>{const q=DistrictRouteQA;for(let n=0;n<85;n++)joyStep(pierB,n===0);const s=q.getState();return {p:s.p,sup:s.support,dock:s.dock,events:s.events,peakMaxStep:peakStep(),memory:s.memory.success}});
 A(row.landing.dock?.side===1&&row.landing.events.some(e=>e.kind==='completed')&&row.landing.peakMaxStep<.32,'arrival '+JSON.stringify(row.landing));
 await render();await p.screenshot({path:path.join(out,label+'-arrival.png'),timeout:30000});
 row.serialRenderMs=await p.evaluate(()=>{const gl=document.getElementById('c').getContext('webgl2');const m=[];for(let n=0;n<12;n++){const t=performance.now();_advanceDisplay();gl.finish();m.push(+(performance.now()-t).toFixed(2))}return m});
 row.packed=await p.evaluate(()=>[...StreamCityRuntime.state.tiles.values()].map(C=>[C.id,C.mesh.prior,C.mesh.after]));
 }
 A(errs.length===0,'errors '+JSON.stringify(errs));A(net.length===0,'external network '+JSON.stringify(net));await cx.close();console.log(label,'ok');
 }
 }finally{fs.writeFileSync(path.join(out,'native-evidence.json'),JSON.stringify(receipt,null,2)+'\n');await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
