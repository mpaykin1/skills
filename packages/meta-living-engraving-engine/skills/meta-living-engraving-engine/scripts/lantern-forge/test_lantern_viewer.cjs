const fs=require('fs'),path=require('path'),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),B=require(process.env.CHROMIUM_MODULE||'@sparticuz/chromium');
(async()=>{let b=await chromium.launch({executablePath:await B.executablePath(),headless:true,args:B.args.filter(x=>x!=='--single-process')});fs.mkdirSync('viewer-proof',{recursive:true});let out=[];
for(let [label,w,h] of [['portrait',390,844],['landscape',844,390]]){
 for(let type of ['Exact','Mobile']){
  const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:true,isMobile:true});let errs=[],net=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',e=>{if(e.type()==='error')errs.push(e.text())});p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())});
  await p.goto('file://'+path.resolve('Lantern-Forge-'+type+'.html'));try{await p.waitForFunction(()=>window.LANTERN?.ready&&LANTERN.frames>0,undefined,{timeout:90000})}catch(e){console.log('INIT_FAIL',type,await p.evaluate(()=>window.LANTERN),errs);throw e}
  let start=await p.evaluate(()=>({models:LANTERN.models,tri:LANTERN.triangles,draws:LANTERN.draws,gl:LANTERN.gl}));const scene={yaw:.18,pitch:.12,dist:label==='portrait'?18.0:8.8,focus:[-.1,1.6,-.2],phase:.73,freeze:true};let shots=[],tests=[];
  async function set(a){await p.evaluate(o=>LANTERN.set(o),a);await p.waitForFunction(o=>Math.abs(LANTERN.yaw-o.yaw)<1e-8&&Math.abs(LANTERN.pitch-o.pitch)<1e-8&&Math.abs(LANTERN.dist-o.dist)<1e-8&&LANTERN.focus.every((x,i)=>Math.abs(x-o.focus[i])<1e-8)&&Math.abs(LANTERN.phase-o.phase)<1e-8,a,{timeout:30000})}
  await set(scene);await p.screenshot({path:'viewer-proof/'+type+'-'+label+'-world.png'});shots.push('world');
  for(let i=0;i<start.models.length;i++){
   const m=start.models[i],center=[m.position[0]+m.socket[0]*Math.cos([-.12,0,.19,.28,-.2,.22][i]),m.socket[1],m.position[2]];let a={yaw:i<3?.22:Math.PI+.22,pitch:.09,dist:2.22,focus:center,phase:.73,freeze:true};await set(a);await p.screenshot({path:'viewer-proof/'+type+'-'+label+'-'+m.name+'-macro.png'});shots.push(m.name+'-macro')
   if(type==='Mobile'){
    // Actual projected glass/frame point. Try a direct center touch, require genuine triangle hit.
    let xy=await p.evaluate(i=>LANTERN.project(i),i);if(xy[0]<0||xy[0]>w||xy[1]<0||xy[1]>h)throw Error('unproject '+m.name+' '+xy);
    await p.touchscreen.tap(Math.round(xy[0]),Math.round(xy[1]));try{await p.waitForFunction(n=>LANTERN.picked?.name===n,m.name,{timeout:10000})}catch(e){let v=await p.evaluate(()=>LANTERN.picked);throw Error('tap failed '+m.name+' '+JSON.stringify(v))}
    let hit=await p.evaluate(()=>LANTERN.picked);await p.touchscreen.tap(Math.floor(w/2),Math.floor(h/2));await p.waitForFunction(o=>LANTERN.picked===null&&Math.abs(LANTERN.dist-o.dist)<1e-8&&LANTERN.focus.every((x,i)=>Math.abs(x-o.focus[i])<1e-8)&&LANTERN.phase===o.phase,a,{timeout:15000});tests.push({name:m.name,hit,restore:true})
   }
  }
  let pinch=null;if(type==='Mobile'){
   const cd=await p.context().newCDPSession(p),cx=w/2,cy=h/2,b0=await p.evaluate(()=>LANTERN.dist);
   await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:cx-20,y:cy,id:1},{x:cx+20,y:cy,id:2}]});await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:cx-60,y:cy,id:1},{x:cx+60,y:cy,id:2}]});await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForFunction(v=>LANTERN.dist<v*.72,b0,{timeout:15000});pinch={before:b0,after:await p.evaluate(()=>LANTERN.dist)};
   await set(scene);await p.evaluate(o=>LANTERN.set({...o,freeze:false}),scene);let phase0=await p.evaluate(()=>LANTERN.phase);await p.waitForFunction(q=>LANTERN.phase>q+.08,phase0,{timeout:20000});let phase1=await p.evaluate(()=>LANTERN.phase);tests.push({actual_light_phase:[phase0,phase1]})
  }
  let gl=await p.evaluate(()=>LANTERN.gl);out.push({label,type,start,shots,tests,pinch,errs,net,gl});if(errs.length||net.length||gl)throw Error('runtime errors '+JSON.stringify({errs,net,gl}));await p.close()
 }
}
await b.close();fs.writeFileSync('viewer-proof/test.json',JSON.stringify(out,null,2));console.log(JSON.stringify(out,null,2))
})().catch(e=>{console.error(e);process.exit(1)})
