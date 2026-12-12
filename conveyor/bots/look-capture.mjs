import { createServer } from 'node:http';
import { readFile, realpath, stat } from 'node:fs/promises';
import { resolve, relative, isAbsolute, extname } from 'node:path';
import { isDeepStrictEqual } from 'node:util';

export const VIEWPORTS = Object.freeze([{ width: 390, height: 844 }, { width: 1280, height: 720 }]);
const mime = { '.html':'text/html', '.js':'text/javascript', '.mjs':'text/javascript', '.css':'text/css', '.json':'application/json', '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp', '.svg':'image/svg+xml', '.wasm':'application/wasm', '.glb':'model/gltf-binary', '.woff2':'font/woff2' };
function inside(root, file) {
  const rel = relative(root, file);
  return rel !== '..' && !rel.startsWith('../') && !rel.startsWith('..\\') && !isAbsolute(rel);
}
export async function serveLocal(root) {
  root = await realpath(root);
  const server = createServer(async (req,res) => {
    try {
      if (!['GET','HEAD'].includes(req.method)) { res.writeHead(405).end(); return; }
      const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = await realpath(resolve(root, '.' + path));
      if (!inside(root,file) || !(await stat(file)).isFile()) { res.writeHead(404).end(); return; }
      const bytes = await readFile(file);
      res.writeHead(200, {'content-type':mime[extname(file)] || 'application/octet-stream','cache-control':'no-store'});
      res.end(req.method === 'HEAD' ? undefined : bytes);
    } catch { res.writeHead(404).end(); }
  });
  await new Promise((ok, fail) => { server.once('error',fail); server.listen(0,'127.0.0.1',ok); });
  return { origin:'http://127.0.0.1:'+server.address().port, close:()=>new Promise((ok,fail)=>server.close(e=>e?fail(e):ok())) };
}
function deadline(promise, ms, name) {
  let timer;
  return Promise.race([promise, new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(name+' timed out')),ms);})]).finally(()=>clearTimeout(timer));
}
async function frameSample(page) {
  return deadline(page.evaluate(()=>new Promise(resolve=>{
    const dt=[]; let last;
    const frame=t=>{ if(last!==undefined) dt.push(t-last); last=t; if(dt.length<60) requestAnimationFrame(frame); else resolve(dt); };
    requestAnimationFrame(frame);
  })), 10000, 'RAF sample');
}
// Adapter contract: start(page, mode), freeze(page), state(page), counters(page).
// Optional prepare(page, mode) installs deterministic scene hooks before navigation.
// counters.renderedFrames, when provided, is a cumulative count of completed
// game frames (not RAF callbacks or individual draw calls). Missing = unmeasured.
// state returns a serializable, deterministic scene signature (camera/position/time), not the render mode.
export async function capturePair({ browser, root, entry, adapter, viewport }) {
  if (!VIEWPORTS.some(v=>v.width===viewport?.width && v.height===viewport?.height)) throw new Error('Unsupported viewport');
  if (!['start','freeze','state','counters'].every(k=>typeof adapter?.[k]==='function')) return {status:'BLOCKED',reason:'Missing scene adapter'};
  const local=await serveLocal(root);
  const capture=async mode=>{
    const portrait = viewport.width < viewport.height;
    const context = await browser.newContext({
      viewport,
      deviceScaleFactor: 1,
      isMobile: portrait,
      hasTouch: portrait,
      serviceWorkers: 'block',
    });
    const errors=[];
    try {
      await context.route('**/*', route=>{
        const url=new URL(route.request().url());
        if (url.origin===local.origin) return route.continue();
        errors.push('external request: '+url.origin); return route.abort();
      });
      await context.routeWebSocket('**/*', ws=>{errors.push('WebSocket blocked'); ws.close();});
      const page=await context.newPage();
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
      page.on('response',r=>{if(r.status()>=400)errors.push('HTTP '+r.status()+': '+r.url());});
      await page.addInitScript(()=>{globalThis.__lookContextLost=false; addEventListener('webglcontextlost',()=>{globalThis.__lookContextLost=true;},true);});
      if (adapter.prepare) await deadline(adapter.prepare(page, mode), 5000, 'adapter prepare');
      const url=new URL(entry,local.origin+'/');
      if(url.origin!==local.origin) throw new Error('Invalid local entry');
      await page.goto(url.href,{waitUntil:'load',timeout:15000});
      await deadline(adapter.start(page,mode),15000,'adapter start');
      const before=await deadline(adapter.counters(page),5000,'initial renderer counters');
      const sampleStart=performance.now();
      const frames=await frameSample(page);
      const counters=await deadline(adapter.counters(page),5000,'renderer counters');
      const sampleMs=performance.now()-sampleStart;
      const renderedFrames=Number.isSafeInteger(before?.renderedFrames) && before.renderedFrames>=0 &&
        Number.isSafeInteger(counters?.renderedFrames) && counters.renderedFrames>=before.renderedFrames
        ? counters.renderedFrames-before.renderedFrames : null;
      if (!['drawCalls','triangles','programs'].every(k=>Number.isInteger(counters?.[k]) && counters[k]>=0) || frames.some(t=>!Number.isFinite(t)||t<=0)) throw new Error('Missing or invalid renderer metrics');
      await deadline(adapter.freeze(page),5000,'scene freeze');
      const state=await deadline(adapter.state(page),5000,'scene signature');
      if (!state || typeof state!=='object' || !Object.keys(state).length) throw new Error('Missing scene signature');
      const png=await page.screenshot({type:'png',timeout:10000});
      const stable=await deadline(adapter.state(page),5000,'frozen scene signature');
      if(!isDeepStrictEqual(state,stable)) throw new Error('Scene changed during screenshot');
      if(await page.evaluate(()=>globalThis.__lookContextLost)) errors.push('WebGL context lost');
      const mean=frames.reduce((a,b)=>a+b,0)/frames.length;
      return {png,state,counters,frameMs:mean,fps:1000/mean,
        renderFps:renderedFrames===null?null:1000*renderedFrames/sampleMs,renderedFrames,sampleMs,errors};
    } finally {await context.close();}
  };
  try {
    const original=await capture('original'), ascii=await capture('ascii');
    if (!isDeepStrictEqual(original.state,ascii.state)) return {status:'BLOCKED',reason:'Original/ASCII scene signatures differ'};
    return {status:'CAPTURED',original,ascii};
  } catch(e) { return {status:'BLOCKED',reason:String(e?.message || e)}; }
  finally {await local.close();}
}
