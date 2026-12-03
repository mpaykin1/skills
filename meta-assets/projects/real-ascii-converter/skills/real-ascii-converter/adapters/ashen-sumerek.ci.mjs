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
        // Source fade starts at zero and camera blend at zero. Comparing early
        // ASCII vs later original confounds brightness and framing.
        await page.waitForFunction(()=>window.__isle.G.fade>=.999&&window.__isle.rig.blend>=.999,null,{timeout:150000});
        await page.evaluate(()=>{const g=window.__isle;g.perf.lock=true;g.noEvents(true);g.foeNear('shade',-2,2,true);});
        await page.waitForFunction(()=>window.__raMapIcons?.().marks.some(m=>m.type==='hero'),null,{timeout:90000});
        const pair=await page.evaluate(()=>{
          const g=window.__isle,a=window.__realAscii,gl=window.raGateGL;
          const button=document.querySelector('[aria-label="Графика ASCII"]');
          function capture(ascii){
            if((a.mode()==='replace')!==ascii)button.click();
            a.captureView();
            const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,p=new Uint8Array(w*h*4);
            gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p);
            const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
            const ctx=canvas.getContext('2d'),pixels=new Uint8ClampedArray(p.length);
            for(let y=0;y<h;y++)pixels.set(p.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);
            ctx.putImageData(new ImageData(pixels,w,h),0,0);
            const colors=new Set();let luminance=0;
            for(let y=1;y<9;y++)for(let x=1;x<9;x++){const i=(Math.floor(y*h/10)*w+Math.floor(x*w/10))*4;colors.add(pixels.slice(i,i+3).join(','));luminance+=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];}
            const regions=a.regions(w,h),hero=regions.hero;
            const center=hero.length?[hero.reduce((s,p)=>s+p[0],0)/hero.length,hero.reduce((s,p)=>s+p[1],0)/hero.length]:[w/2,h/2];
            const crop=document.createElement('canvas'),size=Math.min(64,w,h);crop.width=crop.height=size*3;
            const c=crop.getContext('2d');c.imageSmoothingEnabled=false;
            c.drawImage(canvas,Math.max(0,Math.min(w-size,Math.round(center[0]-size/2))),Math.max(0,Math.min(h-size,Math.round(center[1]-size/2))),size,size,0,0,size*3,size*3);
            const means={};
            for(const [k,points] of Object.entries(regions)){
              const rgb=[0,0,0];for(const [x,y] of points){const i=(y*w+x)*4;for(let c=0;c<3;c++)rgb[c]+=pixels[i+c];}
              means[k]={samples:points.length,rgb:rgb.map(v=>v/Math.max(1,points.length))};
            }
            return {mode:a.mode(),w,h,colors:colors.size,luminance:luminance/64,png:canvas.toDataURL(),crop:crop.toDataURL(),means,links:[...window.raGateLinks],glError:gl.getError(),unsupported:a.unsupported(),state:{time:g.G.time,fade:g.G.fade,player:g.player.pos.toArray(),camera:g.camera.position.toArray(),quaternion:g.camera.quaternion.toArray(),seed:g.G.seed,biome:g.G.biome}};
          }
          // Same JS task, no requestAnimationFrame between the paired renders.
          const ascii=capture(true),original=capture(false);button.click();return {ascii,original};
        });
        const save=async(name,data)=>writeFile(join(diagnostics,width+'x'+height+'-'+name+'.png'),Buffer.from(data.split(',')[1],'base64'));
        for(const [name,state] of Object.entries(pair)){
          if(state.mode!==(name==='ascii'?'replace':'original')||state.colors<8||state.links.length||state.glError)throw Error('Invalid rendered frame '+JSON.stringify({...state,png:undefined,crop:undefined}));
          await save(name+'-matched',state.png);await save(name+'-hero-3x',state.crop);
        }
        if(JSON.stringify(pair.ascii.state)!==JSON.stringify(pair.original.state))throw Error('Unmatched scene');
        const metrics={width,height,state:pair.ascii.state,luminance:{ascii:pair.ascii.luminance,original:pair.original.luminance},semantic:{},unsupported:pair.ascii.unsupported};
        for(const k of Object.keys(pair.ascii.means)){
          const a=pair.ascii.means[k],b=pair.original.means[k];
          metrics.semantic[k]={samples:a.samples,distance:Math.hypot(...a.rgb.map((v,i)=>v-b.rgb[i]))/(255*Math.sqrt(3))};
        }
        console.log('T5 matched frame '+JSON.stringify(metrics));
        await writeFile(join(diagnostics,width+'x'+height+'-metrics.json'),JSON.stringify(metrics,null,2));
        // Preserve artifacts even if a later visual or performance gate fails.
        const map=await page.evaluate(()=>window.__raMapIcons());
        if(!map.marks.length||!map.marks.some(m=>m.type==='hero')||map.marks.some(m=>!m.shape?.pixels||m.shape.rectangle))throw Error('Invalid minimap icon: '+JSON.stringify(map.marks.filter(m=>!m.shape?.pixels||m.shape.rectangle)));
        if(await toggle.getAttribute('aria-pressed')!=='true')throw Error('ASCII mode not restored');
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
