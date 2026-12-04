import {writeFile,readFile,mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium,webkit} from 'playwright-core';

export async function build({adapter,candidate,diagnostics}){
  const {sourceURL,assertSource,convert}=await import(pathToFileURL(adapter).href);
  const response=await fetch(sourceURL,{signal:AbortSignal.timeout(30000)});
  if(!response.ok)throw Error('Pinned source HTTP '+response.status);
  const original=assertSource(new Uint8Array(await response.arrayBuffer()));
  const converted=convert(original);
  await mkdir(candidate,{recursive:true});await mkdir(diagnostics,{recursive:true});
  await writeFile(join(diagnostics,'original.html'),original);
  await writeFile(join(candidate,'index.html'),converted);
}
async function prepare(browser,viewport,file,mobile=false){
  const context=await browser.newContext({viewport,deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile});
  await context.route(/^https?:/,route=>route.abort());
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.addInitScript(()=>{
    const queue=new Map();let counter=0,clock=0;
    window.requestAnimationFrame=fn=>{queue.set(++counter,fn);return counter};
    window.cancelAnimationFrame=id=>queue.delete(id);
    const probe={draws:0,triangles:0,programs:0};
    const proto=WebGL2RenderingContext.prototype;
    const draw=proto.drawArrays,create=proto.createProgram;
    proto.drawArrays=function(mode,first,count){probe.draws++;if(mode===this.TRIANGLES)probe.triangles+=Math.floor(count/3);return draw.call(this,mode,first,count)};
    proto.createProgram=function(){probe.programs++;return create.call(this)};
    window.__raStep=(n=1,capture=false)=>{
      const canvas=document.getElementById('screen'),gl=canvas.getContext('webgl2');
      if(!gl||!window.__metaGamesState)throw Error('Source failed to initialize');
      probe.draws=0;probe.triangles=0;
      const start=performance.now();
      for(let i=0;i<n;i++){
        const callbacks=[...queue.values()];queue.clear();clock+=1000/60;
        if(!callbacks.length)throw Error('Frame loop stalled');
        for(const cb of callbacks)cb(clock);
        gl.finish();
      }
      const elapsed=performance.now()-start;
      if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL error');
      const result={state:window.__metaGamesState(),elapsed,draws:probe.draws,triangles:probe.triangles,programs:probe.programs};
      if(capture){
        const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,p=new Uint8Array(w*h*4);
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p);
        const rgba=new Uint8ClampedArray(p.length);
        for(let y=0;y<h;y++)rgba.set(p.subarray(y*w*4,(y+1)*w*4),(h-1-y)*w*4);
        const c=document.createElement('canvas');c.width=w;c.height=h;
        c.getContext('2d').putImageData(new ImageData(rgba,w,h),0,0);
        const crop=document.createElement('canvas');crop.width=Math.floor(w/3)*3;crop.height=Math.floor(h/3)*3;
        const ctx=crop.getContext('2d');ctx.imageSmoothingEnabled=false;
        ctx.drawImage(c,Math.floor(w/3),Math.floor(h/2),Math.floor(w/3),Math.floor(h/3),0,0,crop.width,crop.height);
        let rgb=[0,0,0],visible=0;
        for(let y=Math.floor(h/2);y<h;y++)for(let x=0;x<w;x++){
          const i=(y*w+x)*4;for(let k=0;k<3;k++)rgb[k]+=rgba[i+k];
          if(rgba[i]+rgba[i+1]+rgba[i+2]>35)visible++;
        }
        result.color=rgb.map(v=>v/(w*(h-Math.floor(h/2))));result.visible=visible;
        result.png=c.toDataURL();result.detail=crop.toDataURL();
      }
      return result;
    };
  });
  await page.goto(pathToFileURL(file).href);
  await page.waitForFunction(()=>typeof window.__metaGamesState==='function',null,{timeout:15000});
  return {context,page,errors};
}
const step=(page,n,capture=false)=>page.evaluate(({n,capture})=>window.__raStep(n,capture),{n,capture});
const same=(a,b,label)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(label+' differs: '+JSON.stringify({a,b}))};
const png=async(path,data)=>writeFile(path,Buffer.from(data.split(',')[1],'base64'));
const median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)];
async function compare(browser,viewport,files,diagnostics){
  const tag=viewport.width+'x'+viewport.height;
  const original=await prepare(browser,viewport,files.original),ascii=await prepare(browser,viewport,files.ascii);
  try{
    const a=await step(original.page,45,true),b=await step(ascii.page,45,true);
    await png(join(diagnostics,tag+'-original.png'),a.png);await png(join(diagnostics,tag+'-ascii.png'),b.png);
    await png(join(diagnostics,tag+'-ascii-3x.png'),b.detail);
    same(a.state,b.state,'Initial gameplay');same(a.draws,b.draws,'Draw calls');same(a.triangles,b.triangles,'Triangles');same(a.programs,b.programs,'Shader programs');
    if(!a.visible||!b.visible||a.png===b.png)throw Error('Black screen or unchanged material');
    for(let i=0;i<3;i++){const ratio=b.color[i]/Math.max(1,a.color[i]);if(ratio<.65||ratio>1.35)throw Error('Palette mean outside tolerance: '+ratio);}
    // Exercise a real grounded jump before moving into terrain or a falling state.
    for(const x of [original,ascii])await x.page.keyboard.down('Space');
    const jumpA=await step(original.page,12),jumpB=await step(ascii.page,12);
    same(jumpA.state,jumpB.state,'Jump');
    if(jumpA.state.y-a.state.y<.5||jumpB.state.y-b.state.y<.5)throw Error('Jump never left the ground');
    for(const x of [original,ascii])await x.page.keyboard.up('Space');
    const landA=await step(original.page,70),landB=await step(ascii.page,70);
    same(landA.state,landB.state,'Landing');
    if(Math.abs(landA.state.y-a.state.y)>.02||Math.abs(landB.state.y-b.state.y)>.02)throw Error('Jump did not land');
    for(const x of [original,ascii])await x.page.keyboard.down('w');
    const movedA=await step(original.page,90),movedB=await step(ascii.page,90);
    same(movedA.state,movedB.state,'Movement and camera');
    if(Math.hypot(movedA.state.x-a.state.x,movedA.state.z-a.state.z)<.2)throw Error('Movement did not occur');
    for(const x of [original,ascii])await x.page.keyboard.up('w');
    await step(original.page,90);await step(ascii.page,90);
    const times=[[],[]];
    for(let i=0;i<5;i++)for(const j of i%2?[1,0]:[0,1])times[j].push((await step([original,ascii][j].page,35)).elapsed);
    const ratio=median(times[1])/Math.max(1,median(times[0]));
    if(ratio>1.15)throw Error('Frame cost exceeds +15%: '+ratio);
    if(original.errors.length||ascii.errors.length)throw Error('Runtime errors: '+JSON.stringify([...original.errors,...ascii.errors]));
    return {viewport,draws:a.draws,triangles:a.triangles,programs:a.programs,frameCostRatio:ratio};
  }finally{await original.context.close();await ascii.context.close();}
}
async function chromiumTouch(browser,viewport,file,diagnostics){
  const {context,page,errors}=await prepare(browser,viewport,file,true);
  try{
    await step(page,45);
    const bounds=()=>page.evaluate(()=>({scroll:[scrollX,scrollY],visual:[visualViewport?.scale,visualViewport?.offsetLeft,visualViewport?.offsetTop],document:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],backing:[document.getElementById('screen').width,document.getElementById('screen').height],rects:['screen','jump','stick','menuButton'].map(id=>{const r=document.getElementById(id).getBoundingClientRect();return [r.x,r.y,r.width,r.height]})}));
    const before=await bounds(),initial=await step(page,1);
    if(before.scroll.some(Boolean)||before.visual[0]!==1||before.visual.slice(1).some(Boolean))throw Error('Initial page is scrolled or zoomed');
    const cdp=await context.newCDPSession(page);
    const r=before.rects[2],x=r[0]+r[2]/2,y=r[1]+r[3]/2;
    if(r[2]===0||r[3]===0)throw Error('Joystick not visible');
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
    const until=Date.now()+21000;let i=0;
    while(Date.now()<until){
      const dx=Math.sin(i*.7)*33,dy=-28+Math.cos(i*.8)*15;
      const points=[{x:x+dx,y:y+dy,id:1}];
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points});
      await step(page,8);
      same(before,await bounds(),'Mobile page/HUD lock');
      await page.waitForTimeout(100);i++;
    }
    // Keep the left joystick pressed and add an independent right-hand camera gesture.
    const rightX=viewport.width*.78,rightY=viewport.height*.43;
    const first={x:x+15,y:y-28,id:1},second={x:rightX,y:rightY,id:2};
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[first,second]});
    for(let j=0;j<12;j++){
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:first.x-j,y:first.y-j*.5,id:1},{x:rightX+j*2,y:rightY-j,id:2}]});
      await step(page,4);
      same(before,await bounds(),'Two-finger page/HUD lock');
    }
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    const moved=await step(page,1);
    if(Math.hypot(moved.state.x-initial.state.x,moved.state.z-initial.state.z)<.2)throw Error('Touch movement failed');
    await step(page,90);const stopped=await step(page,1);await step(page,60);const later=await step(page,1);
    if(Math.hypot(later.state.x-stopped.state.x,later.state.z-stopped.state.z)>.1)throw Error('Stuck touch after release');
    same(before,await bounds(),'Mobile release lock');
    const portrait=await step(page,1,true);
    await png(join(diagnostics,'chromium-touch-'+viewport.width+'.png'),portrait.png);
    // Rotation is allowed to change dimensions once; the new layout must then be stable.
    await page.setViewportSize({width:viewport.height,height:viewport.width});
    await step(page,15);
    const rotated=await bounds();
    if(rotated.scroll.some(Boolean)||rotated.visual[0]!==1||rotated.visual.slice(1).some(Boolean)||rotated.rects[0][2]!==viewport.height||rotated.rects[0][3]!==viewport.width)throw Error('Landscape layout not locked');
    const rr=rotated.rects[2],rx=rr[0]+rr[2]/2,ry=rr[1]+rr[3]/2;
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rx,y:ry,id:3}]});
    for(let j=0;j<8;j++){
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:rx+20*Math.sin(j),y:ry-25,id:3}]});
      await step(page,6);same(rotated,await bounds(),'Landscape page/HUD lock');
    }
    await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
    await step(page,90);const rest=await step(page,1);await step(page,60);const rest2=await step(page,1);
    if(Math.hypot(rest.state.x-rest2.state.x,rest.state.z-rest2.state.z)>.1)throw Error('Stuck touch after cancel/rotation');
    same(rotated,await bounds(),'Landscape release lock');
    const landscape=await step(page,1,true);
    await png(join(diagnostics,'chromium-rotated-'+viewport.width+'.png'),landscape.png);
    if(errors.length)throw Error(errors.join('\n'));
  }finally{await context.close();}
}
export async function verify({candidate,diagnostics}){
  const files={original:join(diagnostics,'original.html'),ascii:join(candidate,'index.html')};
  const html=await readFile(files.ascii,'utf8');
  if(!html.includes('raSurface(raUV')||html.includes('gl_FragCoord'))throw Error('Not model-space ASCII');
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const metrics=[];
  try{
    for(const viewport of [{width:390,height:844},{width:844,height:390}])metrics.push(await compare(browser,viewport,files,diagnostics));
    for(const viewport of [{width:390,height:844},{width:412,height:915}])await chromiumTouch(browser,viewport,files.ascii,diagnostics);
  }finally{await browser.close();await writeFile(join(diagnostics,'metrics.json'),JSON.stringify(metrics,null,2));}
  // WebKit is a separate real-engine smoke/visual check, not a claim of native touch drag.
  const wk=await webkit.launch({headless:true});
  try{
    for(const viewport of [{width:390,height:844},{width:375,height:812},{width:844,height:390}]){
      const p=await prepare(wk,viewport,files.ascii,true);
      try{const f=await step(p.page,45,true);if(!f.visible||p.errors.length)throw Error('WebKit failed: '+p.errors.join('\n'));
      await png(join(diagnostics,'webkit-'+viewport.width+'x'+viewport.height+'.png'),f.png);
      const jump=await p.page.locator('#jump').boundingBox();
      if(!jump)throw Error('WebKit jump control missing');
      await p.page.touchscreen.tap(jump.x+jump.width/2,jump.y+jump.height/2);
      const jumped=await step(p.page,12);
      if(jumped.state.y-f.state.y<.5)throw Error('WebKit tap did not trigger a grounded jump');
      if(p.errors.length)throw Error('WebKit runtime errors: '+p.errors.join('\n'));
      }finally{await p.context.close();}
    }
  }finally{await wk.close();}
  // Never return GREEN until native WebKit joystick/dual-touch coverage and independent
  // visual/primitive review have been wired into the actual gate. This is a draft adapter.
  throw Error('T12 release blocked: native WebKit 20s joystick + dual-touch and independent visual/primitive review still required');
}
