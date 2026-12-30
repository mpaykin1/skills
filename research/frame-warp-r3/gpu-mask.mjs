// WebGL2 conservative invalid-pixel count. RGBA8 packed little-endian uint24, no full CPU readback.
// Exact for all image areas up to 0xffffff. Any alpha below 1 rejects.
export const packCount=n=>{if(!Number.isInteger(n)||n<0||n>0xffffff)throw Error('mask count range');return [n&255,(n>>>8)&255,(n>>>16)&255,255];};
export const unpackCount=q=>q[0]+q[1]*256+q[2]*65536;
export function cpuReduceMask(alpha,w,h){
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||alpha.length!==w*h||w*h>0xffffff)throw Error('invalid mask dimensions');
 let a=Uint32Array.from(alpha,x=>x===255?0:1),steps=[];
 while(w>1||h>1){const W=Math.ceil(w/2),H=Math.ceil(h/2),b=new Uint32Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let j=0;j<2;j++)for(let i=0;i<2;i++)if(x*2+i<w&&y*2+j<h)b[y*W+x]+=a[(y*2+j)*w+x*2+i];a=b;w=W;h=H;steps.push([w,h]);}
 return {count:a[0],levels:steps};
}
const VERT=`#version 300 es
void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.-1.,0.,1.);}
`;
const FRAG=`#version 300 es
precision highp float;precision highp int;uniform highp sampler2D src;uniform ivec2 srcSize;uniform bool firstPass;
layout(location=0) out vec4 result;
uint counter(ivec2 pos){
 if(any(greaterThanEqual(pos,srcSize)))return 0u;
 vec4 q=texelFetch(src,pos,0);
 if(firstPass)return q.a<1.?1u:0u;
 uvec3 b=uvec3(round(q.rgb*255.));
 return b.r|(b.g<<8u)|(b.b<<16u);
}
void main(){ivec2 b=ivec2(gl_FragCoord.xy)*2;
 uint n=counter(b)+counter(b+ivec2(1,0))+counter(b+ivec2(0,1))+counter(b+ivec2(1,1));
 result=vec4(vec3(float(n&255u),float((n>>8u)&255u),float((n>>16u)&255u))/255.,1.);
}`;
export function createGpuMask(gl){
 const shader=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x;};
 const p=gl.createProgram(),vs=shader(gl.VERTEX_SHADER,VERT),fs=shader(gl.FRAGMENT_SHADER,FRAG);gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.deleteShader(vs);gl.deleteShader(fs);
 const u={src:gl.getUniformLocation(p,'src'),size:gl.getUniformLocation(p,'srcSize'),first:gl.getUniformLocation(p,'firstPass')};
 const vao=gl.createVertexArray();let W=0,H=0,alive=true,active=null,slots=[];
 const timerExt=gl.getExtension('EXT_disjoint_timer_query_webgl2');
 function allocate(w,h){
  const a=Math.ceil(w/2),b=Math.ceil(h/2);
  if(a===W&&b===H)return;
  for(const z of slots){gl.deleteTexture(z.tex);gl.deleteFramebuffer(z.fb);}slots=[];W=a;H=b;
  for(let i=0;i<2;i++){const tex=gl.createTexture(),fb=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('GPU mask FBO invalid');slots.push({tex,fb});}
 }
 function discard(h){
  if(!h||h.closed)return;h.closed=true;
  gl.deleteSync(h.fence);gl.deleteBuffer(h.pack);if(h.query)gl.deleteQuery(h.query);if(active===h)active=null;
 }
 function submit(tex,w,h){
  if(!alive||active||gl.isContextLost())throw Error('mask already in flight or context lost');
  if(!tex||w<1||h<1||w*h>0xffffff||!Number.isInteger(w)||!Number.isInteger(h))throw Error('mask dimensions or texture');
  const start=performance.now();allocate(w,h);const allocationCpuMs=performance.now()-start;
  const dither=gl.isEnabled(gl.DITHER);gl.disable(gl.DITHER);gl.disable(gl.SCISSOR_TEST);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.disable(gl.DEPTH_TEST);gl.colorMask(true,true,true,true);gl.useProgram(p);gl.bindVertexArray(vao);gl.activeTexture(gl.TEXTURE0);gl.uniform1i(u.src,0);
  let A=w,B=h,F=true,last=null,count=0,levels=[],query=null;
  // Query only the reduction, and only if no query of this type is already running.
  if(timerExt&&!gl.getQuery(timerExt.TIME_ELAPSED_EXT,gl.CURRENT_QUERY)){query=gl.createQuery();gl.beginQuery(timerExt.TIME_ELAPSED_EXT,query);}
  const reduceStart=performance.now();
  do{
   const x=Math.ceil(A/2),y=Math.ceil(B/2),out=slots[count%2];gl.bindFramebuffer(gl.FRAMEBUFFER,out.fb);gl.viewport(0,0,x,y);gl.bindTexture(gl.TEXTURE_2D,F?tex:last.tex);gl.uniform2i(u.size,A,B);gl.uniform1i(u.first,F?1:0);gl.drawArrays(gl.TRIANGLES,0,3);
   A=x;B=y;last=out;F=false;count++;levels.push([A,B]);
  }while(A>1||B>1);
  if(query)gl.endQuery(timerExt.TIME_ELAPSED_EXT);const reductionSubmitCpuMs=performance.now()-reduceStart;
  const pack=gl.createBuffer();gl.bindBuffer(gl.PIXEL_PACK_BUFFER,pack);gl.bufferData(gl.PIXEL_PACK_BUFFER,4,gl.STREAM_READ);const pk=performance.now();
  // PBO offset, not a typed-array readback; GPU writes precisely 4 bytes.
  gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,0);
  const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();const packFenceSubmitCpuMs=performance.now()-pk;
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);if(dither)gl.enable(gl.DITHER);
  if(!fence||gl.getError()!==gl.NO_ERROR){if(fence)gl.deleteSync(fence);gl.deleteBuffer(pack);if(query)gl.deleteQuery(query);throw Error('mask GPU submission error');}
  active={fence,pack,query,closed:false,pixelCount:w*h,submittedAt:performance.now(),levels,allocationCpuMs,reductionSubmitCpuMs,packFenceSubmitCpuMs,polls:0,waitCallCpuMs:0,readbackBytes:4};return active;
 }
 function poll(h){
  if(!alive||!h||h.closed||h!==active)return {state:'invalid',reason:'stale-mask-handle'};
  if(gl.isContextLost()){discard(h);return {state:'invalid',reason:'context-lost'};}
  const t=performance.now(),s=gl.clientWaitSync(h.fence,0,0);h.polls++;h.waitCallCpuMs+=performance.now()-t;
  if(s===gl.TIMEOUT_EXPIRED)return {state:'pending',polls:h.polls};
  if(s!==gl.ALREADY_SIGNALED&&s!==gl.CONDITION_SATISFIED){discard(h);return {state:'invalid',reason:'fence-wait-failed'};}
  const readStart=performance.now(),b=new Uint8Array(4);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,h.pack);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,b);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);const tinyRetrieveCpuMs=performance.now()-readStart,n=unpackCount(b);
  const timerDisjoint=timerExt?!!gl.getParameter(timerExt.GPU_DISJOINT_EXT):null;let timerAvailable=false,gpuReductionMs=null;
  if(h.query&&!timerDisjoint&&gl.getQueryParameter(h.query,gl.QUERY_RESULT_AVAILABLE)){timerAvailable=true;gpuReductionMs=gl.getQueryParameter(h.query,gl.QUERY_RESULT)/1e6;}
  const timing={levels:h.levels,allocationCpuMs:h.allocationCpuMs,reductionSubmitCpuMs:h.reductionSubmitCpuMs,packFenceSubmitCpuMs:h.packFenceSubmitCpuMs,fenceWallMs:performance.now()-h.submittedAt,polls:h.polls,waitCallCpuMs:h.waitCallCpuMs,tinyRetrieveCpuMs,readbackBytes:4,fullReadbackBytes:0,timerExtension:!!timerExt,timerDisjoint,timerAvailable,gpuReductionMs};
  const good=b[3]===255&&n<=h.pixelCount&&gl.getError()===gl.NO_ERROR;discard(h);return good?{state:'ready',uncertain:n,total:h.pixelCount,timing}:{state:'invalid',reason:'mask-result-format-or-gl'};
 }
 return {submit,poll,discard,dispose(){discard(active);alive=false;for(const z of slots){gl.deleteTexture(z.tex);gl.deleteFramebuffer(z.fb);}gl.deleteVertexArray(vao);gl.deleteProgram(p);},memoryBytes:()=>W*H*4*2};
}
