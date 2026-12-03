const assert=require('node:assert/strict');
const {readFileSync,mkdirSync}=require('node:fs');
const {createServer}=require('node:http');
const {chromium}=require('playwright-core');
const input=process.argv[2]||'demo.html',out=process.argv[3]||'map-icons';mkdirSync(out,{recursive:true});
const html=readFileSync(input);
(async()=>{const server=createServer((_,res)=>res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html));await new Promise((r,j)=>server.once('error',j).listen(0,'127.0.0.1',r));let browser;try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 for(const [width,height] of [[844,390],[390,844]]){const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<height});const errors=[];p.on('pageerror',e=>errors.push(e.message));try{
 await p.goto(`http://127.0.0.1:${server.address().port}/`,{timeout:90000});await p.locator('#btnStart').tap({timeout:90000});await p.getByRole('button',{name:'Пропустить заставку'}).tap({timeout:90000});await p.waitForFunction(()=>window.__isle?.G.state==='play'&&window.__raMapIcons?.().marks.length>0,null,{timeout:90000});
 await p.getByRole('button',{name:'Меню',exact:true}).waitFor({timeout:90000});
 // The quest awards map access after the first enemy defeat. Use the game's normal kill path.
 await p.evaluate(()=>{
   const game=window.__isle;
   if(getComputedStyle(document.getElementById('minimap')).visibility==='visible')return;
   const foe=game.foeNear('shade',3,3,true);
   if(!foe)throw Error('Could not spawn the first enemy for map unlock');
   game.hitFoe(foe,1e6);
 });
 await p.getByRole('button',{name:'Карта',exact:true}).tap({timeout:90000});
 for(const ascii of [false,true]){const result=await p.evaluate(async ascii=>{const b=document.querySelector('[aria-label="Графика ASCII"]');if(b&&(b.getAttribute('aria-pressed')==='true')!==ascii)b.click();const f=window.__raMapIcons().frame;await new Promise((resolve,reject)=>{const end=performance.now()+10000;function tick(){if(window.__raMapIcons().frame>f)resolve();else if(performance.now()>end)reject(Error('Map did not redraw'));else requestAnimationFrame(tick);}tick();});return window.__raMapIcons();},ascii);
 assert.ok(result.expanded);assert.ok(result.marks.some(m=>m.type==='hero'));for(const m of result.marks){assert.ok(m.shape?.pixels,`Missing asset icon ${m.type}`);assert.ok(!m.shape.rectangle,`Rectangle placeholder ${m.type}`);}assert.deepEqual(errors,[]);await p.screenshot({path:`${out}/${width}x${height}-${ascii?'ascii':'original'}-map.png`});console.log(JSON.stringify({width,height,ascii,marks:result.marks.length}));}
 }finally{await p.close();}}
 }finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
