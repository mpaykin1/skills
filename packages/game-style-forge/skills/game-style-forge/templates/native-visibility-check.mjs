import {create,globals} from 'webgpu';
import assert from 'node:assert/strict';
import {createGPUVisibility,cpuVisible,frustumPlanes} from './meta-gpu-visibility.mjs';
Object.assign(globalThis,globals);
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const P=frustumPlanes(I,{zeroToOne:true});
const b=new Float32Array(40000);
let seed=123456;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
for(let i=0;i<b.length;i+=4){b[i]=rnd()*8-4;b[i+1]=rnd()*8-4;b[i+2]=rnd()*6-3;b[i+3]=rnd()*.25;}
const U=GPUBufferUsage,T=GPUTextureUsage;
async function read(device,buffer,size){
 const r=device.createBuffer({size,usage:U.COPY_DST|U.MAP_READ});
 const enc=device.createCommandEncoder();enc.copyBufferToBuffer(buffer,0,r,0,size);device.queue.submit([enc.finish()]);
 await r.mapAsync(GPUMapMode.READ);const copy=r.getMappedRange().slice(0);r.unmap();r.destroy();return copy;
}
async function verify(device,batch,bounds,planes){
 const enc=device.createCommandEncoder();batch.encode(enc,planes);device.queue.submit([enc.finish()]);
 const args=new Uint32Array(await read(device,batch.indirectBuffer,20));const expected=[...cpuVisible(bounds,planes)];
 assert.deepEqual([...args],[3,expected.length,0,0,0]);
 if(expected.length){const got=[...new Uint32Array(await read(device,batch.visibleBuffer,expected.length*4))].sort((a,b)=>a-b);assert.deepEqual(got,expected);}
 return expected.length;
}
const shader=`
@group(0) @binding(0) var<storage,read> bounds: array<vec4<f32>>;
@group(0) @binding(1) var<storage,read> ids: array<u32>;
struct V { @builtin(position) pos: vec4<f32>, @location(0) @interpolate(flat) id:u32 };
@vertex fn vs(@builtin(vertex_index) vi:u32,@builtin(instance_index) ii:u32)->V{
 let i=ids[ii];let p=bounds[i];let xy=array<vec2<f32>,3>(vec2(-0.03,-0.03),vec2(0.03,-0.03),vec2(0.0,0.03));
 var o:V;o.pos=vec4(p.xy+xy[vi],0.5,1.0);o.id=i;return o;
}
@fragment fn fs(in:V)->@location(0) vec4<f32>{return vec4(f32((in.id*13u)%251u)/255.0,0.65,0.8,1.0);}
`;
async function pixels(device,buffer,ids,batch=null){
 const mod=device.createShaderModule({code:shader});
 const pipe=await device.createRenderPipelineAsync({layout:'auto',vertex:{module:mod,entryPoint:'vs'},fragment:{module:mod,entryPoint:'fs',targets:[{format:'rgba8unorm'}]},primitive:{topology:'triangle-list'}});
 const bind=device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer}},{binding:1,resource:{buffer:ids}}]});
 const idx=device.createBuffer({size:8,usage:U.INDEX|U.COPY_DST});device.queue.writeBuffer(idx,0,new Uint16Array([0,1,2,0]));
 const tex=device.createTexture({size:[256,256],format:'rgba8unorm',usage:T.RENDER_ATTACHMENT|T.COPY_SRC});
 const out=device.createBuffer({size:256*256*4,usage:U.COPY_DST|U.MAP_READ});
 const enc=device.createCommandEncoder();if(batch)batch.encode(enc,P);
 const pass=enc.beginRenderPass({colorAttachments:[{view:tex.createView(),loadOp:'clear',storeOp:'store',clearValue:{r:0,g:0,b:0,a:1}}]});
 pass.setPipeline(pipe);pass.setBindGroup(0,bind);pass.setIndexBuffer(idx,'uint16');if(batch)batch.draw(pass);else pass.drawIndexed(3,ids.size/4);pass.end();
 enc.copyTextureToBuffer({texture:tex},{buffer:out,bytesPerRow:1024},[256,256]);device.queue.submit([enc.finish()]);await out.mapAsync(GPUMapMode.READ);
 const bytes=new Uint8Array(out.getMappedRange().slice(0));out.unmap();out.destroy();tex.destroy();idx.destroy();return bytes;
}
let successes=0;
for(const backend of process.argv.slice(2).length?process.argv.slice(2):['d3d11','d3d12']){
 let device;try{
  const gpu=create(['backend='+backend]);const adapter=await gpu.requestAdapter();if(!adapter)throw Error('No adapter');
  console.log('ADAPTER',backend,JSON.stringify({vendor:adapter.info.vendor,architecture:adapter.info.architecture,device:adapter.info.device,description:adapter.info.description,isFallbackAdapter:adapter.info.isFallbackAdapter}));
  device=await adapter.requestDevice();device.addEventListener('uncapturederror',e=>console.log('UNCAUGHT',e.error.message));
  device.pushErrorScope('validation');
  const batch=await createGPUVisibility(device,b,{indexCount:3});
  const counts=[await verify(device,batch,b,P)];
  const shifted=I.slice();shifted[12]=1.5;counts.push(await verify(device,batch,b,frustumPlanes(shifted,{zeroToOne:true})));
  const allOutside=b.slice();for(let i=0;i<allOutside.length;i+=4)allOutside[i]=100;batch.updateBounds(allOutside);counts.push(await verify(device,batch,allOutside,P));
  batch.updateBounds(b);counts.push(await verify(device,batch,b,P));batch.dispose();
  const empty=await createGPUVisibility(device,new Float32Array(),{indexCount:3});assert.equal(await verify(device,empty,new Float32Array(),P),0);empty.dispose();
  const grid=new Float32Array(12*10*4);for(let i=0;i<120;i++){grid[4*i]=(i%12-5)*.17;grid[4*i+1]=(Math.floor(i/12)-4.5)*.18;grid[4*i+2]=i%5===0?2:.5;grid[4*i+3]=.05;}
  const visual=await createGPUVisibility(device,grid,{indexCount:3});const expected=cpuVisible(grid,P);const gb=device.createBuffer({size:grid.byteLength,usage:U.STORAGE|U.COPY_DST});device.queue.writeBuffer(gb,0,grid);
  const cb=device.createBuffer({size:expected.byteLength,usage:U.STORAGE|U.COPY_DST});device.queue.writeBuffer(cb,0,expected);
  const direct=await pixels(device,gb,cb), indirect=await pixels(device,gb,visual.visibleBuffer,visual);
  assert.deepEqual(indirect,direct);let colored=0;for(let i=0;i<direct.length;i+=4)if(direct[i+1])colored++;assert.ok(colored>100);
  visual.dispose();cb.destroy();gb.destroy();const e=await device.popErrorScope();if(e)throw Error(e.message);await device.queue.onSubmittedWorkDone();
  console.log('PASS',JSON.stringify({backend,counts,gridVisible:expected.length,comparedPixels:65536,colored,byteIdentical:true}));successes++;
 }catch(e){console.log('FAIL',backend,e.stack||String(e))}finally{device?.destroy()}
}
process.exit(successes?0:1);
