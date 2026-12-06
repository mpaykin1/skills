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
float metaHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float metaNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(metaHash(i),metaHash(i+vec2(1,0)),f.x),mix(metaHash(i+vec2(0,1)),metaHash(i+vec2(1,1)),f.x),f.y);}
vec4 metaFour(sampler2D m,vec2 uv,vec2 size){vec2 p=uv*size-.5,i=floor(p),f=fract(p);vec2 a=(i+.5)/size,dx=vec2(1./size.x,0),dy=vec2(0,1./size.y);return mix(mix(texture(m,a),texture(m,a+dx),f.x),mix(texture(m,a+dy),texture(m,a+dx+dy),f.x),f.y);}
vec3 metaTerrain(sampler2D m,vec2 uv,vec2 size,vec2 world,float elevation,float t){vec4 c=metaFour(m,uv,size);float s=c.r+(metaNoise(world*.09)-.5)*.07;float land=smoothstep(.47,.53,s);float foam=(1.-smoothstep(.015,.09,abs(s-.5)))*(.65+.35*sin(t*1.4+world.x*.12+world.y*.09));vec3 water=mix(vec3(.035,.16,.19),vec3(.12,.34,.34),metaNoise(world*.07));vec3 earth=mix(vec3(.16,.23,.12),vec3(.40,.37,.20),smoothstep(.4,.8,c.g));earth=mix(earth,vec3(.43,.35,.24),smoothstep(.88,.96,c.b));earth=mix(earth,vec3(.82,.87,.88),smoothstep(60.,75.,elevation)*c.a);return mix(mix(water,earth,land),vec3(.75,.86,.81),foam*.6);}
`;
export const stableGlyphGLSL=`
uint metaGlyphHash(ivec3 cell,uint seed){uvec3 p=uvec3(cell);uint h=p.x*374761393u ^ p.y*668265263u ^ p.z*2246822519u ^ seed;h=(h^(h>>13u))*1274126177u;return h^(h>>16u);}
uint metaGlyph(vec3 world,float cellSize,uint seed,uint count){return metaGlyphHash(ivec3(floor(world/cellSize)),seed)%max(1u,count);}
`;
export class Quality {
 constructor({mobile=false,minFPS=30,maxDPR=2}={}){this.base=mobile?3.6:3;this.cell=this.base;this.scale=1;this.glow=.5;this.lod=1;this.minFPS=minFPS;this.maxDPR=Math.min(2,maxDPR);this.avg=16.67;this.bad=0;this.good=0;this.revision=0;}
 sample(ms,active=true){if(!Number.isFinite(ms)||ms<=0||ms>250)return;this.avg+=(ms-this.avg)*.08;if(!active){this.bad=this.good=0;return;}let slow=this.avg>1000/this.minFPS,fast=this.avg<19;this.bad=slow?this.bad+ms:0;this.good=fast?this.good+ms:0;if(this.bad>=1200){if(this.cell<this.base*1.5)this.cell=Math.min(this.base*1.5,this.cell+.3);else if(this.glow>.25)this.glow=.25;else if(this.scale>.65)this.scale=Math.max(.65,this.scale-.1);else this.lod=Math.max(.7,this.lod-.05);this.bad=0;this.revision++;}else if(this.good>=5000){if(this.lod<1)this.lod=Math.min(1,this.lod+.05);else if(this.scale<1)this.scale=Math.min(1,this.scale+.1);else if(this.glow<.5)this.glow=.5;else if(this.cell>this.base)this.cell=Math.max(this.base,this.cell-.3);else return;this.good=0;this.revision++;}}
 dpr(device=globalThis.devicePixelRatio||1){return Math.min(this.maxDPR,device)*this.scale;}
}
export class FrameLoop {
 constructor({quality=new Quality(),simulate,render,moving=()=>true,step=1/60,maxSteps=5}={}){this.q=quality;this.simulate=simulate;this.render=render;this.moving=moving;this.step=step;this.maxSteps=maxSteps;this.running=false;this.last=0;this.draw=0;this.acc=0;this.id=0;this.tick=this.tick.bind(this);this.visibility=()=>{cancelAnimationFrame(this.id);this.id=0;this.last=this.draw=this.acc=0;if(this.running&&!document.hidden)this.id=requestAnimationFrame(this.tick);};}
 start(){if(this.running)return;this.running=true;document.addEventListener('visibilitychange',this.visibility);this.visibility();}
 stop(){this.running=false;cancelAnimationFrame(this.id);document.removeEventListener('visibilitychange',this.visibility);this.last=this.draw=this.acc=0;}
 tick(t){if(!this.running||document.hidden)return;let dt=this.last?Math.min(.1,(t-this.last)/1000):0;this.last=t;this.acc+=dt;let n=0;while(this.acc>=this.step&&n<this.maxSteps){this.simulate?.(this.step);this.acc-=this.step;n++;}if(n===this.maxSteps)this.acc=Math.min(this.acc,this.step);let active=this.moving(),interval=active?1000/60:1000/30;if(!this.draw||t-this.draw>=interval-1){if(this.draw)this.q.sample(t-this.draw,active);this.draw=t;this.render?.(this.acc/this.step,this.q,t/1000);}this.id=requestAnimationFrame(this.tick);}
}
export class Pool {constructor(make,reset=()=>{},limit=256){this.make=make;this.reset=reset;this.limit=limit;this.free=[];}take(){return this.free.pop()??this.make();}put(x){this.reset(x);if(this.free.length<this.limit)this.free.push(x);}}
export class ResourceCache {
 constructor(){this.map=new Map();} async acquire(key,load,dispose=x=>x.dispose?.()){let e=this.map.get(key);if(!e){e={refs:0,dispose,value:null};e.promise=Promise.resolve().then(load).then(v=>{e.value=v;if(!e.refs){this.map.delete(key);e.dispose(v);}return v;},err=>{if(this.map.get(key)===e)this.map.delete(key);throw err;});this.map.set(key,e);}e.refs++;return e.promise;}
 release(key){let e=this.map.get(key);if(!e||e.refs===0)return;if(--e.refs===0&&e.value!==null){this.map.delete(key);e.dispose(e.value);}}
}
export class DirtyTexture {
 constructor(gl,width,height,format=gl.RGBA,type=gl.UNSIGNED_BYTE){this.gl=gl;this.width=width;this.height=height;this.format=format;this.type=type;this.texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,this.texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,format,width,height,0,format,type,null);}
 update(x,y,w,h,data){if(x<0||y<0||x+w>this.width||y+h>this.height)throw RangeError('texture region');const g=this.gl,old=g.getParameter(g.UNPACK_ALIGNMENT),binding=g.getParameter(g.TEXTURE_BINDING_2D);g.bindTexture(g.TEXTURE_2D,this.texture);g.pixelStorei(g.UNPACK_ALIGNMENT,1);try{g.texSubImage2D(g.TEXTURE_2D,0,x,y,w,h,this.format,this.type,data);}finally{g.pixelStorei(g.UNPACK_ALIGNMENT,old);g.bindTexture(g.TEXTURE_2D,binding);}}
 dispose(){this.gl.deleteTexture(this.texture);}
}
export function packRGBA(r,g,b,a,out=new Uint8Array(r.length*4)){for(let i=0;i<r.length;i++){out[i*4]=r[i];out[i*4+1]=g?.[i]??0;out[i*4+2]=b?.[i]??0;out[i*4+3]=a?.[i]??255;}return out;}
export function atlasRGBA(images,width,height,pad=2){let data=new Uint8Array(width*height*4),rects=[],x=pad,y=pad,row=0;for(const im of images){let w=im.width,h=im.height;if(w+2*pad>width||h+2*pad>height)throw RangeError('atlas image');if(x+w+pad>width){x=pad;y+=row;row=0;}if(y+h+pad>height)throw RangeError('atlas full');for(let j=-pad;j<h+pad;j++)for(let i=-pad;i<w+pad;i++){let src=(clamp(j,0,h-1)*w+clamp(i,0,w-1))*4,dst=((y+j)*width+x+i)*4;data.set(im.data.subarray(src,src+4),dst);}rects.push({u:x/width,v:y/height,w:w/width,h:h/height});x+=w+2*pad;row=Math.max(row,h+2*pad);}return {data,rects};}
export function quantizePositions(p){let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(let i=0;i<p.length;i++){let k=i%3;min[k]=Math.min(min[k],p[i]);max[k]=Math.max(max[k],p[i]);}let scale=max.map((x,k)=>(x-min[k])/65535),data=new Uint16Array(p.length);for(let i=0;i<p.length;i++){let k=i%3;data[i]=scale[k]?Math.round((p[i]-min[k])/scale[k]):0;}return {data,min,scale};}
export function decodePositions({data,min,scale},out=new Float32Array(data.length)){for(let i=0;i<data.length;i++)out[i]=min[i%3]+data[i]*scale[i%3];return out;}
export function quantizeUV(uv){if(uv.some(x=>x<0||x>1))throw RangeError('UV outside [0,1]');return Uint16Array.from(uv,x=>Math.round(x*65535));}
export function quantizeNormals(n){return Int16Array.from(n,x=>Math.round(clamp(x,-1,1)*32767));}
export function compactIndices(a){let max=0;for(let x of a)max=Math.max(max,x);return max<65536?new Uint16Array(a):new Uint32Array(a);}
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
// Occlusion only after two completed positive GPU queries; unknown = visible.
export class OcclusionQueries {
 constructor(gl){this.gl=gl;this.items=new Map();}
 visible(key,revision){let e=this.items.get(key);if(!e)return true;const g=this.gl;if(e.pending&&g.getQueryParameter(e.q,g.QUERY_RESULT_AVAILABLE)){let hit=g.getQueryParameter(e.q,g.QUERY_RESULT);e.pending=false;e.zero=e.rev===revision&&!hit?e.zero+1:0;}if(e.rev!==revision)e.zero=0;return e.zero<2;}
 issue(key,revision,drawConservativeProxy){let g=this.gl,e=this.items.get(key);if(!e){e={q:g.createQuery(),pending:false,zero:0,rev:revision};this.items.set(key,e);}if(e.pending)return;if(e.rev!==revision)e.zero=0;const cm=g.getParameter(g.COLOR_WRITEMASK),dm=g.getParameter(g.DEPTH_WRITEMASK);g.colorMask(false,false,false,false);g.depthMask(false);g.beginQuery(g.ANY_SAMPLES_PASSED_CONSERVATIVE,e.q);try{drawConservativeProxy();}finally{g.endQuery(g.ANY_SAMPLES_PASSED_CONSERVATIVE);g.colorMask(...cm);g.depthMask(dm);e.pending=true;e.rev=revision;}}
 delete(key){let e=this.items.get(key);if(e)this.gl.deleteQuery(e.q);this.items.delete(key);}dispose(){for(const k of this.items.keys())this.delete(k);}
}
export class ChunkStream {
 constructor({size=64,radius=2,preload=1,seed=1,concurrency=2,load,attach,dispose}){Object.assign(this,{size,radius,preload,seed,concurrency,load,attach,dispose});this.items=new Map();this.active=0;this.queue=[];this.closed=false;}
 update(x,z,vx=0,vz=0){if(this.closed)return;let ix=Math.floor(x/this.size),iz=Math.floor(z/this.size),px=Math.floor((x+vx*1.5)/this.size),pz=Math.floor((z+vz*1.5)/this.size),r=this.radius+this.preload;px=clamp(px,ix-r,ix+r);pz=clamp(pz,iz-r,iz+r);for(const [k,e] of this.items){if(Math.max(Math.abs(e.x-ix),Math.abs(e.z-iz))>r+1){e.abort.abort();if(e.state==='ready')this.dispose(e.value);this.items.delete(k);}}for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){let cx=ix+dx,cz=iz+dz,k=cx+','+cz;if(!this.items.has(k))this.items.set(k,{k,x:cx,z:cz,state:'queued',abort:new AbortController()});}this.queue.length=0;for(const e of this.items.values())if(e.state==='queued'){e.priority=Math.min(Math.hypot(e.x-ix,e.z-iz),Math.hypot(e.x-px,e.z-pz)+.5);this.queue.push(e);}this.queue.sort((a,b)=>a.priority-b.priority);this.pump();}
 pump(){while(!this.closed&&this.active<this.concurrency&&this.queue.length){let e=this.queue.shift();if(this.items.get(e.k)!==e||e.abort.signal.aborted)continue;e.state='loading';this.active++;Promise.resolve().then(()=>this.load(e.x,e.z,Math.floor(seed2(e.x,e.z,this.seed)*4294967296),e.abort.signal)).then(v=>{if(this.items.get(e.k)!==e||e.abort.signal.aborted){this.dispose(v);return;}try{this.attach(v,e.x,e.z);e.value=v;e.state='ready';}catch(err){this.dispose(v);throw err;}}).catch(()=>{if(this.items.get(e.k)===e)this.items.delete(e.k);}).finally(()=>{this.active--;this.pump();});}}
 close(){this.closed=true;for(const e of this.items.values()){e.abort.abort();if(e.state==='ready')this.dispose(e.value);}this.items.clear();this.queue.length=0;}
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
export function makeFrustum(THREE){let f=new THREE.Frustum(),m=new THREE.Matrix4(),s=new THREE.Sphere();return {update(camera){camera.updateMatrixWorld();m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);f.setFromProjectionMatrix(m);},visible(x,y,z,r){s.center.set(x,y,z);s.radius=r;return f.intersectsSphere(s);}};}
export function makeBillboard(THREE,geometry,atlasMaterial){const mesh=new THREE.Mesh(geometry,atlasMaterial);return {mesh,update(camera,viewCount=8){let a=Math.atan2(camera.position.x-mesh.position.x,camera.position.z-mesh.position.z);mesh.quaternion.copy(camera.quaternion);let view=((Math.round(a/(Math.PI*2)*viewCount)%viewCount)+viewCount)%viewCount;if(atlasMaterial.uniforms?.viewIndex)atlasMaterial.uniforms.viewIndex.value=view;}};}
export function setBakedLighting(material,lightMap,intensity=1){material.lightMap=lightMap;material.lightMapIntensity=intensity;material.needsUpdate=true;return material;}
export function makeLayerTarget(THREE,w,h,scale=1){return new THREE.WebGLRenderTarget(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)),{depthBuffer:true});}
export class FrameLayers {
 constructor({horizon,background,world,glow,compose}){Object.assign(this,{horizon,background,world,glow,compose});this.hc=new LayerCache();this.bc=new LayerCache();this.frame=0;}
 render(ctx){let n=++this.frame;if(this.horizon&&this.hc.needs(ctx.horizonKey,n,Infinity)){this.horizon(ctx);this.hc.commit(ctx.horizonKey,n);}if(this.background&&this.bc.needs(ctx.backgroundKey,n,ctx.backgroundSafe?2:1)){this.background(ctx);this.bc.commit(ctx.backgroundKey,n);}this.world(ctx);this.glow?.(ctx,ctx.quality.glow);this.compose(ctx);}
 invalidate(){this.hc.invalidate();this.bc.invalidate();}
}
// One pending worker message; engine supplies deterministic simulation function and state snapshot.
export class SimulationWorker {
 constructor({stepSource,stepFallback,onState,onError=()=>{}}){this.fallback=stepFallback;this.onState=onState;this.onError=onError;this.busy=false;this.seq=0;this.worker=null;this.last=null;try{let source='const step=('+stepSource+');onmessage=async e=>{let {id,state,dt}=e.data;try{let value=await step(state,dt);if(value && value.transfer && Array.isArray(value.transfer)){postMessage({id,value:value.state},value.transfer);}else postMessage({id,value});}catch(err){postMessage({id,error:String(err)});}}';let url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));try{this.worker=new Worker(url);}finally{URL.revokeObjectURL(url);}this.worker.onmessage=e=>{this.busy=false;if(e.data.id!==this.seq)return;if(e.data.error){this.fail(e.data.error);return;}this.last=null;this.onState(e.data.value);};this.worker.onerror=e=>this.fail(e.message);}catch(e){onError(e);}}
 fail(err){this.worker?.terminate();this.worker=null;this.busy=false;let job=this.last;this.last=null;this.onError(err);if(job)this.onState(this.fallback(job.state,job.dt));}
 submit(state,dt,transfer=[]){if(this.busy)return false;if(!this.worker){this.onState(this.fallback(state,dt));return true;}this.last={state:transfer.length?structuredClone(state):state,dt};this.busy=true;try{this.worker.postMessage({id:++this.seq,state,dt},transfer);}catch(e){this.fail(e);}return true;}
 dispose(){this.worker?.terminate();this.worker=null;this.last=null;this.busy=false;}
}
export class FrameMetrics {constructor(n=600){this.samples=new Float32Array(n);this.i=0;this.count=0;this.pauses=0;}record(ms){this.samples[this.i++%this.samples.length]=ms;this.count=Math.min(this.count+1,this.samples.length);if(ms>50)this.pauses++;}snapshot(){let a=Array.from(this.samples.subarray(0,this.count)).sort((x,y)=>x-y);let mean=a.reduce((s,x)=>s+x,0)/Math.max(1,a.length);return {fps:mean?1000/mean:0,p95:a[Math.max(0,Math.ceil(a.length*.95)-1)]??0,pauses:this.pauses,frames:this.count};}}
// Shared coordination: one quality budget, one resource cache and one spatial index.
export class OptimizationRuntime {
 constructor({THREE,renderer,scene,quality={},chunkSize=64,fog=250}={}){this.quality=new Quality(quality);this.resources=new ResourceCache();this.grid=new SpatialGrid(chunkSize);this.metrics=new FrameMetrics();this.fog=fog;this.renderer=renderer;this.frustum=THREE?makeFrustum(THREE):null;this.batches=THREE&&scene?new ThreeBatches(THREE,scene):null;this.revision=-1;this.width=0;this.height=0;this.objects=new Map();this.opaque=[];this.transparent=[];}
 register(object,bounds,{levels=[],critical=false,near=35,far=100,transparent=false}={}){this.objects.set(object,{bounds,levels,critical,near,far,transparent,lod:0,distance:0,object});this.grid.add(object,bounds);}
 unregister(object){this.grid.remove(object);this.objects.delete(object);}
 move(object,bounds){let e=this.objects.get(object);if(e){e.bounds=bounds;this.grid.add(object,bounds);}}
 collect(camera,{occlusion,sceneRevision}={}){this.opaque.length=this.transparent.length=0;let p=camera.position??camera;this.visible(camera,o=>{let e=this.objects.get(o);if(!e)return;let b=e.bounds;e.distance=distanceToSphere(p.x,p.y,p.z,b);if(e.distance>this.fog||this.frustum&&!this.frustum.visible(b.x,b.y,b.z,b.r))return;if(occlusion&&!e.critical&&sceneRevision!==undefined&&!occlusion.visible(o,sceneRevision))return;e.lod=e.critical?0:chooseLOD(e.distance,e.lod,e.near*this.quality.lod,e.far*this.quality.lod);(e.transparent?this.transparent:this.opaque).push(e);});this.opaque.sort((a,b)=>a.distance-b.distance);this.transparent.sort((a,b)=>b.distance-a.distance);return this;}
 resize(w,h){this.renderer?.setPixelRatio(this.quality.dpr());this.renderer?.setSize(w,h,false);this.width=w;this.height=h;this.revision=this.quality.revision;}
 visible(camera,visit){this.frustum?.update(camera);let p=camera.position??camera;this.grid.visit(p,this.fog,this.frustum?this.frustum.visible:()=>true,visit);}
 frame({camera,width,height,draw,dtMs}){if(this.revision!==this.quality.revision||width!==this.width||height!==this.height)this.resize(width,height);if(dtMs>0)this.metrics.record(dtMs);this.batches?.flush();draw(this.quality,camera);}
 dispose(){this.batches?.dispose();}
}
