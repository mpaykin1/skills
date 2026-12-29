// META original bounded sparks; uses MIT Three.js GPUComputationRenderer r185.
// State texture RGBA32F: xyz in emitter-local metres, w integer tick age.
// A single compute pass per fixed simulation tick; drawing never mutates state.
import * as THREE from 'three';
import { GPUComputationRenderer } from 'three/examples/jsm/misc/GPUComputationRenderer.js';
const WIDTH=8, COUNT=WIDTH*WIDTH, DT=1/60;
const common=`
float indexOf(){return floor(gl_FragCoord.x)+floor(gl_FragCoord.y)*resolution.x;}
float life(float i){return 30.+mod(i*17.,49.);}
vec3 launch(float i){
  return vec3((mod(i*37.,101.)-50.)*.023, .8+mod(i*19.,89.)*.021, (mod(i*43.,97.)-48.)*.024);
}`;
const computeShader=`
${common}
void main(){
 vec2 uv=gl_FragCoord.xy/resolution.xy;
 vec4 p=texture2D(textureSpark,uv);
 float i=indexOf(), next=p.w+1., maxAge=life(i);
 if(next<=0.||next>=maxAge){gl_FragColor=vec4(0.,0.,0.,next<=0.?next:0.);return;}
 vec3 v=launch(i);
 p.xyz+=v*(1./60.)+vec3(0.,-3.6*(p.w+.5)/3600.,0.);
 gl_FragColor=vec4(p.xyz,next);
}`;
export function createMetaSparks(renderer,parent){
 const gpu=new GPUComputationRenderer(WIDTH,WIDTH,renderer), initial=gpu.createTexture(), arr=initial.image.data;
 for(let i=0;i<COUNT;i++)arr[i*4+3]=-1-(i%55);
 const variable=gpu.addVariable('textureSpark',computeShader,initial);
 gpu.setVariableDependencies(variable,[variable]);
 const error=gpu.init();
 if(error){gpu.dispose();return {supported:false,error,enabled:false,step(){},reset(){},state(){return {supported:false,error};}};}
 const positions=new Float32Array(COUNT*3), uv=new Float32Array(COUNT*2);
 for(let i=0;i<COUNT;i++){uv[2*i]=(i%WIDTH+.5)/WIDTH;uv[2*i+1]=(Math.floor(i/WIDTH)+.5)/WIDTH;}
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
 geometry.setAttribute('sparkUV',new THREE.BufferAttribute(uv,2));
 const mat=new THREE.ShaderMaterial({
 uniforms:{uSpark:{value:null},uPixel:{value:renderer.getPixelRatio()}},
 vertexShader:`uniform sampler2D uSpark;uniform float uPixel; attribute vec2 sparkUV; varying float alpha; varying float heat;
 void main(){vec4 s=texture2D(uSpark,sparkUV);float index=floor(sparkUV.x*8.)+floor(sparkUV.y*8.)*8.;float life=30.+mod(index*17.,49.);alpha=step(0.,s.w)*clamp(1.-s.w/life,0.,1.);heat=alpha;vec4 mv=modelViewMatrix*vec4(s.xyz,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(25.*uPixel/max(1.,-mv.z),1.,5.)*step(.001,alpha);}`,
 fragmentShader:`varying float alpha;varying float heat;void main(){vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);float a=(1.-smoothstep(.08,1.,d))*alpha*.55;if(a<.01)discard;gl_FragColor=vec4(mix(vec3(2.0,.17,.03),vec3(3.4,1.6,.35),heat),a);}`,
 transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false
 });
 const points=new THREE.Points(geometry,mat);points.position.set(0,4.32,7.9);points.frustumCulled=false;points.visible=false;parent.add(points);
 let ticks=0,acc=0,last=null;const api={supported:true,enabled:true,manual:false,
  reset(){gpu.renderTexture(initial,gpu.getCurrentRenderTarget(variable));gpu.renderTexture(initial,gpu.getAlternateRenderTarget(variable));ticks=0;acc=0;last=null;mat.uniforms.uSpark.value=gpu.getCurrentRenderTarget(variable).texture;},
  advance(n){if(!Number.isInteger(n)||n<0||n>600)throw Error('invalid spark tick count');for(let i=0;i<n;i++){gpu.compute();ticks++;}mat.uniforms.uSpark.value=gpu.getCurrentRenderTarget(variable).texture;},
  step(t){points.visible=api.enabled;mat.uniforms.uPixel.value=renderer.getPixelRatio();if(api.manual)return;if(!api.enabled){last=t;acc=0;return;}if(last===null){last=t;return;}acc+=Math.min(.1,Math.max(0,t-last));last=t;const n=Math.floor((acc+1e-9)/DT);if(n){acc-=n*DT;api.advance(n);}},
  read(){const result=new Float32Array(COUNT*4);renderer.readRenderTargetPixels(gpu.getCurrentRenderTarget(variable),0,0,WIDTH,WIDTH,result);return Array.from(result);}, // audit only
  state(){return {supported:true,ticks,count:COUNT,visible:points.visible,index:gpu.currentTextureIndex};},
  dispose(){parent.remove(points);geometry.dispose();mat.dispose();gpu.dispose();}
 };api.reset();return api;
}
