// META GPU Rendering 0.1 — original implementation, no third-party source.
// One conservative opaque instance batch, one compute dispatch + one indexed indirect draw.
export function frustumPlanes(m,{zeroToOne=false}={}){
  if(!m||m.length!==16||!Array.from(m).every(Number.isFinite)) throw new TypeError("finite column-major VP required");
  const row=i=>[m[i],m[i+4],m[i+8],m[i+12]], a=row(0),b=row(1),c=row(2),d=row(3);
  const add=(x,y,s)=>x.map((v,i)=>v+s*y[i]);
  const p=[add(d,a,1),add(d,a,-1),add(d,b,1),add(d,b,-1),zeroToOne?c:add(d,c,1),add(d,c,-1)];
  return Float32Array.from(p.flatMap(v=>{const n=Math.hypot(...v.slice(0,3));if(!Number.isFinite(n)||!(n>0))throw new RangeError("degenerate frustum");return v.map(x=>x/n);}));
}
function boundsOK(b){if(!(b instanceof Float32Array)||b.length%4)throw new TypeError("packed Float32Array xyz radius");for(let i=0;i<b.length;i++)if(!Number.isFinite(b[i])||(i%4===3&&b[i]<0))throw new RangeError("invalid sphere");}
function planesOK(p){if(!(p instanceof Float32Array)||p.length!==24||!p.every(Number.isFinite))throw new TypeError("six finite normalized planes");for(let i=0;i<24;i+=4)if(Math.abs(Math.hypot(p[i],p[i+1],p[i+2])-1)>1e-4)throw new RangeError("plane not normalized");}
export function cpuVisible(bounds,planes,{out=new Uint32Array(bounds.length/4),padding=0.001}={}){
  boundsOK(bounds);planesOK(planes);
  if(!Number.isFinite(padding)||padding<0||!(out instanceof Uint32Array)||out.length<bounds.length/4)throw new RangeError("invalid output or padding");
  let n=0;
  for(let i=0;i<bounds.length;i+=4){
    let keep=true;const x=bounds[i],y=bounds[i+1],z=bounds[i+2],r=bounds[i+3];
    const eps=padding+0.000002*(Math.abs(x)+Math.abs(y)+Math.abs(z)+r);
    for(let k=0;k<24;k+=4)if(planes[k]*x+planes[k+1]*y+planes[k+2]*z+planes[k+3] < -r-eps-0.000002*Math.abs(planes[k+3])){keep=false;break;}
    if(keep)out[n++]=i/4;
  }
  return out.subarray(0,n);
}
export const cullWGSL=`
struct Params { planes: array<vec4<f32>,6>, padding: f32, count: u32, _pad: vec2<u32> };
struct Args { indexCount:u32, instanceCount:atomic<u32>, firstIndex:u32, baseVertex:i32, firstInstance:u32 };
@group(0) @binding(0) var<storage,read> bounds: array<vec4<f32>>;
@group(0) @binding(1) var<uniform> params: Params;
@group(0) @binding(2) var<storage,read_write> visible: array<u32>;
@group(0) @binding(3) var<storage,read_write> args: Args;
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id:vec3<u32>){
  let i=id.x;
  if(i>=params.count){return;}
  let b=bounds[i];
  let eps=params.padding+0.000002*(abs(b.x)+abs(b.y)+abs(b.z)+b.w);
  for(var p=0u;p<6u;p++){
    let plane=params.planes[p];
    if(dot(plane.xyz,b.xyz)+plane.w < -b.w-eps-0.000002*abs(plane.w)){return;}
  }
  let slot=atomicAdd(&args.instanceCount,1u);
  visible[slot]=i;
}`;
// Host supplies actual material/geometry and a vertex shader using visible[instance_index]
// as the original instance ID; stable seeds/animation are indexed by that original ID.
// Do not use for transparent, shadow-casting, gameplay-critical or deforming meshes without
// separate conservative bounds/pass proof. Each batch encode once per submitted frame.
export async function createGPUVisibility(device,bounds,{indexCount,firstIndex=0,baseVertex=0,padding=0.001}={}){
  boundsOK(bounds);
  const count=bounds.length/4;
  if(!device||!globalThis.GPUBufferUsage)throw new Error("WebGPU unavailable; use cpuVisible");
  const U=GPUBufferUsage,L=device.limits;
  if(![indexCount,firstIndex].every(x=>Number.isInteger(x)&&x>=0&&x<=0xffffffff)||!Number.isInteger(baseVertex)||baseVertex< -2147483648||baseVertex>2147483647||!Number.isFinite(padding)||padding<0)throw new RangeError("invalid draw parameters");
  if(Math.ceil(count/64)>L.maxComputeWorkgroupsPerDimension||Math.max(16,bounds.byteLength)>Math.min(L.maxBufferSize,L.maxStorageBufferBindingSize))throw new RangeError("split into Atlas chunks");
  const owned=[];let dead=false;
  const alloc=(size,usage)=>{let b=device.createBuffer({size,usage});owned.push(b);return b;};
  const dispose=()=>{if(!dead){dead=true;owned.forEach(b=>b.destroy());}};
  device.pushErrorScope("validation");
  let result,error;
  try{
    const source=alloc(Math.max(16,bounds.byteLength),U.STORAGE|U.COPY_DST);
    const visible=alloc(Math.max(4,count*4),U.STORAGE|U.COPY_SRC);
    const args=alloc(20,U.STORAGE|U.INDIRECT|U.COPY_DST|U.COPY_SRC);
    const uniform=alloc(112,U.UNIFORM|U.COPY_DST);
    if(count)device.queue.writeBuffer(source,0,bounds);
    const init=new ArrayBuffer(20),iv=new DataView(init);
    iv.setUint32(0,indexCount,true);iv.setUint32(8,firstIndex,true);iv.setInt32(12,baseVertex,true);
    device.queue.writeBuffer(args,0,init);
    const shader=device.createShaderModule({code:cullWGSL});
    const compilation=await shader.getCompilationInfo();
    if(compilation.messages.some(m=>m.type==="error"))throw new Error(compilation.messages.map(m=>m.message).join("\n"));
    const pipeline=await device.createComputePipelineAsync({layout:"auto",compute:{module:shader,entryPoint:"main"}});
    const bindGroup=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[source,uniform,visible,args].map((buffer,binding)=>({binding,resource:{buffer}}))});
    const data=new ArrayBuffer(112), f=new Float32Array(data), u=new DataView(data);
    u.setFloat32(96,padding,true);u.setUint32(100,count,true);
    result={count,visibleBuffer:visible,indirectBuffer:args,
      updateBounds(next){if(dead)throw new Error("disposed");boundsOK(next);if(next.length!==bounds.length)throw new RangeError("recreate batch for count change");if(count)device.queue.writeBuffer(source,0,next);},
      encode(encoder,planes){if(dead)throw new Error("disposed");planesOK(planes);f.set(planes);device.queue.writeBuffer(uniform,0,data);
        encoder.clearBuffer(args,4,4);
        if(count){const pass=encoder.beginComputePass();pass.setPipeline(pipeline);pass.setBindGroup(0,bindGroup);pass.dispatchWorkgroups(Math.ceil(count/64));pass.end();}
      },
      draw(pass){if(dead)throw new Error("disposed");pass.drawIndexedIndirect(args,0);},dispose};
  }catch(e){error=e;}
  const validation=await device.popErrorScope();
  if(error||validation){dispose();throw error||new Error(validation.message);}
  return result;
}
