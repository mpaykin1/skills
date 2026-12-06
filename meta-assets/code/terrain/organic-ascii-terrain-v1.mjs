// Organic ASCII Terrain v1 — original META GAMES reusable WebGL2 module.
// World units are terrain samples; no per-cell JS objects or per-frame terrain generation.
// Run from HTTP(S). Import createTerrainRenderer(canvas, options) in a module.
// Call render(cameraX, cameraY, zoomCssPixelsPerWorldUnit) from your game loop.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
const F2=(Math.sqrt(3)-1)/2,G2=(3-Math.sqrt(3))/6;
const grad=[1,0,.707,.707,0,1,-.707,.707,-1,0,-.707,-.707,0,-1,.707,-.707];
export function hash2(x,y,seed=1){
  let h=Math.imul(x|0,0x1f123bb5)^Math.imul(y|0,0x5f356495)^seed;
  h=Math.imul(h^(h>>>16),0x45d9f3b);h=Math.imul(h^(h>>>16),0x45d9f3b);
  return (h^(h>>>16))>>>0;
}
function corner(i,j,x,y,s){let t=.5-x*x-y*y;if(t<=0)return 0;const k=(hash2(i,j,s)&7)*2;t*=t;return t*t*(grad[k]*x+grad[k+1]*y)}
export function simplex(x,y,s=1){
  const q=(x+y)*F2,i=Math.floor(x+q),j=Math.floor(y+q),u=(i+j)*G2;
  const a=x-i+u,b=y-j+u,ix=a>b?1:0,iy=1-ix;
  return 70*(corner(i,j,a,b,s)+corner(i+ix,j+iy,a-ix+G2,b-iy+G2,s)+corner(i+1,j+1,a-1+2*G2,b-1+2*G2,s));
}
function fbm(x,y,s){let v=0,a=.57;for(let k=0;k<4;k++){v+=a*simplex(x,y,s+k*7919);const u=x*1.83-y*.81;y=x*.81+y*1.83;x=u;a*=.48}return v}
export function terrainHeight(x,y,seed=2718){
  const u=x/170,v=y/170;
  const wx=u+.92*fbm(u*.69+12,v*.69-7,seed+101),wy=v+.92*fbm(u*.69-23,v*.69+17,seed+211);
  const macro=fbm(wx,wy,seed),ridge=1-Math.abs(simplex(wx*1.7,wy*1.7,seed+19));
  return clamp(macro+.12*ridge*ridge-.12+.035*simplex(x/12,y/12,seed+37),-1,1);
}
// Four-neighbour thermal relaxation. Halo makes independent chunks identical at seams.
// RG: 16-bit signed elevation, B: approximate signed shoreline distance, A: baked light.
export function generateChunk(cx,cy,{seed=2718,size=64,erosion=3}={}){
  if(![64,128].includes(size)||!Number.isInteger(cx)||!Number.isInteger(cy))throw Error("Invalid chunk");
  erosion=clamp(erosion|0,0,6);
  const halo=erosion+2,n=size+2*halo,stride=size+2;
  let a=new Float32Array(n*n),b=new Float32Array(n*n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)a[y*n+x]=terrainHeight(cx*size+x-halo,cy*size+y-halo,seed);
  const flux=d=>Math.sign(d)*Math.max(0,Math.abs(d)-.024)*.15;
  for(let pass=0;pass<erosion;pass++){
    b.set(a);
    for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
      const k=y*n+x,h=a[k];b[k]=h+flux(a[k-1]-h)+flux(a[k+1]-h)+flux(a[k-n]-h)+flux(a[k+n]-h);
    }[a,b]=[b,a];
  }
  const data=new Uint8Array(stride*stride*4);
  for(let y=0;y<stride;y++)for(let x=0;x<stride;x++){
    const k=(y+halo-1)*n+x+halo-1,h=a[k],dx=(a[k+1]-a[k-1])*.5,dy=(a[k+n]-a[k-n])*.5;
    const d=clamp(h/Math.max(.002,Math.hypot(dx,dy)),-32,32);
    const light=clamp((.78+dx*5-dy*7)/Math.sqrt(1+100*(dx*dx+dy*dy)),.35,1);
    const q=Math.round((clamp(h,-1,1)*.5+.5)*65535),i=(y*stride+x)*4;
    data[i]=q>>>8;data[i+1]=q&255;data[i+2]=Math.round((d/64+.5)*255);data[i+3]=Math.round(light*255);
  }
  return {cx,cy,size,data};
}
// Stable placement candidates for host InstancedMesh / sprite batch. Never random per frame.
export function scatterChunk(chunk,seed=2718,spacing=5){
  const {cx,cy,size,data}=chunk,out=[],n=size+2;
  spacing=Math.max(2,spacing|0);
  for(let wy=Math.ceil(cy*size/spacing)*spacing;wy<(cy+1)*size;wy+=spacing)
    for(let wx=Math.ceil(cx*size/spacing)*spacing;wx<(cx+1)*size;wx+=spacing){
      const h=hash2(wx,wy,seed),x=wx+(h%spacing)*.7,y=wy+((h>>>8)%spacing)*.7;
      if(x>=(cx+1)*size||y>=(cy+1)*size)continue;
      const i=((Math.floor(y-cy*size)+1)*n+Math.floor(x-cx*size)+1)*4;
      const d=(data[i+2]/255-.5)*64;if(d<4)continue;
      const altitude=((data[i]*256+data[i+1])/65535)*2-1;
      if((h>>>16)%100<42)out.push({x,y,kind:altitude>.5?"rock":"tree",rotation:(h/4294967296)*6.283,scale:.65+((h>>>24)/255)*.8});
    }
  return out;
}
if(typeof WorkerGlobalScope!=="undefined"&&self instanceof WorkerGlobalScope){
  self.onmessage=({data:m})=>{if(m.type!=="terrain")return;try{
    const c=generateChunk(m.cx,m.cy,m.options);self.postMessage({id:m.id,...c},[c.data.buffer]);
  }catch(e){self.postMessage({id:m.id,error:String(e)})}};
}
const VERT=`#version 300 es
precision highp float;
layout(location=0) in vec3 tile;
uniform vec2 camera,view;
uniform float size;
out vec2 local;flat out int layer;out vec2 world;
void main(){vec2 corners[6]=vec2[6](vec2(0,0),vec2(1,0),vec2(0,1),vec2(0,1),vec2(1,0),vec2(1,1));
local=corners[gl_VertexID]*size;world=tile.xy+local;layer=int(tile.z);
vec2 p=(world-camera)*2./view;gl_Position=vec4(p.x,-p.y,0,1);}
`;
const FRAG=`#version 300 es
precision highp float;precision highp sampler2DArray;
in vec2 local;in vec2 world;flat in int layer;
uniform sampler2DArray maps;uniform sampler2D glyphs;
uniform vec2 camera,view,css;
uniform float time,cell,quality;
out vec4 color;
vec3 readMap(ivec2 p){vec4 s=texelFetch(maps,ivec3(p,layer),0);return vec3((s.r*65280.+s.g*255.)/65535.*2.-1.,(s.b-.5)*64.,s.a);}
vec3 field(vec2 p){vec2 a=p+1.;ivec2 i=ivec2(floor(a));vec2 f=fract(a);
return mix(mix(readMap(i),readMap(i+ivec2(1,0)),f.x),mix(readMap(i+ivec2(0,1)),readMap(i+ivec2(1,1)),f.x),f.y);}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
vec3 m=field(local);float h=m.x,d=m.y,light=m.z;
float aa=max(fwidth(d),.22);float land=smoothstep(-aa,aa,d);
float grain=hash(floor(world*2.));
vec3 deep=vec3(.026,.085,.14),shallow=vec3(.12,.34,.35);
vec3 water=mix(deep,shallow,smoothstep(-25.,0.,d));
float w=sin(world.x*.24+world.y*.35+time*1.25)+sin(world.x*.12-world.y*.42-time*.8);
water+=vec3(.025,.044,.047)*w*(.3+.7*smoothstep(-20.,0.,d));
float foam=exp(-abs(d+1.2+sin(world.x*.28+world.y*.35+time*1.4)*.7)*1.3);
water=mix(water,vec3(.64,.87,.79),foam*.58);
vec3 sand=vec3(.61,.52,.32),grass=mix(vec3(.075,.22,.125),vec3(.26,.36,.18),smoothstep(.05,.4,h));
vec3 earth=mix(sand,grass,smoothstep(1.8,6.,d));
earth=mix(earth,vec3(.37,.39,.36),smoothstep(.42,.67,h));
earth=mix(earth,vec3(.76,.79,.75),smoothstep(.7,.88,h));
float dist=length((world-camera)/view);
float detail=1.-smoothstep(.45,.75,dist);
earth*=light*(.93+grain*.14*detail*quality);
vec3 rgb=mix(water,earth,land);
vec2 cellSize=vec2(cell,cell*1.4);
vec2 grid=world*css/view/cellSize;
float luminance=dot(rgb,vec3(.2126,.7152,.0722));
float variation=hash(floor(grid));
float index=floor(clamp(luminance*1.35+variation*.19,0.,.999)*12.);
vec2 uv=(vec2(index,0.)+fract(grid))/vec2(12.,1.);
float ink=texture(glyphs,uv).r;
rgb*=.78+ink*.47;
color=vec4(clamp(rgb,0.,1.),1.);}
`;
function compile(gl,type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const e=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error(e)}return s}
function program(gl){const p=gl.createProgram(),v=compile(gl,gl.VERTEX_SHADER,VERT),f=compile(gl,gl.FRAGMENT_SHADER,FRAG);gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);gl.deleteShader(v);gl.deleteShader(f);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p}
function glyphAtlas(gl){
  const canvas=document.createElement("canvas");canvas.width=192;canvas.height=24;
  const c=canvas.getContext("2d");c.fillStyle="#000";c.fillRect(0,0,192,24);c.fillStyle="#fff";c.font="20px monospace";c.textAlign="center";c.textBaseline="middle";
  Array.from(" .:-=+*o%#▓█").forEach((g,i)=>c.fillText(g,i*16+8,12));
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;
}
export function createTerrainRenderer(canvas,{seed=2718,size=64,capacity=96,erosion=3,mobile=matchMedia("(pointer: coarse)").matches}={}){
  if(![64,128].includes(size))throw Error("size must be 64 or 128");
  const gl=canvas.getContext("webgl2",{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false});
  if(!gl)throw Error("WebGL2 required");
  capacity=Math.floor(clamp(capacity,16,Math.min(192,gl.getParameter(gl.MAX_ARRAY_TEXTURE_LAYERS))));
  const options={seed,size,erosion},p=program(gl),vao=gl.createVertexArray(),buf=gl.createBuffer();
  const atlas=glyphAtlas(gl),tex=gl.createTexture(),n=size+2;
  gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA8,n,n,capacity);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,capacity*12,gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,12,0);gl.vertexAttribDivisor(0,1);
  gl.useProgram(p);const u={};for(const name of ["camera","view","css","size","maps","glyphs","time","cell","quality"])u[name]=gl.getUniformLocation(p,name);
  gl.uniform1i(u.maps,0);gl.uniform1i(u.glyphs,1);gl.uniform1f(u.size,size);gl.disable(gl.DEPTH_TEST);
  const resident=new Map(),pending=new Set(),ready=new Map(),free=Array.from({length:capacity},(_,i)=>i);
  const instances=new Float32Array(capacity*3);
  let worker=null,busy=0,disposed=false,frame=0,last=0,avg=16.7,level=2,lastAdapt=0,lastSignature="",count=0,previousX=0,previousY=0;
  let wanted=new Set(),queue=[];
  const key=(x,y)=>x+","+y;
  try{worker=new Worker(import.meta.url,{type:"module"});}catch{}
  function accept(id,c){pending.delete(id);busy--;if(!disposed&&wanted.has(id)&&!c.error)ready.set(id,c);pump()}
  if(worker){worker.onmessage=e=>accept(e.data.id,e.data);worker.onerror=()=>{worker.terminate();worker=null;pending.clear();busy=0;};}
  function pump(){
    if(disposed||document.hidden)return;
    while(busy<(worker?2:1)&&queue.length){const item=queue.shift(),id=item.id;
      if(!wanted.has(id)||resident.has(id)||ready.has(id)||pending.has(id))continue;
      pending.add(id);busy++;
      if(worker)worker.postMessage({type:"terrain",id,cx:item.x,cy:item.y,options});
      else setTimeout(()=>{try{accept(id,generateChunk(item.x,item.y,options))}catch(e){accept(id,{error:String(e)})}},0);
    }
  }
  function upload(id,c,visible){
    if(!free.length){
      let victim=null;for(const [k,v] of resident)if(!visible.has(k)&&(!victim||v.stamp<victim[1].stamp))victim=[k,v];
      if(!victim)return false;resident.delete(victim[0]);free.push(victim[1].layer);
    }
    const layer=free.pop();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,layer,n,n,1,gl.RGBA,gl.UNSIGNED_BYTE,c.data);
    resident.set(id,{layer,stamp:frame});return true;
  }
  function render(x,y,zoom=5,now=performance.now()){
    if(disposed||document.hidden||gl.isContextLost()){last=0;return}
    if(!Number.isFinite(x+y+zoom)||zoom<=0)throw Error("Invalid camera");
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    if(last){const dt=now-last;if(dt<250)avg=mix(avg,dt,.06)}last=now;frame++;
    if(now-lastAdapt>1500){if(avg>33&&level>0){level--;lastAdapt=now}else if(avg<19&&level<2){level++;lastAdapt=now}}
    const dpr=Math.min(2,devicePixelRatio||1)*[.65,.82,1][level];
    const bw=Math.max(1,Math.round(w*dpr)),bh=Math.max(1,Math.round(h*dpr));
    if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh}
    // Bound visible tile count to the texture-layer budget, including tile-edge alignment.
    zoom=Math.max(zoom,Math.max(w,h)/(size*Math.max(1,Math.floor(Math.sqrt(capacity))-2)));
    const vw=w/zoom,vh=h/zoom,l=Math.floor((x-vw/2)/size),r=Math.floor((x+vw/2)/size),t=Math.floor((y-vh/2)/size),b=Math.floor((y+vh/2)/size);
    const dx=Math.sign(x-previousX),dy=Math.sign(y-previousY);previousX=x;previousY=y;
    const visible=new Set(),items=[];wanted=new Set();
    for(let j=t-1-(dy<0?1:0);j<=b+1+(dy>0?1:0);j++)for(let i=l-1-(dx<0?1:0);i<=r+1+(dx>0?1:0);i++){
      const id=key(i,j),isVisible=i>=l&&i<=r&&j>=t&&j<=b;
      if(isVisible)visible.add(id);
      const priority=(isVisible?0:10000)+Math.hypot(i+.5-x/size,j+.5-y/size);
      items.push({id,x:i,y:j,priority});
    }
    items.sort((a,b)=>a.priority-b.priority);for(const item of items.slice(0,capacity))wanted.add(item.id);
    for(const id of ready.keys())if(!wanted.has(id))ready.delete(id);
    for(const id of wanted){const c=resident.get(id);if(c)c.stamp=frame}
    // 128 KiB per-frame texture budget, including one-pixel seam halo.
    let budget=131072;
    for(const item of items){const c=ready.get(item.id);if(c&&budget>=c.data.byteLength&&upload(item.id,c,visible)){budget-=c.data.byteLength;ready.delete(item.id)}}
    queue=items.filter(a=>wanted.has(a.id)&&!resident.has(a.id)&&!ready.has(a.id)&&!pending.has(a.id));pump();
    let signature="",k=0;
    for(const item of items)if(visible.has(item.id)&&resident.has(item.id)){
      const a=resident.get(item.id);instances[k++]=item.x*size;instances[k++]=item.y*size;instances[k++]=a.layer;signature+=item.id+":"+a.layer+";";
    }
    gl.viewport(0,0,bw,bh);gl.clearColor(.026,.085,.14,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(p);gl.bindVertexArray(vao);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tex);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,atlas);
    if(signature!==lastSignature){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,instances.subarray(0,k));lastSignature=signature;count=k/3}
    gl.uniform2f(u.camera,x,y);gl.uniform2f(u.view,vw,vh);gl.uniform2f(u.css,w,h);
    gl.uniform1f(u.time,now*.001);gl.uniform1f(u.cell,mobile?3.6:3);gl.uniform1f(u.quality,[.35,.7,1][level]);
    gl.drawArraysInstanced(gl.TRIANGLES,0,6,count);
  }
  return {render,stats:()=>({fpsEstimate:1000/avg,quality:level,resident:resident.size,pending:pending.size,drawCalls:1}),dispose(){
    disposed=true;worker?.terminate();queue=[];ready.clear();resident.clear();pending.clear();
    gl.deleteTexture(tex);gl.deleteTexture(atlas);gl.deleteBuffer(buf);gl.deleteVertexArray(vao);gl.deleteProgram(p);
  }};
}
