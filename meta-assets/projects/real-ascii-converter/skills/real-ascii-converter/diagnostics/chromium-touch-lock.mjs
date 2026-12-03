// Browser-only viewport gate for existing mobile game adapters. No game changes.
// Use Chromium CDP real touch input; WebKit, camera, gameplay and owner acceptance are separate gates.
import {randomUUID} from 'node:crypto';
import {setTimeout as sleep} from 'node:timers/promises';

export async function checkChromiumTouchLock({page,canvas,joystick,fixed=[],durationMs=21000}){
  if(!page||typeof canvas!=='string'||typeof joystick!=='string'||!Array.isArray(fixed)||fixed.some(x=>typeof x!=='string'))throw Error('Explicit canvas, joystick housing and fixed HUD selectors required');
  if(!Number.isFinite(durationMs)||durationMs<21000||durationMs>60000)throw Error('Touch duration must be 21000–60000 ms');
  const selectors=[...new Set([canvas,joystick,...fixed])];
  const key='__raTouchLock_'+randomUUID().replaceAll('-','');
  const cdp=await page.context().newCDPSession(page);
  let active=false,installed=false;
  const send=async(type,points=[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y,id])=>({x,y,id,radiusX:4,radiusY:4,force:1}))});
  const start=async pts=>{active=true;await send('touchStart',pts);};
  const move=pts=>send('touchMove',pts);
  const end=async(type='touchEnd')=>{await send(type);active=false;};
  try{
    const initial=await page.evaluate(({key,selectors,joystick})=>{
      const nodes=selectors.map(s=>{const found=document.querySelectorAll(s);if(found.length!==1)throw Error('Expected one element for '+s);return found[0];});
      const rect=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
      const snapshot=()=>({scroll:[scrollX,scrollY],doc:[document.documentElement.scrollWidth,document.documentElement.clientWidth,document.documentElement.scrollHeight,document.documentElement.clientHeight],vv:visualViewport?[visualViewport.offsetLeft,visualViewport.offsetTop,visualViewport.width,visualViewport.height,visualViewport.scale]:null,rects:nodes.map(rect),selected:!!getSelection()?.toString()});
      const baseline=snapshot();
      if(!baseline.vv||baseline.vv[4]!==1||baseline.vv.slice(0,2).some(Boolean)||baseline.scroll.some(Boolean)||baseline.doc[0]>baseline.doc[1]||baseline.doc[2]>baseline.doc[3]||baseline.selected||baseline.rects.some(r=>r[2]<=0||r[3]<=0))throw Error('Invalid baseline: '+JSON.stringify(baseline));
      // The first selector is the canvas; a stable but clipped canvas is not a locked fullscreen viewport.
      const [vx,vy,vw,vh]=baseline.vv;
      if(baseline.rects[0].some((value,i)=>Math.abs(value-[vx,vy,vw,vh][i])>0.1))throw Error('Canvas does not match visual viewport: '+JSON.stringify(baseline));
      const result={samples:0,frames:0,firstFailure:null,trusted:{touchstart:0,touchmove:0,touchend:0,touchcancel:0},maxTouches:0,activeTouches:0};
      let raf=0;
      const sample=()=>{const cur=snapshot();result.samples++;const same=(a,b)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=0.1);const reason=cur.scroll.some(Boolean)?'scroll':cur.doc[0]>cur.doc[1]||cur.doc[2]>cur.doc[3]?'document overflow':!cur.vv||Math.abs(cur.vv[4]-baseline.vv[4])>1e-6||!same(cur.vv,baseline.vv)?'visualViewport moved/scaled':cur.rects.some((r,i)=>!nodes[i].isConnected||!same(r,baseline.rects[i]))?'canvas/HUD geometry changed':cur.selected?'native text selection':null;if(reason&&!result.firstFailure)result.firstFailure={reason,baseline,current:cur};};
      const frame=()=>{result.frames++;sample();raf=requestAnimationFrame(frame);};
      const event=e=>{if(e.isTrusted){result.trusted[e.type]++;result.activeTouches=e.touches.length;result.maxTouches=Math.max(result.maxTouches,e.touches.length);}sample();};
      const types=['touchstart','touchmove','touchend','touchcancel'];
      for(const t of types)window.addEventListener(t,event,{capture:true,passive:true});
      raf=requestAnimationFrame(frame);
      globalThis[key]={result,finish(){cancelAnimationFrame(raf);for(const t of types)window.removeEventListener(t,event,true);sample();return result;}};
      return {viewport:baseline.vv.slice(2,4),stick:baseline.rects[selectors.indexOf(joystick)]};
    },{key,selectors,joystick});
    installed=true;
    const [w,h]=initial.viewport,[x,y,sw,sh]=initial.stick;
    const cx=x+sw/2,cy=y+sh/2;
    if(cx<8||cx>w-8||cy<8||cy>h-8)throw Error('Joystick center outside touch viewport');
    const point=(px,py,id=1)=>[Math.max(2,Math.min(w-2,px)),Math.max(2,Math.min(h-2,py)),id];
    const radius=Math.max(25,Math.min(100,Math.min(sw,sh)*0.65));
    const begun=performance.now();
    await start([point(cx,cy)]);
    // Hold and move for at least 21 real seconds, with reversals and diagonals.
    for(let i=0;performance.now()-begun<durationMs;i++){
      const a=(Math.floor(i/4)%8)*Math.PI/4;
      await move([point(cx+Math.cos(a)*radius,cy+Math.sin(a)*radius)]);
      await sleep(125);
      const failure=await page.evaluate(k=>globalThis[k].result.firstFailure,key);
      if(failure)throw Error('Browser lock failed: '+JSON.stringify(failure));
    }
    await move([point(w-3,Math.min(h-3,cy))]);await end();
    const joystickDurationMs=Math.round(performance.now()-begun);
    // Native two-finger pinch/pan attempt, cancellation, then both screen edges.
    await start([point(cx,cy),point(w*0.65,h*0.45,2)]);
    await move([point(cx+radius,cy-radius),point(w*0.85,h*0.25,2)]);await sleep(300);await end();
    await start([point(cx,cy)]);await move([point(cx-radius,cy)]);await end('touchCancel');
    for(const ey of [3,h-3]){await start([point(w*0.5,ey)]);await move([point(w*0.5,ey===3?h*0.3:h*0.7)]);await end();}
    await sleep(350);
    const result=await page.evaluate(k=>{const r=globalThis[k].finish();delete globalThis[k];return r;},key);installed=false;
    if(result.firstFailure||result.activeTouches!==0||result.frames<10||result.maxTouches<2||result.trusted.touchstart<4||result.trusted.touchmove<10||result.trusted.touchend<3||result.trusted.touchcancel<1)throw Error('Browser lock failed or missing trusted touch coverage: '+JSON.stringify(result));
    return {browserLockPass:true,engine:'Chromium CDP',durationMs:joystickDurationMs,...result};
  }finally{
    if(active)await send('touchCancel').catch(()=>{});
    if(installed)await page.evaluate(k=>{globalThis[k]?.finish();delete globalThis[k];},key).catch(()=>{});
    await cdp.detach().catch(()=>{});
  }
}
