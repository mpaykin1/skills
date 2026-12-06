import assert from 'node:assert/strict';
import test from 'node:test';
import {
 ChunkStream, FrameLayers, FrameLoop, FrameMetrics, OcclusionQueries,
 OptimizationRuntime, Quality, ResourceCache, SimulationWorker,
 compactIndices, quantizePositions, quantizeUV
} from './index.mjs';

test('60/30 FPS deadlines on a 90 Hz display, pause and resume', t=>{
 const pending=new Map();
 let id=0,visible,active=true,renders=0,steps=0;
 const document={
  hidden:false,
  addEventListener(_type,callback){visible=callback;},
  removeEventListener(){visible=null;}
 };
 const originals=new Map();
 for(const [name,value] of Object.entries({
  document,
  requestAnimationFrame(callback){const key=id++;pending.set(key,callback);return key;},
  cancelAnimationFrame(key){pending.delete(key);}
 })){
  originals.set(name,Object.getOwnPropertyDescriptor(globalThis,name));
  Object.defineProperty(globalThis,name,{value,configurable:true});
 }
 t.after(()=>{
  for(const [name,descriptor] of originals){
   if(descriptor)Object.defineProperty(globalThis,name,descriptor);
   else delete globalThis[name];
  }
 });
 const loop=new FrameLoop({
  moving:()=>active,
  simulate:()=>steps++,
  render:()=>renders++
 });
 function frame(time){
  assert.equal(pending.size,1);
  const [key,callback]=pending.entries().next().value;
  pending.delete(key);
  callback(time);
 }
 loop.start();
 for(let i=0;i<90;i++)frame(i*1000/90);
 assert.equal(renders,60);
 assert.equal(steps,59);
 active=false;
 for(let i=90;i<180;i++)frame(i*1000/90);
 assert.equal(renders,90);
 assert.equal(loop.q.revision,0);
 document.hidden=true;
 visible();
 assert.equal(pending.size,0);
 document.hidden=false;
 visible();
 const before=steps;
 frame(25000);
 assert.equal(steps,before);
 loop.render=()=>loop.stop();
 frame(25100);
 assert.equal(pending.size,0);
});

test('slow frames reduce quality without revisions once capped', ()=>{
 const quality=new Quality({mobile:true});
 for(let i=0;i<400;i++)quality.sample(300);
 assert.equal(quality.cell,quality.base*1.5);
 assert.equal(quality.lod,.7);
 assert.equal(quality.dpr(4),1.3);
 const revision=quality.revision;
 for(let i=0;i<200;i++)quality.sample(300);
 assert.equal(quality.revision,revision);
});

test('resources share pending creation and dispose nullable values',async ()=>{
 const cache=new ResourceCache();
 const disposed=[];
 let loads=0;
 const load=()=>{loads++;return null;};
 const first=cache.acquire('model',load,value=>disposed.push(value));
 cache.release('model');
 const second=cache.acquire('model',load);
 assert.deepEqual(await Promise.all([first,second]),[null,null]);
 assert.equal(loads,1);
 assert.deepEqual(disposed,[]);
 cache.release('model');
 assert.deepEqual(disposed,[null]);
 assert.equal(cache.map.size,0);
});

test('chunk attachment may synchronously close the stream',async ()=>{
 const disposed=[];
 const stream=new ChunkStream({
  radius:0,preload:0,load:()=>42,
  attach:()=>stream.close(),dispose:value=>disposed.push(value)
 });
 stream.update(0,0);
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(disposed,[42]);
 assert.equal(stream.items.size,0);
 assert.equal(stream.active,0);
});

test('occlusion ignores failed proxies and clears results on camera revision',()=>{
 let query=null;
 let color=[true,true,true,true],depth=true;
 const gl={
  ANY_SAMPLES_PASSED:1,ANY_SAMPLES_PASSED_CONSERVATIVE:2,CURRENT_QUERY:3,
  QUERY_RESULT_AVAILABLE:4,QUERY_RESULT:5,COLOR_WRITEMASK:6,DEPTH_WRITEMASK:7,
  createQuery:()=>({}),getQuery:()=>query,
  getQueryParameter:(_q,param)=>param===4,
  getParameter:param=>param===6?color:depth,
  colorMask:(...mask)=>{color=mask;},depthMask:mask=>{depth=mask;},
  beginQuery:(_target,q)=>{query=q;},endQuery:()=>{query=null;}
 };
 const occlusion=new OcclusionQueries(gl);
 const draw=()=>{};
 occlusion.issue('rock',1,draw);
 assert.equal(occlusion.visible('rock',1),true);
 assert.throws(()=>occlusion.issue('rock',1,()=>{throw Error('proxy');}),/proxy/);
 assert.equal(occlusion.visible('rock',1),true);
 assert.deepEqual(color,[true,true,true,true]);
 assert.equal(depth,true);
 for(let i=0;i<2;i++){
  occlusion.issue('rock',1,draw);
  assert.equal(occlusion.visible('rock',1),i===0);
 }
 assert.equal(occlusion.visible('rock',2),true);
});

test('frame metrics report stalls inside the current window',()=>{
 const metrics=new FrameMetrics(2);
 for(const ms of [51,16,16,NaN,0])metrics.record(ms);
 assert.deepEqual(metrics.snapshot(),{fps:62.5,p95:16,pauses:0,frames:2});
});

test('resize follows DPR, and cell changes do not resize the renderer',t=>{
 const calls=[];
 const renderer={
  setPixelRatio:ratio=>calls.push(ratio),
  setSize:(w,h)=>calls.push([w,h])
 };
 const original=Object.getOwnPropertyDescriptor(globalThis,'devicePixelRatio');
 Object.defineProperty(globalThis,'devicePixelRatio',{value:1,writable:true,configurable:true});
 t.after(()=>{
  if(original)Object.defineProperty(globalThis,'devicePixelRatio',original);
  else delete globalThis.devicePixelRatio;
 });
 const runtime=new OptimizationRuntime({renderer});
 const frame={width:800,height:600,draw:()=>{}};
 runtime.frame(frame);
 runtime.quality.revision++;
 runtime.frame(frame);
 globalThis.devicePixelRatio=3;
 runtime.frame(frame);
 assert.deepEqual(calls,[1,[800,600],2,[800,600]]);
});

test('static and alternate-frame passes always compose a full frame',()=>{
 const calls=[];
 const layers=new FrameLayers(Object.fromEntries(
  ['horizon','background','world','glow','compose'].map(key=>[key,()=>calls.push(key)])
 ));
 const ctx={quality:new Quality(),horizonKey:1,backgroundKey:1,backgroundSafe:true};
 layers.render(ctx);
 layers.render(ctx);
 layers.render(ctx);
 assert.deepEqual(calls,[
  'horizon','background','world','glow','compose',
  'world','glow','compose',
  'background','world','glow','compose'
 ]);
});

test('disposed worker rejects submissions',()=>{
 const worker=new SimulationWorker({stepSource:'x=>x',stepFallback:x=>x,onState:assert.fail});
 worker.dispose();
 assert.equal(worker.submit(1,1/60),false);
});

test('invalid model inputs do not silently wrap or encode NaN',()=>{
 assert.deepEqual(quantizePositions([]).scale,[0,0,0]);
 assert.throws(()=>quantizePositions([NaN,0,0]),RangeError);
 assert.throws(()=>quantizeUV([NaN]),RangeError);
 assert.throws(()=>compactIndices([-1]),RangeError);
 assert.ok(compactIndices([65536]) instanceof Uint32Array);
});
