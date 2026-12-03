// Matched-scene visual gate: luminance, glyph contrast and semantic surface colors.
const assert=require('node:assert/strict');
const {readFileSync,writeFileSync,mkdirSync}=require('node:fs');
const {createServer}=require('node:http');
const {join}=require('node:path');
const {chromium}=require('playwright-core');
const input=process.argv[2]||'demo.html',out=process.argv[3]||'ascii-look';
const expectFail=process.argv.includes('--expect-fail');
const html=readFileSync(input);mkdirSync(out,{recursive:true});
function measure(a,b,w,h,regions){
 let dark=0,lit=0,delta=0,edgeA=0,edgeO=0,n=0;
 const lum=(p,i)=>(.2126*p[i]+.7152*p[i+1]+.0722*p[i+2])/255;
 for(let y=Math.floor(h*.12);y<Math.floor(h*.88);y++)for(let x=Math.floor(w*.08);x<Math.floor(w*.92);x++){
   const i=(y*w+x)*4,j=i+4,v=lum(a,i),u=lum(b,i);n++;
   if(v<=.12)dark++;if(v>=.26)lit++;delta+=Math.abs(v-u);
   edgeA+=Math.abs(v-lum(a,j));edgeO+=Math.abs(u-lum(b,j));
 }
 const surfaceColors={};
 const mean=(p,indices)=>indices.reduce((s,i)=>[s[0]+p[i],s[1]+p[i+1],s[2]+p[i+2]],[0,0,0]).map(v=>v/Math.max(1,indices.length));
 const normalize=c=>c.map(v=>v/Math.max(1,...c));
 const chroma=c=>Math.max(...c)-Math.min(...c);
 for(const kind of ['water','stone']){
   const ai=[],bi=[],points=regions?.[kind]??[];let covered=0;
   for(const [x,y] of points){
     let glyphs=0;
     // Local area, not the same individual pixel: glyph placement intentionally changes coverage.
     for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
       if(x+dx<0||x+dx>=w||y+dy<0||y+dy>=h)continue;
       const i=((y+dy)*w+x+dx)*4;
       if(lum(b,i)>.06)bi.push(i);
       if(lum(a,i)>.18){ai.push(i);glyphs++;}
     }
     if(glyphs>=3)covered++;
   }
   const ac=mean(a,ai),bc=mean(b,bi),an=normalize(ac),bn=normalize(bc);
   const distance=Math.hypot(...an.map((v,i)=>v-bn[i]));
   const pass=points.length>=4&&covered>=Math.max(3,points.length*.35)&&bi.length>=100&&distance<=.32&&chroma(ac)>=Math.max(4,chroma(bc)*.45);
   surfaceColors[kind]={originalRGB:bc,asciiGlyphRGB:ac,samplePoints:points.length,covered,distance,pass};
 }
 const m={darkFraction:dark/n,litFraction:lit/n,lumaMAE:delta/n,asciiEdge:edgeA/n,originalEdge:edgeO/n,surfaceColors};
 return {...m,pass:m.darkFraction>=.35&&m.litFraction>=.025&&m.lumaMAE>=.065&&m.asciiEdge>=.012&&Object.values(surfaceColors).every(v=>v.pass)};
}
async function viewport(browser,url,width,height){
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:width<height,hasTouch:true});const errors=[],external=[];
 try{
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.route(/^https?:/,r=>{if(r.request().url().startsWith(url))return r.continue();external.push(r.request().url());return r.abort();});
  await page.addInitScript(()=>{
   const raf=window.requestAnimationFrame.bind(window),cancel=window.cancelAnimationFrame.bind(window);let frozen=false,last=0,id=-1,queue=new Map(),gl,links=[];
   window.requestAnimationFrame=cb=>{if(frozen){const n=id--;queue.set(n,cb);return n;}return raf(t=>{last=t;if(frozen){queue.set(id--,cb);return;}cb(t);});};
   window.cancelAnimationFrame=n=>n<0?queue.delete(n):cancel(n);
   const ctx=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){const c=ctx.call(this,type,...args);if(/^webgl/.test(type)&&c&&this.id==='c'&&c!==gl){gl=c;const link=c.linkProgram.bind(c);c.linkProgram=p=>{link(p);if(!c.getProgramParameter(p,c.LINK_STATUS))links.push(c.getProgramInfoLog(p));};}return c;};
   window.raLook={freeze(){frozen=true;},ready(){return queue.size>0;},capture(){
      if(!gl)throw Error('Game WebGL context missing');
      const q=[...queue.values()];queue.clear();if(!q.length)throw Error('No frozen game frame');q.forEach(cb=>cb(last));
      const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,p=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p);
      const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),rgba=new Uint8ClampedArray(p.length);for(let y=0;y<h;y++)rgba.set(p.subarray((h-y-1)*w*4,(h-y)*w*4),y*w*4);g.putImageData(new ImageData(rgba,w,h),0,0);
      let raw='';for(let i=0;i<rgba.length;i+=8192)raw+=String.fromCharCode(...rgba.subarray(i,i+8192));
      const game=window.__isle;return {w,h,pixels:btoa(raw),png:c.toDataURL('image/png'),links:[...links],glError:gl.getError(),state:{time:game.G.time,player:game.player.pos.toArray(),camera:game.camera.position.toArray(),quaternion:game.camera.quaternion.toArray()}};
   }};
  });
  await page.goto(url,{timeout:90000});await page.locator('#btnStart').tap({timeout:90000});await page.getByRole('button',{name:'Пропустить заставку'}).tap({timeout:90000});await page.waitForFunction(()=>window.__isle?.G.state==='play'&&window.__isle.G.fade>.99,null,{timeout:90000});
  const fps=await page.evaluate(()=>new Promise(resolve=>{const times=[];const tick=t=>{times.push(t);if(times.length>=25||times[times.length-1]-times[0]>=2500){const dif=times.slice(1).map((v,i)=>v-times[i]).sort((a,b)=>a-b);resolve({fps:1000*(times.length-1)/(times.at(-1)-times[0]),p95Ms:dif[Math.floor((dif.length-1)*.95)],frames:times.length});}else requestAnimationFrame(tick);};requestAnimationFrame(tick);}));
  await page.evaluate(()=>window.raLook.freeze());await page.waitForFunction(()=>window.raLook.ready(),null,{polling:100,timeout:90000});
  const take=async mode=>page.evaluate(mode=>{const b=document.querySelector('[aria-label="Графика ASCII"]');if(!b)throw Error('Missing dual-mode toggle');if((b.getAttribute('aria-pressed')==='true')!==mode)b.click();if(mode){const mono=document.querySelector('[aria-label="Чёрно-белая графика"]');if(mono?.getAttribute('aria-pressed')==='true')mono.click();}return window.raLook.capture();},mode);
  const a=await take(true),b=await take(false);for(const [name,image] of [['ascii',a],['original',b]])writeFileSync(join(out,`${width}x${height}-${name}.png`),Buffer.from(image.png.split(',')[1],'base64'));console.log(JSON.stringify({width,height,a:{state:a.state,links:a.links,glError:a.glError},b:{state:b.state,links:b.links,glError:b.glError},errors}));assert.equal(a.w,b.w);assert.equal(a.h,b.h);assert.deepEqual(a.state,b.state,'Scene changed between the two captures');assert.deepEqual(a.links,[]);assert.deepEqual(b.links,[]);assert.equal(a.glError,0);assert.equal(b.glError,0);assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  const regions=await page.evaluate(([w,h])=>window.__realAscii?.regions?.(w,h)??null,[a.w,a.h]);
  const metrics=measure(Buffer.from(a.pixels,'base64'),Buffer.from(b.pixels,'base64'),a.w,a.h,regions);
  const unsupported=await page.evaluate(()=>window.__realAscii?.unsupported?.()??null);
  return {width,height,canvas:[a.w,a.h],fps,metrics,unsupported,state:a.state};
 }finally{await page.close();}
}
(async()=>{const server=createServer((_,res)=>res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html));await new Promise((r,j)=>server.once('error',j).listen(0,'127.0.0.1',r));let browser;try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});const url=`http://127.0.0.1:${server.address().port}/`;const results=[];for(const [w,h] of [[844,390],[390,844]])results.push(await viewport(browser,url,w,h));writeFileSync(join(out,'metrics.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results));if(expectFail)assert.ok(results.every(x=>!x.metrics.pass),'Old version unexpectedly passes the visual gate');else assert.ok(results.every(x=>x.metrics.pass),'ASCII visual/color gate failed');}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
