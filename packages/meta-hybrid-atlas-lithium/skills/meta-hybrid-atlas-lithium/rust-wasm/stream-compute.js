// Original META adapter: conservative broad-phase, exact legacy acceptance.
function createStreamCompute21(scalar64,simd64){
 const stats={mode:'auto',backend:'javascript',available:[],frames:0,compared:0,mismatches:0,selected:0,counts:{javascript:0,scalar:0,simd:0},medianMs:{}};
 const kernels={},samples={javascript:[],scalar:[],simd:[]},cap=225,mask=new Uint8Array(cap),trial=new Uint8Array(cap),objects=new Array(cap);let count=0,locked=false;
 function install(name,data){try{const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0)),e=new WebAssembly.Instance(new WebAssembly.Module(bytes)).exports;if(e.capacity()<cap)throw Error('capacity');const m=e.memory.buffer;kernels[name]={e,s:new Float32Array(m,e.spheres_ptr(),cap*4),p:new Float32Array(m,e.planes_ptr(),24),b:new Float32Array(m,e.bands_ptr(),5),o:new Uint8Array(m,e.output_ptr(),cap)};kernels[name].b.fill(1e20);stats.available.push(name);}catch{}}
 install('scalar',scalar64);install('simd',simd64);
 function legacy(o,E,F,R,k,L,W,H,lens){const x=(o.x+.5)*L-E[0],y=-E[1],z=(o.z+.5)*L-E[2],depth=x*F[0]+y*F[1]+z*F[2],side=Math.abs(x*R[0]+y*R[1]+z*R[2]);return !(depth<-L*1.5||side>Math.max(0,depth)*W/H/lens+L*2.2);}
 function js(E,F,R,k,L,W,H,lens,out){let n=0;for(let i=0;i<count;i++){const v=legacy(objects[i],E,F,R,k,L,W,H,lens);out[i]=v?1:0;n+=v?1:0;}return n;}
 function wasm(name,E,F,R,k,L,W,H,lens,out){const a=kernels[name];if(!a||!Number.isFinite(k)||k<0||k>20||E.some(v=>!Number.isFinite(v)||Math.abs(v)>1e5))return js(E,F,R,k,L,W,H,lens,out);
  try{const eps=.25,near=L*1.5,wide=L*2.2;function plane(j,x,y,z,d){const q=Math.hypot(x,y,z);if(!(q>0))throw Error('plane');a.p.set([x/q,y/q,z/q,d/q+eps],j*4);}
  // Relative centers; broad region contains the entire original piecewise acceptance.
  plane(0,F[0],F[1],F[2],near);for(let j=1;j<=2;j++){const s=j===1?1:-1;plane(j,k*F[0]+s*R[0],k*F[1]+s*R[1],k*F[2]+s*R[2],wide+k*near);}for(let j=3;j<6;j++)a.p.set(a.p.subarray(0,4),j*4);
  for(let i=0;i<count;i++){const o=objects[i],j=i*4;a.s[j]=(o.x+.5)*L-E[0];a.s[j+1]=-E[1];a.s[j+2]=(o.z+.5)*L-E[2];a.s[j+3]=0;}
  a.e.classify(count,0,0,0);let n=0;for(let i=0;i<count;i++){const v=a.o[i]!==255&&legacy(objects[i],E,F,R,k,L,W,H,lens);out[i]=v?1:0;n+=v?1:0;}return n;
  }catch{delete kernels[name];stats.available=stats.available.filter(x=>x!==name);stats.backend='javascript';return js(E,F,R,k,L,W,H,lens,out);}}
 function select(cache,E,F,R,W,H,lens,L){const k=W/H/lens;count=0;for(const o of cache.values()){if(count>=cap)throw Error('stream capacity changed');objects[count++]=o;}stats.frames++;let chosen=stats.mode==='auto'?stats.backend:stats.mode;if(!kernels[chosen])chosen='javascript';let n=0;
  if(!locked&&stats.mode==='auto'&&count>=32&&stats.available.length){const start=performance.now();n=js(E,F,R,k,L,W,H,lens,mask);samples.javascript.push(performance.now()-start);for(const name of stats.available.slice()){const t=performance.now(),m=wasm(name,E,F,R,k,L,W,H,lens,trial);stats.compared+=count;let same=m===n;for(let i=0;i<count&&same;i++)same=mask[i]===trial[i];samples[name].push(performance.now()-t+samples.javascript[samples.javascript.length-1]);if(!same){stats.mismatches++;delete kernels[name];stats.available=stats.available.filter(x=>x!==name);}}
   if(samples.javascript.length>=60){for(const name of ['javascript',...stats.available]){const s=samples[name].slice().sort((a,b)=>a-b);stats.medianMs[name]=s[Math.floor(s.length/2)];}for(const name of stats.available)if(stats.medianMs[name]<stats.medianMs[stats.backend]*.90&&stats.medianMs[name]>0)stats.backend=name;locked=true;}
   chosen='javascript';
  }else if(chosen==='javascript')n=js(E,F,R,k,L,W,H,lens,mask);else {n=wasm(chosen,E,F,R,k,L,W,H,lens,mask); // Exact shadow comparison prevents silent rendering regressions.
   const m=js(E,F,R,k,L,W,H,lens,trial);stats.compared+=count;let same=n===m;for(let i=0;i<count&&same;i++)same=mask[i]===trial[i];if(!same){stats.mismatches++;delete kernels[chosen];stats.available=stats.available.filter(x=>x!==chosen);stats.backend='javascript';mask.set(trial);n=m;chosen='javascript';}}
  stats.selected=n;stats.counts[chosen]++;return {objects,mask,count};
 }
 return {select,mode(name){if(!['auto','javascript',...stats.available].includes(name))return false;stats.mode=name;return true;},stats:()=>JSON.parse(JSON.stringify(stats))};
}
