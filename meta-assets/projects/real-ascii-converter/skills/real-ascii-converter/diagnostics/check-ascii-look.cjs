// Matched-scene visual gate: luminance, glyph contrast and semantic surface colors.
const assert=require('node:assert/strict');
const {readFileSync,writeFileSync,mkdirSync}=require('node:fs');
const {createServer}=require('node:http');
const {join}=require('node:path');
const {build}=require('esbuild');
const {chromium}=require('playwright-core');
const input=process.argv[2]||'demo.html',out=process.argv[3]||'ascii-look';
const expectFail=process.argv.includes('--expect-fail');
const html=readFileSync(input);mkdirSync(out,{recursive:true});
function measure(ascii, original, width, height, regions, kinds=['water','stone','hero']) {
 const colors = {};
 for (const kind of kinds) {
  const points = regions?.[kind] ?? [];
  const offsets = new Set();
  const radius = kind === 'hero' ? 0 : 2;
  for (const [x, y] of points) {
   for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
    const sx = x + dx, sy = y + dy;
    if (sx >= 0 && sy >= 0 && sx < width && sy < height) offsets.add((sy * width + sx) * 4);
   }
  }
  const mean = image => {
   const rgb = [0, 0, 0];
   for (const i of offsets) for (let c = 0; c < 3; c++) rgb[c] += image[i + c];
   return rgb.map(channel => channel / Math.max(1, offsets.size));
  };
  const a = mean(ascii), b = mean(original);
  const distance = Math.hypot(...a.map((value, c) => value - b[c])) / (255 * Math.sqrt(3));
  colors[kind] = { asciiRGB: a, originalRGB: b, samples: offsets.size, distance,
   pass: points.length >= 4 && distance <= .16 };
 }
 return { colors, pass: Object.values(colors).every(region => region.pass) };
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
   window.raLook={freeze(){frozen=true;},ready(){return queue.size>0;},capture(sky=false){
      if(!gl)throw Error('Game WebGL context missing');
      if(window.__realAscii?.captureView)window.__realAscii.captureView(sky);
      else {const q=[...queue.values()];queue.clear();if(!q.length)throw Error('No frozen game frame');q.forEach(cb=>cb(last));}
      const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,p=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p);
      const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),rgba=new Uint8ClampedArray(p.length);for(let y=0;y<h;y++)rgba.set(p.subarray((h-y-1)*w*4,(h-y)*w*4),y*w*4);g.putImageData(new ImageData(rgba,w,h),0,0);
      let raw='';for(let i=0;i<rgba.length;i+=8192)raw+=String.fromCharCode(...rgba.subarray(i,i+8192));
      const game=window.__isle;return {w,h,pixels:btoa(raw),png:c.toDataURL('image/png'),links:[...links],glError:gl.getError(),state:{time:game.G.time,player:game.player.pos.toArray(),camera:game.camera.position.toArray(),quaternion:game.camera.quaternion.toArray()}};
   }};
  });
  await page.goto(url,{timeout:90000});await page.locator('#btnStart').tap({timeout:90000});await page.getByRole('button',{name:'Пропустить заставку'}).tap({timeout:90000});await page.waitForFunction(()=>window.__isle?.G.state==='play'&&window.__isle.G.fade>.99,null,{timeout:90000});
  if(process.argv.includes('--combat')){
   await page.evaluate(()=>{
    window.raTestFoe=window.__isle.foeNear('shade',-2,2,true);
    if(!window.raTestFoe)throw Error('Could not stage a shade for comparison');
   });
  }
  const fps=await page.evaluate(()=>new Promise(resolve=>{const times=[];const tick=t=>{times.push(t);if(times.length>=25||times[times.length-1]-times[0]>=2500){const dif=times.slice(1).map((v,i)=>v-times[i]).sort((a,b)=>a-b);resolve({fps:1000*(times.length-1)/(times.at(-1)-times[0]),p95Ms:dif[Math.floor((dif.length-1)*.95)],frames:times.length});}else requestAnimationFrame(tick);};requestAnimationFrame(tick);}));
  await page.evaluate(()=>window.raLook.freeze());await page.waitForFunction(()=>window.raLook.ready(),null,{polling:100,timeout:90000});
  const take=async (mode,sky=false)=>page.evaluate(([mode,sky])=>{const b=document.querySelector('[aria-label="Графика ASCII"]');if(!b)throw Error('Missing dual-mode toggle');if((b.getAttribute('aria-pressed')==='true')!==mode)b.click();if(mode){const mono=document.querySelector('[aria-label="Чёрно-белая графика"]');if(mono?.getAttribute('aria-pressed')==='true')mono.click();}return window.raLook.capture(sky);},[mode,sky]);
  const a=await take(true),b=await take(false);for(const [name,image] of [['ascii',a],['original',b]])writeFileSync(join(out,`${width}x${height}-${name}.png`),Buffer.from(image.png.split(',')[1],'base64'));console.log(JSON.stringify({width,height,a:{state:a.state,links:a.links,glError:a.glError},b:{state:b.state,links:b.links,glError:b.glError},errors}));assert.equal(a.w,b.w);assert.equal(a.h,b.h);assert.deepEqual(a.state,b.state,'Scene changed between the two captures');assert.deepEqual(a.links,[]);assert.deepEqual(b.links,[]);assert.equal(a.glError,0);assert.equal(b.glError,0);assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  const regions=await page.evaluate(([w,h])=>window.__realAscii?.regions?.(w,h)??null,[a.w,a.h]);
  const metrics=measure(Buffer.from(a.pixels,'base64'),Buffer.from(b.pixels,'base64'),a.w,a.h,regions);
  if(process.argv.includes('--combat')){
    const [cx,cy]=await page.evaluate(([width,height])=>{
      const projected=window.raTestFoe.segs[0].clone().project(window.__isle.camera);
      return [Math.round((projected.x+1)*width/2),Math.round((1-projected.y)*height/2)];
    },[a.w,a.h]);
    const ascii=Buffer.from(a.pixels,'base64'),original=Buffer.from(b.pixels,'base64');
    let violet=0,preserved=0;
    for(let y=Math.max(0,cy-12);y<Math.min(a.h,cy+13);y++)for(let x=Math.max(0,cx-12);x<Math.min(a.w,cx+13);x++){
      const i=(y*a.w+x)*4;
      if(original[i+2]-original[i+1]>28&&original[i]-original[i+1]>10){
        violet++;
        if(ascii[i+2]-ascii[i+1]>14&&ascii[i]-ascii[i+1]>5)preserved++;
      }
    }
    metrics.enemy={position:[cx,cy],violet,preserved,pass:violet>=10&&preserved>=violet*.45};
    metrics.pass&&=metrics.enemy.pass;
  }
  if(!expectFail){
    const asciiSky=await take(true,true),originalSky=await take(false,true);
    const skyPoints=[];
    for(let y=.2;y<.8;y+=.1)for(let x=.2;x<.8;x+=.1)skyPoints.push([Math.round(x*a.w),Math.round(y*a.h)]);
    const sky=measure(Buffer.from(asciiSky.pixels,'base64'),Buffer.from(originalSky.pixels,'base64'),a.w,a.h,{sky:skyPoints},['sky']);
    metrics.colors.sky=sky.colors.sky;metrics.pass&&=sky.pass;
    assert.deepEqual(asciiSky.links,[]);assert.deepEqual(originalSky.links,[]);
    assert.equal(asciiSky.glError,0);assert.equal(originalSky.glError,0);
    for(const [name,image] of [['ascii',asciiSky],['original',originalSky]])writeFileSync(join(out,`${width}x${height}-${name}-sky.png`),Buffer.from(image.png.split(',')[1],'base64'));
  }
  const unsupported=await page.evaluate(()=>window.__realAscii?.unsupported?.()??null);
  // Nearest-neighbour zoom preserves the exact captured pixels for contour review.
  const zoom=await page.evaluate(async ({png,points,width,height})=>{
    const image=new Image();image.src=png;await image.decode();
    const cx=points.length?points.reduce((sum,p)=>sum+p[0],0)/points.length:width/2;
    const cy=points.length?points.reduce((sum,p)=>sum+p[1],0)/points.length:height/2;
    const size=Math.min(120,width,height),canvas=document.createElement('canvas');
    canvas.width=canvas.height=size*3;
    const context=canvas.getContext('2d');context.imageSmoothingEnabled=false;
    context.drawImage(image,Math.max(0,Math.min(width-size,Math.floor(cx-size/2))),Math.max(0,Math.min(height-size,Math.floor(cy-size/2))),size,size,0,0,size*3,size*3);
    return canvas.toDataURL('image/png');
  },{png:a.png,points:regions?.hero??[],width:a.w,height:a.h});
  writeFileSync(join(out,`${width}x${height}-ascii-3x.png`),Buffer.from(zoom.split(',')[1],'base64'));
  const result={width,height,canvas:[a.w,a.h],fps,metrics,unsupported,state:a.state};
  console.log(JSON.stringify({width,height,metrics,unsupported:unsupported?.length}));
  return result;
 }finally{await page.close();}
}
async function measureCells(browser) {
 const {outputFiles}=await build({
  entryPoints:[join(__dirname,'check-ascii-cells.mjs')],bundle:true,write:false,
 });
 const page=await browser.newPage();
 const errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
 try {
  await page.addScriptTag({content:outputFiles[0].text});
  const {png,...test}=await page.evaluate(()=>window.checkAsciiCells());
  writeFileSync(join(out,'cells-3x.png'),Buffer.from(png.split(',')[1],'base64'));
  console.log(JSON.stringify({cellProbe:test,errors}));
  assert.deepEqual(errors,[]);
  assert.ok(test.original.flatFields<test.cells,'Control texture did not challenge cell averaging');
  assert.equal(test.ascii.flatFields,test.cells,'A cell background retained texture detail');
  assert.equal(test.ascii.outlinedGlyphs,test.cells,'A magnified cell lacked a detectable glyph contour');
 }finally{await page.close();}
}
(async()=>{
 const server=createServer((_,res)=>res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html));
 await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
  if(process.argv.includes('--cells-only')){await measureCells(browser);return;}
  const url=`http://127.0.0.1:${server.address().port}/`,results=[];
  for(const [width,height] of [[844,390],[390,844]]) results.push(await viewport(browser,url,width,height));
  writeFileSync(join(out,'metrics.json'),JSON.stringify(results,null,2));
  console.log(JSON.stringify(results));
  if(expectFail)assert.ok(results.every(x=>!x.metrics.pass),'Old version unexpectedly passes the visual gate');
  else {
   await measureCells(browser);
   assert.ok(results.every(x=>x.metrics.pass&&x.unsupported?.length===0),'Regional color or shader coverage gate failed');
  }
 }finally{await browser?.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
