// T11 daily adapter: build a private copy with the original offline exporter.
// Do not publish a candidate without complete gates; this first pass deliberately blocks promotion.
import {mkdir,readFile,writeFile,cp,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {chromium} from 'playwright-core';
import {patchThreeWorldsEntry,patchThreeWorldsUnderwater} from './three-worlds-game.mjs';
const require=createRequire(import.meta.url);
const root=fileURLToPath(new URL('../',import.meta.url));
const pin='648d2cb57361051a4cc9023dbb099340a894d690';
const game='three-worlds-game';
function git(cwd,...args){return execFileSync('git',args,{cwd,stdio:['ignore','pipe','inherit'],encoding:'utf8',timeout:300000}).trim();}
export async function build({adapter,candidate,diagnostics}){
  const tmp=await mkdtemp(join(tmpdir(),'real-ascii-t11-'));
  try{
    git(tmp,'init');git(tmp,'remote','add','origin','https://github.com/mpaykin1/meta6.git');
    git(tmp,'sparse-checkout','init','--no-cone');
    git(tmp,'sparse-checkout','set','/three-worlds-game/','!/three-worlds-game/tools/node_modules/','!/three-worlds-game/evidence/','!/three-worlds-game/models-lab/');
    git(tmp,'fetch','--depth=1','--filter=blob:none','origin',pin);git(tmp,'checkout','--detach','FETCH_HEAD');
    if(git(tmp,'rev-parse','HEAD')!==pin)throw Error('Source revision mismatch');
    const src=join(tmp,game),entry=join(src,'index.source.html');
    const original=await readFile(entry,'utf8');
    const local=join(src,'ra-t11');await mkdir(join(local,'adapters'),{recursive:true});
    for(const f of ['three-ascii.mjs','surface.mjs'])await cp(join(root,f),join(local,f));
    await cp(adapter,join(local,'adapters','three-worlds-game.mjs'));
    const env={...process.env,THREE_WORLDS_ESBUILD:require.resolve('esbuild'),THREE_WORLDS_THREE:dirname(dirname(require.resolve('three')))};
    function bundle(output){execFileSync(process.execPath,[join(src,'tools','build-offline.cjs')],{cwd:src,env:{...env,THREE_WORLDS_OUTPUT:output},stdio:'inherit',timeout:180000});}
    bundle(join(diagnostics,'original.html'));
    await writeFile(entry,patchThreeWorldsEntry(original));
    const water=join(src,'underwater-runtime.js');await writeFile(water,patchThreeWorldsUnderwater(await readFile(water,'utf8')));
    bundle(join(candidate,'index.html'));
    await writeFile(join(diagnostics,'source-revision.txt'),pin+'\n');
  }finally{await rm(tmp,{recursive:true,force:true});}
}
// Same-camera snapshots are made by temporarily holding the original frame
// callback. The game loop is resumed for input/motion tests; no test is a
// replacement for manual inspection or the publication gate.
async function stablePair(page,diagnostics,suffix,location){
  await page.evaluate(({x,z,y,wet})=>{
    const i=__isle,p=i.player;
    i.killFoes();i.clearInput();i.G.fade=1;i.G.bars=0;i.setTod(.12);i.perf.lock=true;i.perf.scale=.8;
    dispatchEvent(new Event('resize'));
    p.pos.set(x,y??i.terrainTop(x,z)+.25,z);p.vis.copy(p.pos);p.vel.set(0,0,0);p.onGround=false;
    i.terrainWindow().update(x,z);i.underwater.update(.016);
    i.rig.pos.set(x+8,p.pos.y+(wet?1.1:6),z+10);i.rig.look.set(x,p.pos.y+.8,z);
    i.camera.position.copy(i.rig.pos);i.camera.lookAt(i.rig.look);i.camera.updateMatrixWorld(true);
  },location);
  await page.waitForTimeout(1800);
  const pair=await page.evaluate(()=>{
    const i=__isle;window.__t11Hold(true);
    // Keep the exact existing scene, geometry, game clock and camera for both modes.
    const before={position:i.player.pos.toArray(),camera:i.camera.position.toArray(),time:i.G.time,world:i.worlds.active,wet:i.underwater.isSubmerged()};
    i.renderer.info.autoReset=false;i.renderer.info.reset();window.__realAscii.setEnabled(true);window.__realAscii.render(0,i.G.time);
    const metrics={calls:i.renderer.info.render.calls,triangles:i.renderer.info.render.triangles,programs:i.renderer.info.programs?.length??0};
    return {before,metrics,unsupported:window.__realAscii.visibleUnsupported()};
  });
  await page.screenshot({path:join(diagnostics,suffix+'-ascii.png')});
  const original=await page.evaluate(()=>{
    const i=__isle;i.renderer.info.reset();window.__realAscii.setEnabled(false);window.__realAscii.render(0,i.G.time);
    return {position:i.player.pos.toArray(),camera:i.camera.position.toArray(),time:i.G.time,calls:i.renderer.info.render.calls,triangles:i.renderer.info.render.triangles};
  });
  await page.screenshot({path:join(diagnostics,suffix+'-original.png')});
  const after=await page.evaluate(()=>{
    const i=__isle;window.__realAscii.setEnabled(true);i.renderer.info.reset();window.__realAscii.render(0,i.G.time);
    const unsupported=window.__realAscii.visibleUnsupported();i.renderer.info.autoReset=true;window.__t11Hold(false);
    return {unsupported,mode:window.__realAscii.mode(),position:i.player.pos.toArray(),camera:i.camera.position.toArray(),time:i.G.time,scroll:[scrollX,scrollY]};
  });
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const matched=same(pair.before.position,original.position)&&same(pair.before.camera,original.camera)&&pair.before.time===original.time&&same(pair.before.position,after.position)&&same(pair.before.camera,after.camera)&&pair.before.time===after.time;
  if(!matched||pair.unsupported.length||after.unsupported.length||after.mode!=='replace'||after.scroll.some(Boolean))throw Error('Matched frame gate failed '+suffix+' '+JSON.stringify({matched,unsupported:pair.unsupported.length,after:after.unsupported.length}));
  return {suffix,...pair,original,after,matched,drawCallsRatio:pair.metrics.calls/Math.max(1,original.calls),trianglesRatio:pair.metrics.triangles/Math.max(1,original.triangles)};
}
async function nativeDrag(page,viewport){
  const session=await page.context().newCDPSession(page);
  const read=()=>page.evaluate(()=>{
    const i=__isle;
    const selectors=['#c','#v7Action','#v7Build','#v7Swap','#minimap','#v5Dock'];
    return {pos:i.player.pos.toArray(),camera:i.camera.position.toArray(),input:i.inputPointers,scroll:[scrollX,scrollY],viewport:[visualViewport?.width,visualViewport?.height,visualViewport?.offsetLeft,visualViewport?.offsetTop,visualViewport?.scale],rects:selectors.map(s=>document.querySelector(s)?.getBoundingClientRect().toJSON()??null)};
  });
  const start=await read(),x=Math.round(viewport.width*.2),y=Math.round(viewport.height*.63),samples=[];
  const startAt=Date.now();
  try{
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
    for(let k=0;Date.now()-startAt<20500;k++){
      const dx=k%4===0?40:k%4===1?0:k%4===2?-40:0;
      const dy=k%4===0?0:k%4===1?-40:k%4===2?0:40;
      await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx,y:y+dy,id:1}]});
      await page.waitForTimeout(800);samples.push(await read());
    }
  }finally{await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();}
  await page.waitForTimeout(200);
  const end=await read(),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const browserLockPass=samples.every(s=>s.scroll.every(x=>x===0)&&same(s.rects,start.rects)&&same(s.viewport,start.viewport))&&same(end.rects,start.rects);
  const maxTravel=Math.max(0,...samples.map(s=>Math.hypot(s.pos[0]-start.pos[0],s.pos[2]-start.pos[2])));
  const cameraTravel=Math.max(0,...samples.map(s=>Math.hypot(...s.camera.map((v,i)=>v-start.camera[i]))));
  const interactivityPass=samples.some(s=>s.input.stickId!==null&&Math.hypot(s.input.vx,s.input.vy)>.1)&&maxTravel>.25&&end.input.stickId===null&&end.input.vx===0&&end.input.vy===0;
  const cameraFollowPass=cameraTravel>.1&&samples.every(s=>s.input.camId===null);
  return {durationMs:Date.now()-startAt,maxTravel,cameraTravel,browserLockPass,cameraFollowPass,interactivityPass,start,end,samples};
}
export async function verify({candidate,diagnostics}){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const results=[],failures=[];
  try{
    for(const viewport of [{width:390,height:844},{width:844,height:390}]){
      const page=await browser.newPage({viewport,deviceScaleFactor:1,hasTouch:true,isMobile:true});
      const errors=[],external=[],suffix=viewport.width+'x'+viewport.height,entry={viewport,errors,external,pairs:[]};results.push(entry);
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
      await page.route(/^https?:/i,r=>{external.push(r.request().url());return r.abort();});
      await page.addInitScript(()=>{
        const raf=window.requestAnimationFrame.bind(window);let held=false;
        window.__t11Hold=v=>{held=!!v};
        window.requestAnimationFrame=cb=>raf(function tick(now){if(held)raf(tick);else cb(now);});
      });
      try{
        await page.goto(pathToFileURL(join(candidate,'index.html')).href);
        await page.waitForFunction(()=>window.__isle?.G?.state==='play'&&window.__realAscii?.mode()==='replace',{},{timeout:60000});
        for(const [label,location] of [['island',{x:44.5,z:49.5}],['underwater',{x:80.5,z:16.5,y:1.45,wet:true}],['ash',{x:-220,z:35}]]){
          try{entry.pairs.push(await stablePair(page,diagnostics,suffix+'-'+label,location));}
          catch(e){failures.push(suffix+' '+label+': '+e.message);await page.evaluate(()=>window.__t11Hold(false)).catch(()=>{});}
        }
        // Move real hero by browser touch input, not directly through sim().
        await page.evaluate(()=>{const i=__isle,x=i.world.spawn.x,z=i.world.spawn.z;i.player.pos.set(x,i.terrainTop(x,z)+.15,z);i.player.vis.copy(i.player.pos);i.player.vel.set(0,0,0);i.killFoes();i.clearInput();});
        await page.waitForTimeout(1200);
        entry.drag=await nativeDrag(page,viewport);
        if(!entry.drag.browserLockPass||!entry.drag.cameraFollowPass||!entry.drag.interactivityPass)failures.push(suffix+' touch gate: '+JSON.stringify({lock:entry.drag.browserLockPass,camera:entry.drag.cameraFollowPass,input:entry.drag.interactivityPass,travel:entry.drag.maxTravel}));
        if(errors.length||external.length)failures.push(suffix+' browser errors or external traffic: '+JSON.stringify({errors,external}));
        console.log('T11 '+suffix+' '+JSON.stringify({pairs:entry.pairs.map(x=>({suffix:x.suffix,matched:x.matched,unsupported:x.unsupported.length,drawCallsRatio:x.drawCallsRatio,trianglesRatio:x.trianglesRatio,world:x.before.world,wet:x.before.wet})),drag:{durationMs:entry.drag.durationMs,browserLockPass:entry.drag.browserLockPass,cameraFollowPass:entry.drag.cameraFollowPass,interactivityPass:entry.drag.interactivityPass}}));
      }catch(e){failures.push(suffix+': '+e.message);}
      finally{await page.close();}
    }
  }finally{await browser.close();await writeFile(join(diagnostics,'initial-gates.json'),JSON.stringify({results,failures},null,2));}
  if(failures.length)throw Error('T11 runtime gates failed: '+JSON.stringify(failures));
  // Full gameplay (including all quest stages), both map icon gates, WebKit
  // gesture tests, per-mode frame-time/program counts and independent visual
  // acceptance remain mandatory. Do not publish on partial success.
  throw Error('T11 candidate: map, full gameplay, WebKit and performance/visual acceptance outstanding; not publishable');
}
