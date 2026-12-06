// META optimization runtime — reusable, engine-neutral + Three.js adapters.
// Original implementation; Three.js and meshoptimizer are optional upstream dependencies.
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function seed2(x,z,seed=0){let h=Math.imul(x|0,374761393)^Math.imul(z|0,668265263)^seed;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}
export function noise2(x,z,s=0){let i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j;u=u*u*(3-2*u);v=v*v*(3-2*v);let a=seed2(i,j,s),b=seed2(i+1,j,s),c=seed2(i,j+1,s),d=seed2(i+1,j+1,s);return (a+(b-a)*u)*(1-v)+(c+(d-c)*u)*v;}
// Continuous coast: multi-scale world-space field, no axis-aligned tile outlines.
export function coastField(x,z,{seed=1,radius=160,scale=0.012}={}){let a=noise2(x*scale,z*scale,seed)-.5,b=noise2(x*scale*3,z*scale*3,seed+1)-.5;return radius-Math.hypot(x,z)+radius*(.5*a+.12*b);}
export function terrainMaterialMap(w,h,originX,originZ,step=1,config={}){const data=new Uint8Array(w*h*4);for(let j=0;j<h;j++)for(let i=0;i<w;i++){let x=originX+i*step,z=originZ+j*step,f=coastField(x,z,config),p=4*(j*w+i);data[p]=Math.round(clamp(.5+f/(4*step),0,1)*255);data[p+1]=Math.round(noise2(x*.04,z*.04,19)*255);data[p+2]=Math.round(noise2(x*.09,z*.09,29)*255);data[p+3]=255;}return data;}
// Sample map texel centres with a one-texel halo across chunk boundaries. RGBA = land, field, path, snow permission.
export const materialGLSL=`
highp float metaHash(highp vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
highp float metaNoise(highp vec2 p){highp vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(metaHash(i),metaHash(i+vec2(1,0)),f.x),mix(metaHash(i+vec2(0,1)),metaHash(i+vec2(1,1)),f.x),f.y);}
vec4 metaFour(sampler2D m,highp vec2 uv,highp vec2 size){highp vec2 p=uv*size-.5,i=floor(p),f=fract(p);highp vec2 a=(i+.5)/size,dx=vec2(1./size.x,0),dy=vec2(0,1./size.y);return mix(mix(texture(m,a),texture(m,a+dx),f.x),mix(texture(m,a+dy),texture(m,a+dx+dy),f.x),f.y);}
mediump vec3 metaTerrain(sampler2D m,highp vec2 uv,highp vec2 size,highp vec2 world,highp float elevation,highp float t){mediump vec4 c=metaFour(m,uv,size);highp float s=c.r+(metaNoise(world*.09)-.5)*.07;float land=smoothstep(.47,.53,s);float foam=(1.-smoothstep(.015,.09,abs(s-.5)))*(.65+.35*sin(t*1.4+world.x*.12+world.y*.09));mediump vec3 water=mix(vec3(.035,.16,.19),vec3(.12,.34,.34),metaNoise(world*.07));mediump vec3 earth=mix(vec3(.16,.23,.12),vec3(.40,.37,.20),smoothstep(.4,.8,c.g));earth=mix(earth,vec3(.43,.35,.24),smoothstep(.88,.96,c.b));earth=mix(earth,vec3(.82,.87,.88),smoothstep(60.,75.,elevation)*c.a);return mix(mix(water,earth,land),vec3(.75,.86,.81),foam*.6);}
`;
export const stableGlyphGLSL=`
highp uint metaGlyphHash(highp ivec3 cell,highp uint seed){highp uvec3 p=uvec3(cell);highp uint h=p.x*374761393u ^ p.y*668265263u ^ p.z*2246822519u ^ seed;h=(h^(h>>13u))*1274126177u;return h^(h>>16u);}
highp uint metaGlyph(highp vec3 world,highp float cellSize,highp uint seed,highp uint count){return metaGlyphHash(ivec3(floor(world/cellSize)),seed)%max(1u,count);}
`;
export class Quality {
 constructor({mobile=false,minFPS=30,maxDPR=2}={}){
  this.base=mobile?3.6:3;
  this.cell=this.base;
  this.scale=1;
  this.glow=.5;
  this.lod=1;
  this.minFPS=minFPS;
  this.maxDPR=Math.min(2,maxDPR);
  this.resetTiming();
  this.revision=0;
 }
 resetTiming(){
  this.avg=1000/60;
  this.bad=0;
  this.good=0;
 }
 sample(ms,active=true){
  if(!active){this.resetTiming();return;}
  if(!Number.isFinite(ms)||ms<=0)return;
  ms=Math.min(ms,250);
  this.avg+=(ms-this.avg)*.08;
  this.bad=this.avg>1000/this.minFPS?this.bad+ms:0;
  this.good=this.avg<19?this.good+ms:0;
  if(this.bad>=1200){
   this.bad=0;
   if(this.cell<this.base*1.5)this.cell=Math.min(this.base*1.5,this.cell+.3);
   else if(this.glow>.25)this.glow=.25;
   else if(this.scale>.65)this.scale=Math.max(.65,this.scale-.1);
   else if(this.lod>.7)this.lod=Math.max(.7,this.lod-.05);
   else return;
   this.revision++;
  }else if(this.good>=5000){
   this.good=0;
   if(this.lod<1)this.lod=Math.min(1,this.lod+.05);
   else if(this.scale<1)this.scale=Math.min(1,this.scale+.1);
   else if(this.glow<.5)this.glow=.5;
   else if(this.cell>this.base)this.cell=Math.max(this.base,this.cell-.3);
   else return;
   this.revision++;
  }
 }
 dpr(device=globalThis.devicePixelRatio||1){return Math.min(this.maxDPR,device)*this.scale;}
}
export class FrameLoop {
 constructor({quality=new Quality(),simulate,render,moving=()=>true,step=1/60,maxSteps=5}={}){
  Object.assign(this,{q:quality,simulate,render,moving,step,maxSteps});
  this.running=false;
  this.id=null;
  this.tick=this.tick.bind(this);
  this.resetTiming();
  this.visibility=()=>{
   this.cancel();
   this.resetTiming();
   if(this.running&&!document.hidden)this.id=requestAnimationFrame(this.tick);
  };
 }
 resetTiming(){
  this.last=this.draw=this.deadline=this.active=null;
  this.acc=0;
  this.q.resetTiming?.();
 }
 cancel(){
  if(this.id!==null)cancelAnimationFrame(this.id);
  this.id=null;
 }
 start(){
  if(this.running)return;
  this.running=true;
  document.addEventListener('visibilitychange',this.visibility);
  this.visibility();
 }
 stop(){
  this.running=false;
  this.cancel();
  document.removeEventListener('visibilitychange',this.visibility);
  this.resetTiming();
 }
 tick(t){
  this.id=null;
  if(!this.running||document.hidden)return;
  // Register first so stop() or a visibility change in a callback can cancel it.
  this.id=requestAnimationFrame(this.tick);
  const dt=this.last===null?0:Math.min(.1,(t-this.last)/1000);
  this.last=t;
  this.acc+=dt;
  let n=0;
  while(this.acc+1e-12>=this.step&&n<this.maxSteps){
   this.acc=Math.max(0,this.acc-this.step);
   n++;
   this.simulate?.(this.step);
   if(this.id===null||this.last!==t)return;
  }
  if(n===this.maxSteps)this.acc=Math.min(this.acc,this.step);
  const active=Boolean(this.moving()),interval=1000/(active?60:30);
  if(this.id===null||this.last!==t)return;
  if(this.active!==active){
   this.q.resetTiming?.();
   this.active=active;
   this.draw=null;
   this.deadline=t;
  }
  // Advance by the target period so refresh rates such as 90 Hz do not fall to 45 FPS.
  if(t+.1>=this.deadline){
   if(this.draw!==null)this.q.sample(t-this.draw,active);
   this.draw=t;
   const periods=Math.max(1,1+Math.floor((t+.1-this.deadline)/interval));
   this.deadline+=periods*interval;
   this.render?.(this.acc/this.step,this.q,t/1000);
  }
 }
}
export class Pool {constructor(make,reset=()=>{},limit=256){this.make=make;this.reset=reset;this.limit=limit;this.free=[];}take(){return this.free.pop()??this.make();}put(x){this.reset(x);if(this.free.length<this.limit)this.free.push(x);}}
export class ResourceCache {
 constructor(){this.map=new Map();}
 async acquire(key,load,dispose=x=>x?.dispose?.()){
  let entry=this.map.get(key);
  if(!entry){
   entry={refs:0,dispose,ready:false,value:undefined};
   entry.promise=Promise.resolve().then(load).then(value=>{
    entry.value=value;
    entry.ready=true;
    if(entry.refs===0){
     this.map.delete(key);
     entry.dispose(value);
    }
    return value;
   },err=>{
    if(this.map.get(key)===entry)this.map.delete(key);
    throw err;
   });
   this.map.set(key,entry);
  }
  entry.refs++;
  return entry.promise;
 }
 release(key){
  const entry=this.map.get(key);
  if(!entry||entry.refs===0||--entry.refs>0||!entry.ready)return;
  this.map.delete(key);
  entry.dispose(entry.value);
 }
}
export class DirtyTexture {
 constructor(gl,width,height,format=gl.RGBA,type=gl.UNSIGNED_BYTE){this.gl=gl;this.width=width;this.height=height;this.format=format;this.type=type;this.texture=gl.createTexture();if(!this.texture)throw Error("texture allocation failed");const binding=gl.getParameter(gl.TEXTURE_BINDING_2D);try{gl.bindTexture(gl.TEXTURE_2D,this.texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,format,width,height,0,format,type,null);}catch(error){gl.deleteTexture(this.texture);throw error;}finally{gl.bindTexture(gl.TEXTURE_2D,binding);}}
 update(x,y,w,h,data){if(!Number.isInteger(x)||!Number.isInteger(y)||!Number.isInteger(w)||!Number.isInteger(h)||x<0||y<0||w<0||h<0||x+w>this.width||y+h>this.height)throw RangeError('texture region');const g=this.gl,old=g.getParameter(g.UNPACK_ALIGNMENT),binding=g.getParameter(g.TEXTURE_BINDING_2D);g.bindTexture(g.TEXTURE_2D,this.texture);g.pixelStorei(g.UNPACK_ALIGNMENT,1);try{g.texSubImage2D(g.TEXTURE_2D,0,x,y,w,h,this.format,this.type,data);}finally{g.pixelStorei(g.UNPACK_ALIGNMENT,old);g.bindTexture(g.TEXTURE_2D,binding);}}
 dispose(){this.gl.deleteTexture(this.texture);}
}
export function packRGBA(r,g,b,a,out=new Uint8Array(r.length*4)){for(let i=0;i<r.length;i++){out[i*4]=r[i];out[i*4+1]=g?.[i]??0;out[i*4+2]=b?.[i]??0;out[i*4+3]=a?.[i]??255;}return out;}
export function atlasRGBA(images,width,height,pad=2){let data=new Uint8Array(width*height*4),rects=[],x=pad,y=pad,row=0;for(const im of images){let w=im.width,h=im.height;if(w+2*pad>width||h+2*pad>height)throw RangeError('atlas image');if(x+w+pad>width){x=pad;y+=row;row=0;}if(y+h+pad>height)throw RangeError('atlas full');for(let j=-pad;j<h+pad;j++)for(let i=-pad;i<w+pad;i++){let src=(clamp(j,0,h-1)*w+clamp(i,0,w-1))*4,dst=((y+j)*width+x+i)*4;data.set(im.data.subarray(src,src+4),dst);}rects.push({u:x/width,v:y/height,w:w/width,h:h/height});x+=w+2*pad;row=Math.max(row,h+2*pad);}return {data,rects};}
export function quantizePositions(p){if(p.length%3||!p.every(Number.isFinite))throw RangeError('positions must contain finite XYZ triples');if(!p.length)return {data:new Uint16Array(0),min:[0,0,0],scale:[0,0,0]};let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<p.length;i++){let k=i%3;min[k]=Math.min(min[k],p[i]);max[k]=Math.max(max[k],p[i]);}let scale=max.map((x,k)=>(x-min[k])/65535),data=new Uint16Array(p.length);for(let i=0;i<p.length;i++){let k=i%3;data[i]=scale[k]?Math.round((p[i]-min[k])/scale[k]):0;}return {data,min,scale};}
export function decodePositions({data,min,scale},out=new Float32Array(data.length)){for(let i=0;i<data.length;i++)out[i]=min[i%3]+data[i]*scale[i%3];return out;}
export function quantizeUV(uv){if(uv.some(x=>!Number.isFinite(x)||x<0||x>1))throw RangeError('UV outside [0,1]');return Uint16Array.from(uv,x=>Math.round(x*65535));}
export function quantizeNormals(n){return Int16Array.from(n,x=>Math.round(clamp(x,-1,1)*32767));}
export function compactIndices(a){let max=0;for(let x of a){if(!Number.isInteger(x)||x<0||x>0xffffffff)throw RangeError('index outside uint32');max=Math.max(max,x);}return max<65536?new Uint16Array(a):new Uint32Array(a);}
// Existing meshoptimizer decoder and KTX2 loader are injected; never fetch assets implicitly.
export function configureGLTF(loader,{meshopt,ktx2,renderer,transcoderPath}={}){if(meshopt)loader.setMeshoptDecoder(meshopt);if(ktx2){if(transcoderPath)ktx2.setTranscoderPath(transcoderPath);ktx2.detectSupport(renderer);loader.setKTX2Loader(ktx2);}return loader;}
export function chooseLOD(distance,previous=0,near=35,far=100,h=.12){if(previous===0)return distance>far*(1+h)?2:distance>near*(1+h)?1:0;if(previous===1)return distance<near*(1-h)?0:distance>far*(1+h)?2:1;return distance<near*(1-h)?0:distance<far*(1-h)?1:2;}
export function distanceToSphere(x,y,z,b){return Math.max(0,Math.hypot(x-b.x,y-b.y,z-b.z)-b.r);}
export class SpatialGrid {
 constructor(size=64){this.size=size;this.cells=new Map();this.large=new Set();this.members=new Map();}
 add(obj,b){this.remove(obj);let s=this.size,ix=Math.floor(b.x/s),iz=Math.floor(b.z/s),key=ix+','+iz;if(b.r>s*.5){this.large.add(obj);this.members.set(obj,null);return;}let c=this.cells.get(key);if(!c){c={x:(ix+.5)*s,z:(iz+.5)*s,items:new Set(),minY:Infinity,maxY:-Infinity};this.cells.set(key,c);}c.items.add(obj);c.minY=Math.min(c.minY,b.y-b.r);c.maxY=Math.max(c.maxY,b.y+b.r);this.members.set(obj,key);}
 remove(obj){if(!this.members.has(obj))return;let k=this.members.get(obj);if(k===null)this.large.delete(obj);else{let c=this.cells.get(k);c.items.delete(obj);if(!c.items.size)this.cells.delete(k);}this.members.delete(obj);}
 visit(camera,fog,visible,fn){let s=this.size;for(const c of this.cells.values()){let y=(c.minY+c.maxY)/2,r=Math.hypot(s,s,(c.maxY-c.minY)/2);if(Math.hypot(camera.x-c.x,camera.y-y,camera.z-c.z)-r<=fog&&visible(c.x,y,c.z,r))for(const o of c.items)fn(o);}for(const o of this.large)fn(o);}
}
// Hide only after two completed zero-sample queries for the same revision.
export class OcclusionQueries {
 constructor(gl){this.gl=gl;this.items=new Map();}
 visible(key,revision){
  const entry=this.items.get(key);
  if(!entry)return true;
  const gl=this.gl;
  if(entry.rev!==revision)entry.zero=0;
  if(entry.pending&&gl.getQueryParameter(entry.query,gl.QUERY_RESULT_AVAILABLE)){
   entry.pending=false;
   const hit=gl.getQueryParameter(entry.query,gl.QUERY_RESULT);
   entry.zero=entry.rev===revision&&entry.valid&&!hit?entry.zero+1:0;
  }
  return entry.zero<2;
 }
 issue(key,revision,drawConservativeProxy){
  const gl=this.gl;
  const target=gl.ANY_SAMPLES_PASSED_CONSERVATIVE;
  if(gl.getQuery(target,gl.CURRENT_QUERY)||
     gl.getQuery(gl.ANY_SAMPLES_PASSED,gl.CURRENT_QUERY))return;
  let entry=this.items.get(key);
  if(!entry){
   const query=gl.createQuery();
   if(!query)return;
   entry={query,pending:false,zero:0,rev:revision,valid:false};
   this.items.set(key,entry);
  }
  if(entry.pending)return;
  if(entry.rev!==revision)entry.zero=0;
  const colorMask=gl.getParameter(gl.COLOR_WRITEMASK);
  const depthMask=gl.getParameter(gl.DEPTH_WRITEMASK);
  gl.colorMask(false,false,false,false);
  gl.depthMask(false);
  gl.beginQuery(target,entry.query);
  entry.rev=revision;
  entry.valid=false;
  try{
   drawConservativeProxy();
   entry.valid=true;
  }finally{
   gl.endQuery(target);
   gl.colorMask(...colorMask);
   gl.depthMask(depthMask);
   entry.pending=true;
  }
 }
 delete(key){
  const entry=this.items.get(key);
  if(entry)this.gl.deleteQuery(entry.query);
  this.items.delete(key);
 }
 dispose(){for(const key of this.items.keys())this.delete(key);}
}
export class ChunkStream {
 constructor({size=64,radius=2,preload=1,seed=1,concurrency=2,load,attach,dispose}){Object.assign(this,{size,radius,preload,seed,concurrency,load,attach,dispose});this.items=new Map();this.active=0;this.queue=[];this.closed=false;}
 update(x,z,vx=0,vz=0){if(this.closed)return;let ix=Math.floor(x/this.size),iz=Math.floor(z/this.size),px=Math.floor((x+vx*1.5)/this.size),pz=Math.floor((z+vz*1.5)/this.size),r=this.radius+this.preload;px=clamp(px,ix-r,ix+r);pz=clamp(pz,iz-r,iz+r);for(const [k,e] of this.items){if(Math.max(Math.abs(e.x-ix),Math.abs(e.z-iz))>r+1){this.items.delete(k);e.abort.abort();if(e.state==='ready')this.dispose(e.value);}}for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){let cx=ix+dx,cz=iz+dz,k=cx+','+cz;if(!this.items.has(k))this.items.set(k,{k,x:cx,z:cz,state:'queued',abort:new AbortController()});}this.queue.length=0;for(const e of this.items.values())if(e.state==='queued'){e.priority=Math.min(Math.hypot(e.x-ix,e.z-iz),Math.hypot(e.x-px,e.z-pz)+.5);this.queue.push(e);}this.queue.sort((a,b)=>a.priority-b.priority);this.pump();}
 pump(){while(!this.closed&&this.active<this.concurrency&&this.queue.length){let e=this.queue.shift();if(this.items.get(e.k)!==e||e.abort.signal.aborted)continue;e.state='loading';this.active++;Promise.resolve().then(()=>this.load(e.x,e.z,Math.floor(seed2(e.x,e.z,this.seed)*4294967296),e.abort.signal)).then(v=>{if(this.items.get(e.k)!==e||e.abort.signal.aborted){this.dispose(v);return;}try{
    this.attach(v,e.x,e.z);
   }catch(err){
    this.dispose(v);
    throw err;
   }
   if(this.items.get(e.k)!==e||e.abort.signal.aborted)this.dispose(v);
   else{e.value=v;e.state='ready';}}).catch(()=>{if(this.items.get(e.k)===e)this.items.delete(e.k);}).finally(()=>{this.active--;this.pump();});}}
 close(){if(this.closed)return;this.closed=true;this.queue.length=0;for(const [key,e] of this.items){this.items.delete(key);e.abort.abort();if(e.state==='ready')this.dispose(e.value);}}
}
export class LayerCache {constructor(){this.key=null;this.frame=-1;this.valid=false;}needs(key,frame,interval=1){return !this.valid||key!==this.key||frame-this.frame>=interval;}commit(key,frame){this.key=key;this.frame=frame;this.valid=true;}invalidate(){this.valid=false;}}
// Three.js is passed in: no duplicated renderer, no hard-coded revision.
export class ThreeBatches {
 constructor(THREE,scene){this.T=THREE;this.scene=scene;this.batches=new Map();}
 create(key,geometry,material,capacity){if(this.batches.has(key))throw Error('duplicate batch');if(material.transparent)throw Error('sort transparent instances separately');let m=new this.T.InstancedMesh(geometry,material,capacity);m.count=0;this.scene.add(m);this.batches.set(key,{m,capacity,dirty:false});return m;}
 set(key,index,matrix){let b=this.batches.get(key);if(index<0||index>=b.capacity)throw RangeError('instance index');b.m.setMatrixAt(index,matrix);b.dirty=true;}
 count(key,n){let b=this.batches.get(key);if(n<0||n>b.capacity)throw RangeError('instance count');if(b.m.count!==n){b.m.count=n;b.dirty=true;}}
 flush(){for(const b of this.batches.values())if(b.dirty){b.m.instanceMatrix.needsUpdate=true;b.m.computeBoundingSphere();b.dirty=false;}}
 dispose(){for(const b of this.batches.values()){this.scene.remove(b.m);b.m.dispose();}this.batches.clear();}
}
export function makeFrustum(THREE){
 const frustum=new THREE.Frustum(),matrix=new THREE.Matrix4(),sphere=new THREE.Sphere();
 return {
  update(camera){
   camera.updateWorldMatrix(true,false);
   matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
   frustum.setFromProjectionMatrix(matrix,camera.coordinateSystem,camera.reversedDepth);
  },
  visible(x,y,z,r){
   sphere.center.set(x,y,z);
   sphere.radius=r;
   return frustum.intersectsSphere(sphere);
  }
 };
}
export function makeBillboard(THREE,geometry,atlasMaterial){
 const mesh=new THREE.Mesh(geometry,atlasMaterial);
 const cameraPosition=new THREE.Vector3(),meshPosition=new THREE.Vector3();
 const cameraRotation=new THREE.Quaternion(),parentRotation=new THREE.Quaternion();
 let view=0;
 mesh.onBeforeRender=(_renderer,_scene,_camera,_geometry,material)=>{
  const uniform=material.uniforms?.viewIndex;
  if(uniform){
   uniform.value=view;
   material.uniformsNeedUpdate=true;
  }
 };
 return {
  mesh,
  update(camera,viewCount=8){
   camera.getWorldPosition(cameraPosition);
   mesh.getWorldPosition(meshPosition);
   camera.getWorldQuaternion(cameraRotation);
   if(mesh.parent){
    mesh.parent.getWorldQuaternion(parentRotation);
    cameraRotation.premultiply(parentRotation.invert());
   }
   mesh.quaternion.copy(cameraRotation);
   const angle=Math.atan2(cameraPosition.x-meshPosition.x,cameraPosition.z-meshPosition.z);
   view=((Math.round(angle/(Math.PI*2)*viewCount)%viewCount)+viewCount)%viewCount;
  }
 };
}
export function setBakedLighting(material,lightMap,intensity=1){material.lightMap=lightMap;material.lightMapIntensity=intensity;material.needsUpdate=true;return material;}
export function makeLayerTarget(THREE,w,h,scale=1){return new THREE.WebGLRenderTarget(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)),{depthBuffer:true});}
export class FrameLayers {
 constructor({horizon,background,world,glow,compose}){Object.assign(this,{horizon,background,world,glow,compose});this.hc=new LayerCache();this.bc=new LayerCache();this.frame=0;}
 render(ctx){let n=++this.frame;if(this.horizon&&this.hc.needs(ctx.horizonKey,n,Infinity)){this.horizon(ctx);this.hc.commit(ctx.horizonKey,n);}if(this.background&&this.bc.needs(ctx.backgroundKey,n,ctx.backgroundSafe?2:1)){this.background(ctx);this.bc.commit(ctx.backgroundKey,n);}this.world(ctx);this.glow?.(ctx,ctx.quality.glow);this.compose(ctx);}
 invalidate(){this.hc.invalidate();this.bc.invalidate();}
}
// One pending worker message; engine supplies deterministic simulation function and state snapshot.
export class SimulationWorker {
 constructor({stepSource,stepFallback,onState,onError=()=>{}}){this.fallback=stepFallback;this.onState=onState;this.onError=onError;this.busy=false;this.seq=0;this.worker=null;this.last=null;this.closed=false;try{let source='const step=('+stepSource+');onmessage=async e=>{let {id,state,dt}=e.data;try{let value=await step(state,dt);if(value && value.transfer && Array.isArray(value.transfer)){postMessage({id,value:value.state},value.transfer);}else postMessage({id,value});}catch(err){postMessage({id,error:String(err)});}}';let url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));try{this.worker=new Worker(url);}finally{URL.revokeObjectURL(url);}const worker=this.worker;worker.onmessage=e=>{if(this.worker!==worker||!this.busy||e.data.id!==this.seq)return;this.busy=false;if(e.data.error){this.fail(e.data.error);return;}this.last=null;this.onState(e.data.value);};worker.onerror=e=>{if(this.worker===worker)this.fail(e.message);};}catch(e){onError(e);}}
 fail(err){this.worker?.terminate();this.worker=null;this.busy=false;let job=this.last;this.last=null;this.onError(err);if(job&&!this.closed)this.onState(this.fallback(job.state,job.dt));}
 submit(state,dt,transfer=[]){if(this.closed||this.busy)return false;if(!this.worker){this.onState(this.fallback(state,dt));return true;}try{this.last={state:structuredClone(state),dt};}catch(error){this.fail(error);if(!this.closed)this.onState(this.fallback(state,dt));return true;}this.busy=true;try{this.worker.postMessage({id:++this.seq,state,dt},transfer);}catch(e){this.fail(e);}return true;}
 dispose(){this.closed=true;this.worker?.terminate();this.worker=null;this.last=null;this.busy=false;}
}
export class FrameMetrics {
 constructor(n=600){
  if(!Number.isInteger(n)||n<1)throw RangeError('frame sample capacity');
  this.samples=new Float64Array(n);
  this.i=0;
  this.count=0;
  this.pauses=0;
 }
 record(ms){
  if(!Number.isFinite(ms)||ms<=0)return;
  if(this.samples[this.i]>50)this.pauses--;
  if(ms>50)this.pauses++;
  this.samples[this.i]=ms;
  this.i=(this.i+1)%this.samples.length;
  this.count=Math.min(this.count+1,this.samples.length);
 }
 snapshot(){
  const values=Array.from(this.samples.subarray(0,this.count)).sort((a,b)=>a-b);
  const elapsed=values.reduce((sum,ms)=>sum+ms,0);
  return {
   fps:elapsed?1000*this.count/elapsed:0,
   p95:values[Math.ceil(this.count*.95)-1]??0,
   pauses:this.pauses,
   frames:this.count
  };
 }
}
const alwaysVisible=()=>true;
// Shared coordination: one quality budget, one resource cache and one spatial index.
export class OptimizationRuntime {
 constructor({THREE,renderer,scene,quality={},chunkSize=64,fog=250}={}){this.quality=new Quality(quality);this.resources=new ResourceCache();this.grid=new SpatialGrid(chunkSize);this.metrics=new FrameMetrics();this.fog=fog;this.renderer=renderer;this.frustum=THREE?makeFrustum(THREE):null;this.batches=THREE&&scene?new ThreeBatches(THREE,scene):null;this.revision=-1;this.pixelRatio=null;this.width=0;this.height=0;this.objects=new Map();this.opaque=[];this.transparent=[];this.cameraPosition=THREE?new THREE.Vector3():null;}
 register(object,bounds,{levels=[],critical=false,near=35,far=100,transparent=false}={}){this.objects.set(object,{bounds,levels,critical,near,far,transparent,lod:0,distance:0,object});this.grid.add(object,bounds);}
 unregister(object){this.grid.remove(object);this.objects.delete(object);}
 move(object,bounds){let e=this.objects.get(object);if(e){e.bounds=bounds;this.grid.add(object,bounds);}}
 collect(camera,{occlusion,sceneRevision}={}){this.opaque.length=this.transparent.length=0;this.visible(camera,(o,p)=>{let e=this.objects.get(o);if(!e)return;let b=e.bounds;e.distance=distanceToSphere(p.x,p.y,p.z,b);if(e.distance>this.fog||this.frustum&&!this.frustum.visible(b.x,b.y,b.z,b.r))return;if(occlusion&&!e.critical&&sceneRevision!==undefined&&!occlusion.visible(o,sceneRevision))return;e.lod=e.critical?0:chooseLOD(e.distance,e.lod,e.near*this.quality.lod,e.far*this.quality.lod);(e.transparent?this.transparent:this.opaque).push(e);});this.opaque.sort((a,b)=>a.distance-b.distance);this.transparent.sort((a,b)=>b.distance-a.distance);return this;}
 resize(w,h){const ratio=this.quality.dpr();if(ratio!==this.pixelRatio)this.renderer?.setPixelRatio(ratio);this.pixelRatio=ratio;this.renderer?.setSize(w,h,false);this.width=w;this.height=h;this.revision=this.quality.revision;}
 visible(camera,visit){
  this.frustum?.update(camera);
  const position=this.cameraPosition
   ?this.cameraPosition.setFromMatrixPosition(camera.matrixWorld)
   :camera.position??camera;
  this.grid.visit(position,this.fog,this.frustum?this.frustum.visible:alwaysVisible,o=>visit(o,position));
 }
 frame({camera,width,height,draw,dtMs}){if(this.pixelRatio!==this.quality.dpr()||width!==this.width||height!==this.height)this.resize(width,height);if(dtMs>0)this.metrics.record(dtMs);this.batches?.flush();draw(this.quality,camera);}
 dispose(){this.batches?.dispose();}
}
