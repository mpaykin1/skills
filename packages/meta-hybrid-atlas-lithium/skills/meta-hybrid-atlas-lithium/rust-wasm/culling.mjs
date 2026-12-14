// Original META implementation. No external dependencies.
function classifyJS(spheres, count, planes, bands, camera, out) {
  const f=Math.fround, cx=f(camera[0]),cy=f(camera[1]),cz=f(camera[2]); let visible=0;
  for(let i=0;i<count;i++){
    const k=i*4,x=spheres[k],y=spheres[k+1],z=spheres[k+2],r=spheres[k+3];
    if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z)||!Number.isFinite(r)||r<0){out[i]=0;visible++;continue;}
    let outside=false;
    for(let j=0;j<24;j+=4){
      const d=f(f(f(f(planes[j]*x)+f(planes[j+1]*y))+f(planes[j+2]*z))+planes[j+3]);
      if(d < -r){outside=true;break;}
    }
    if(outside){out[i]=255;continue;}
    const dx=f(x-cx),dy=f(y-cy),dz=f(z-cz),d2=f(f(f(dx*dx)+f(dy*dy))+f(dz*dz));
    let lod=0;while(lod<5&&d2>bands[lod])lod++;out[i]=lod;visible++;
  }
  return visible;
}
export function createCuller(){
  let wasm=null;
  return {
    get backend(){return wasm?"rust-wasm":"javascript"},
    // Only enable after parity and performance checks on the actual target.
    async enableWasm(bytes){
      try {
        const {instance}=await WebAssembly.instantiate(bytes);
        const e=instance.exports, cap=e.capacity();
        if(!(e.memory instanceof WebAssembly.Memory)||cap!==16384)throw Error("ABI");
        const a=e.spheres_ptr(),p=e.planes_ptr(),b=e.bands_ptr(),o=e.output_ptr();
        const buffer=e.memory.buffer;
        const views={s:new Float32Array(buffer,a,cap*4),p:new Float32Array(buffer,p,24),b:new Float32Array(buffer,b,5),o:new Uint8Array(buffer,o,cap)};
        if(typeof e.classify!=="function")throw Error("ABI");
        wasm={e,views,cap};return true;
      }catch{wasm=null;return false;}
    },
    disableWasm(){wasm=null;},
    classify(spheres,count,planes,bands,camera,out){
      if(!(spheres instanceof Float32Array)||!(planes instanceof Float32Array)||!(bands instanceof Float32Array)||!(out instanceof Uint8Array)||
         !Number.isInteger(count)||count<0||count*4>spheres.length||count>out.length||planes.length!==24||bands.length!==5||
         camera.length!==3||!Array.from(camera).every(v=>Number.isFinite(Math.fround(v))))throw RangeError("culling ABI");
      for(let i=0;i<24;i+=4){
        const norm=Math.hypot(planes[i],planes[i+1],planes[i+2]);
        if(Math.abs(norm-1)>1e-4||!Number.isFinite(norm)||!Number.isFinite(planes[i+3]))throw RangeError("normalized frustum planes required");
      }
      for(let i=0;i<5;i++)if(!Number.isFinite(bands[i])||bands[i]<0||(i>0&&bands[i]<bands[i-1]))throw RangeError("ordered squared LOD bands required");
      if(wasm){
        try{
          const {e,views,cap}=wasm;let total=0;
          views.p.set(planes);views.b.set(bands);
          for(let offset=0;offset<count;offset+=cap){
            const n=Math.min(cap,count-offset);
            views.s.set(spheres.subarray(offset*4,(offset+n)*4));
            const visible=e.classify(n,camera[0],camera[1],camera[2]);
            if(visible<0||visible>n)throw Error("invalid wasm result");
            out.set(views.o.subarray(0,n),offset);total+=visible;
          }
          return total;
        }catch{wasm=null;}
      }
      return classifyJS(spheres,count,planes,bands,camera,out);
    }
  };
}
