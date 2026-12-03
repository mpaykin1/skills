// T5: daily bot contract. Candidate stays outside green until all gates pass.
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {join} from 'node:path';
import {chromium} from 'playwright-core';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url));
const sourceURL='https://raw.githubusercontent.com/mpaykin1/meta6/main/ashen-sumerek/index.html';
const pinnedBlob='00e6876e77167e06ed383b052e6a74331fba918f';
function run(args){return new Promise((resolve,reject)=>{const p=spawn(process.execPath,args,{cwd:root,stdio:'inherit'});p.once('error',reject);p.once('exit',(code,signal)=>code===0?resolve():reject(Error('Gate failed: '+args.join(' ')+' ('+(signal||code)+')')));});}
export async function build({adapter,candidate,diagnostics}){
  await mkdir(candidate,{recursive:true});await mkdir(diagnostics,{recursive:true});
  const res=await fetch(sourceURL,{signal:AbortSignal.timeout(60000)});
  if(!res.ok)throw Error('Original source HTTP '+res.status);
  const source=Buffer.from(await res.arrayBuffer());
  const actual=createHash('sha1').update('blob '+source.length+'\0').update(source).digest('hex');
  if(actual!==pinnedBlob)throw Error('Source drift: '+actual+' expected '+pinnedBlob);
  const file=join(diagnostics,'source-original.html');await writeFile(file,source);
  await run([adapter,file,join(diagnostics,'original.html'),'baseline']);
  await run([adapter,file,join(candidate,'index.html'),'ascii']);
}
export async function verify({candidate,diagnostics}){
  const html=await readFile(join(candidate,'index.html'));
  const server=createServer((req,res)=>{
    if(req.url==='/index.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);}
    else{res.writeHead(404);res.end();}
  });
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/index.html';
  let browser;
  try {
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
    for(const [width,height] of [[390,844],[844,390]]){
      const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,deviceScaleFactor:1});
      const errors=[],external=[];
      try {
        page.on('pageerror',e=>errors.push(e.message));
        page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
        await page.route(/^https?:/,r=>{if(r.request().url()===url)return r.continue();external.push(r.request().url());return r.abort();});
        await page.addInitScript(()=>{
          const get=HTMLCanvasElement.prototype.getContext;
          window.raGateLinks=[];
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            const gl=get.call(this,type,...args);
            if(/^webgl/.test(type)&&gl&&this.id==='c'&&!window.raGateGL){
              window.raGateGL=gl;
              const link=gl.linkProgram.bind(gl);
              gl.linkProgram=p=>{link(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))window.raGateLinks.push(gl.getProgramInfoLog(p));};
            }
            return gl;
          };
        });
        await page.goto(url,{timeout:90000});
        await page.locator('#btnStart').tap({timeout:90000});
        await page.waitForFunction(()=>window.__isle?.G.state==='play'&&window.__realAscii?.mode()==='replace',null,{timeout:90000});
        const toggle=page.getByRole('button',{name:'Графика ASCII'});
        await page.evaluate(()=>window.__isle.foeNear('shade',-2,2,true));
        for(const ascii of [true,false]){
          if((await toggle.getAttribute('aria-pressed')==='true')!==ascii)await toggle.click();
          await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
          const state=await page.evaluate(()=>{
            const gl=window.raGateGL;
            window.__realAscii.captureView();
            const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,p=new Uint8Array(4);
            const samples=new Set();
            for(let y=1;y<9;y++)for(let x=1;x<9;x++){gl.readPixels(Math.floor(x*w/10),Math.floor(y*h/10),1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);samples.add([...p].join(','));}
            return {mode:window.__realAscii.mode(),colors:samples.size,links:window.raGateLinks,glError:gl.getError(),unsupported:window.__realAscii.unsupported()};
          });
          if(state.mode!==(ascii?'replace':'original')||state.colors<8||state.links.length||state.glError)throw Error('Invalid rendered frame '+JSON.stringify(state));
          await page.screenshot({path:join(diagnostics,width+'x'+height+'-'+(ascii?'ascii':'original')+'.png')});
        }
        await toggle.click();
        await page.waitForFunction(()=>window.__realAscii.mode()==='replace');
        const cdp=await page.context().newCDPSession(page);
        const x=Math.round(width*.23),y=Math.round(height*.58);
        const rect=()=>page.evaluate(()=>({scroll:[scrollX,scrollY],canvas:document.querySelector('#c').getBoundingClientRect().toJSON(),hud:document.querySelector('#hud').getBoundingClientRect().toJSON()}));
        const before=await rect(),pos=await page.evaluate(()=>window.__isle.player.pos.toArray());
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
        try {
          await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-65}]});
          await page.waitForFunction(p=>Math.hypot(window.__isle.player.pos.x-p[0],window.__isle.player.pos.z-p[2])>.2,pos,{timeout:30000});
          for(let i=0;i<21;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+(i%2?30:-30),y:y-60}]});await page.waitForTimeout(1000);if(JSON.stringify(await rect())!==JSON.stringify(before))throw Error('Screen moved during joystick');}
        } finally {await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
        if(errors.length||external.length)throw Error(JSON.stringify({errors,external}));
      } finally {await page.close();}
    }
  } finally {await browser?.close();await new Promise(resolve=>server.close(resolve));}
  // A partial browser smoke gate is not visual/gameplay acceptance. Ashen has
  // no Island intro or tree quest; its own save, combat, map, semantic color,
  // native WebKit, performance and accepted-Island parity gates must be added.
  throw Error('T5 blocked: complete Ashen-specific semantic, gameplay/map, native WebKit, performance and independent visual gates before publication');
}
