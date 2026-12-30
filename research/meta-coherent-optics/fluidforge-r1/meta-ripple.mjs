// Licensed source: AlfonsoPrograms/FluidForge MIT
// Shader FFWaveSolverCS.usf at e210d8af5fa526a2b36e848fae939719b897a02a.
// Deterministic WebGL2 adaptation: old velocity as well as old height, ping-pong,
// no read/write race; source mirrored boundaries and cosine disturbance.
// This is a scalar local wave heightfield, not full fluid dynamics or buoyancy.
import * as THREE from 'three';
import {GPUComputationRenderer} from 'three/examples/jsm/misc/GPUComputationRenderer.js';
export const N=128,SIDE=32,DX=SIDE/N,DT=1/64,GRAVITY=9.8,SPEED=2.4,K=(SPEED/DX)**2,DAMP=.995,ORIGIN=[-15,-40];
export function validateConfig({n=N,dt=DT,k=K,damp=DAMP}={}){
 if(!Number.isInteger(n)||n<8||n>512||!(dt>0&&dt<=.016)||!(Number.isFinite(k)&&k>0)||dt*Math.sqrt(k)>=Math.SQRT1_2||!(damp>0&&damp<=1))throw Error('unstable or invalid wave configuration');
 return {n,dt,k,damp,cfl:dt*Math.sqrt(k)};
}
const solver=`
uniform vec4 impulse;uniform float dt,k,damp;uniform sampler2D falloffLUT;
void main(){
 vec2 id=floor(gl_FragCoord.xy),size=resolution.xy;
 vec2 uv=(id+.5)/size;
 // Source boundaries reflect the prior inward neighbour, including corners.
 if(id.x<.5||id.y<.5||id.x>size.x-1.5||id.y>size.y-1.5){
   vec2 sampleId=clamp(id,vec2(1.),size-vec2(2.));vec4 old=texture2D(textureWave,(sampleId+.5)/size);
   gl_FragColor=vec4(old.r,old.g*damp,0.,1.);return;
 }
 vec2 s=1./size;
 vec4 old=texture2D(textureWave,uv);float h=old.r;
 float lap=texture2D(textureWave,uv+vec2(s.x,0.)).r+texture2D(textureWave,uv-vec2(s.x,0.)).r+texture2D(textureWave,uv+vec2(0.,s.y)).r+texture2D(textureWave,uv-vec2(0.,s.y)).r-4.*h;
 float v=(old.g+lap*k*dt)*damp;
 float next=h+v*dt;
 if(impulse.z!=0.&&impulse.w>0.){vec2 dd=id-impulse.xy;float d2=dot(dd,dd);if(d2<=impulse.w*impulse.w)next+=impulse.z*texture2D(falloffLUT,vec2((d2+.5)/145.,(impulse.w+.5)/13.)).r;}
 gl_FragColor=vec4(clamp(next,-5.,5.),v,0.,1.);
}`;
export const rippleGLSL=`
uniform sampler2D uMetaRipples;uniform float uMetaRippleEnabled;uniform vec2 uMetaRippleOrigin;
vec3 metaRipple(vec2 p){
 vec2 g=(p-uMetaRippleOrigin)*4.-.5;
 // Four source samples, with analytic bilinear derivative in world metres.
 if(uMetaRippleEnabled<.5||any(lessThan(g,vec2(0.)))||any(greaterThan(g,vec2(127.))))return vec3(0.);
 vec2 i=floor(g),f=fract(g);vec2 a=(i+.5)/128.,dx=vec2(1./128.,0.),dz=vec2(0.,1./128.);
 float h00=texture2D(uMetaRipples,a).r,h10=texture2D(uMetaRipples,a+dx).r,h01=texture2D(uMetaRipples,a+dz).r,h11=texture2D(uMetaRipples,a+dx+dz).r;
 float h=mix(mix(h00,h10,f.x),mix(h01,h11,f.x),f.y);
 vec2 grad=vec2(mix(h10-h00,h11-h01,f.y),mix(h01-h00,h11-h10,f.x))*4.;
 // Local optical domain taper: avoid a visible rectangular edge. Solver remains reflective.
 vec2 d=min(g,vec2(127.)-g),w=smoothstep(vec2(0.),vec2(7.),d);
 vec2 t=clamp(d/7.,0.,1.),dw=6.*t*(1.-t)/7.*4.;
 dw*=mix(vec2(1.),vec2(-1.),step(vec2(63.5),g));
 grad=grad*w.x*w.y+h*vec2(dw.x*w.y,dw.y*w.x);
 return vec3(h*w.x*w.y,grad);
}`;
export function createMetaRipple(renderer,uniforms){
 validateConfig();
 // A device without float render targets retains the exact original water.
 // No attempt to allocate incomplete float targets.
 if(!renderer.extensions.has('EXT_color_buffer_float'))return {supported:false,error:'EXT_color_buffer_float unavailable; original optics retained',enabled:false,manual:false,reset(){},advance(){},step(){uniforms.uMetaRippleEnabled.value=0;},queueWorld(){return false},state(){return {supported:false,error:'float render targets unavailable'}}};
 const gpu=new GPUComputationRenderer(N,N,renderer),initial=gpu.createTexture();
 const variable=gpu.addVariable('textureWave',solver,initial);gpu.setVariableDependencies(variable,[variable]);
 // Integer radial source cosine: pre-evaluate actual source expression once.
 // Avoid cross-GPU transcendentals and their accumulated velocity error.
 const stamp=new Float32Array(145*13);for(let r=1;r<=12;r++)for(let d2=0;d2<=r*r;d2++){const angle=Math.fround(Math.fround(Math.fround(Math.sqrt(d2))/r)*Math.fround(Math.PI*.5));stamp[r*145+d2]=Math.fround(Math.cos(angle));}
 const falloffLUT=new THREE.DataTexture(stamp,145,13,THREE.RedFormat,THREE.FloatType);falloffLUT.minFilter=falloffLUT.magFilter=THREE.NearestFilter;falloffLUT.generateMipmaps=false;falloffLUT.needsUpdate=true;
 Object.assign(variable.material.uniforms,{dt:{value:DT},k:{value:K},damp:{value:DAMP},impulse:{value:new THREE.Vector4()},falloffLUT:{value:falloffLUT}});
 const error=gpu.init();if(error){falloffLUT.dispose();gpu.dispose();return {supported:false,error,enabled:false,manual:false,reset(){},advance(){},step(){},queueWorld(){return false},state(){return {supported:false,error}}};}
 let ticks=0,acc=0,last=null,queue=[],events=0,dropped=0,rejected=0,lastEvent=null;const trace=[];
 const api={supported:true,enabled:true,manual:false,reset(){gpu.renderTexture(initial,gpu.getCurrentRenderTarget(variable));gpu.renderTexture(initial,gpu.getAlternateRenderTarget(variable));ticks=0;acc=0;last=null;queue=[];events=0;dropped=0;rejected=0;trace.length=0;lastEvent=null;bind();},
  queueCell(x,z,strength,radius,source='manual'){
   if(!Number.isInteger(x)||!Number.isInteger(z)||x<=0||z<=0||x>=N-1||z>=N-1||!Number.isFinite(strength)||Math.abs(strength)>.30||!Number.isInteger(radius)||radius<1||radius>12||queue.length>=32){rejected++;return false;}
   queue.push([x,z,strength,radius,String(source).slice(0,24)]);return true;
  },
  queueWorld(x,z,strength=.16,radius=.65,source='contact'){
   if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(radius))return false;
   return api.queueCell(Math.floor((x-ORIGIN[0])/DX),Math.floor((z-ORIGIN[1])/DX),strength,Math.max(1,Math.round(radius/DX)),source);
  },
  advance(n){if(!Number.isInteger(n)||n<0||n>1024)throw Error('invalid wave tick count');for(let i=0;i<n;i++){
   const e=queue.shift();if(e){variable.material.uniforms.impulse.value.set(e[0],e[1],e[2],e[3]);events++;lastEvent={tick:ticks+1,cell:[e[0],e[1]],strength:e[2],radius:e[3],source:e[4]};if(trace.length>=64)trace.shift();trace.push(lastEvent);}else variable.material.uniforms.impulse.value.set(0,0,0,0);
   gpu.compute();ticks++;
  }bind();},
  step(t){bind();if(api.manual)return;if(!api.enabled){last=t;acc=0;queue=[];return;}if(last===null||(!queue.length&&events===0)){last=t;acc=0;return;}
    const jump=t-last;last=t;if(!Number.isFinite(jump)||jump<0){acc=0;return;}if(jump>.125)dropped+=Math.floor((jump-.125)/DT);acc+=Math.min(.125,jump);const n=Math.floor((acc+1e-9)/DT);if(n){acc-=n*DT;api.advance(n);}},
  // QA only. No production GPU state download.
  read(){let a=new Float32Array(N*N*4);renderer.readRenderTargetPixels(gpu.getCurrentRenderTarget(variable),0,0,N,N,a);return Array.from(a);},
  state(){return {supported:true,ticks,events,dropped,rejected,pending:queue.length,lastEvent,trace:trace.slice(),n:N,dt:DT,k:K,damp:DAMP,cfl:DT*Math.sqrt(K),bytes:N*N*4*4*2,stampLUTBytes:stamp.byteLength,index:gpu.currentTextureIndex,origin:ORIGIN,dx:DX};},
  dispose(){falloffLUT.dispose();gpu.dispose();uniforms.uMetaRippleEnabled.value=0;}
 };
 function bind(){uniforms.uMetaRipples.value=gpu.getCurrentRenderTarget(variable).texture;uniforms.uMetaRippleEnabled.value=api.enabled?1:0;}
 api.reset();return api;
}
