// META shared HDR route. Three r185 RenderPass,
// UnrealBloomPass and OutputPass are unmodified MIT upstream imports.
// Grade is a single source-authored tiled 16^3 LUT in OutputPass, after ACES and before display transfer.
import * as T from 'three';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';
const N=16,S=64;
function lut(){
 const a=new Float32Array(S*S*4);
 for(let b=0;b<N;b++)for(let g=0;g<N;g++)for(let r=0;r<N;r++){
  const x=(b%4)*N+r,y=Math.floor(b/4)*N+g,i=(y*S+x)*4;
  const c=[r/15,g/15,b/15],l=c[0]*.2126+c[1]*.7152+c[2]*.0722;
  // Restrained blue-gray lift in shadows, warm highlights without hue clipping.
  const shadow=Math.pow(1-l,2)*.012,hot=l*l*.012;
  a[i]=Math.max(0,Math.min(1,c[0]+hot-shadow*.4));
  a[i+1]=Math.max(0,Math.min(1,c[1]+shadow*.35));
  a[i+2]=Math.max(0,Math.min(1,c[2]+shadow-hot*.5));
  a[i+3]=1;
 }
 // use half float linear filtering, avoid float-linear extension dependency
 const data=new Uint16Array(a.length);for(let i=0;i<a.length;i++)data[i]=T.DataUtils.toHalfFloat(a[i]);
 const t=new T.DataTexture(data,S,S,T.RGBAFormat,T.HalfFloatType);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
}
const GLSL=`
uniform sampler2D metaLUT;
uniform float metaGrade;
vec3 metaSlice(vec3 c,float b){
 vec2 tile=vec2(mod(b,4.),floor(b/4.));
 return texture2D(metaLUT,(tile*16.+c.rg*15.+.5)/64.).rgb;
}
vec3 metaLookup(vec3 c){
 c=clamp(c,0.,1.);
 float b=c.b*15.;
 return mix(metaSlice(c,floor(b)),metaSlice(c,min(15.,floor(b)+1.)),fract(b));
}
`;
export class MetaHDR {
 constructor(renderer,scene,camera){
  this.renderer=renderer;this.scene=scene;this.camera=camera;
  this.enabled=true;this.bloomEnabled=true;this.grade=.8;this.frames=0;this.directFrames=0;
  this.target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType});this.target.texture.name="META.HDR.Scene";
  this.renderPass=new RenderPass(scene,camera);
  this.bloom=new UnrealBloomPass(new T.Vector2(1,1),.34,.28,.8);
  this.output=new OutputPass();
  this.lut=lut();
  this.output.uniforms.metaLUT={value:this.lut};
  this.output.uniforms.metaGrade={value:this.grade};
  const f=this.output.material.fragmentShader;
  if(!f.includes('// color space'))throw Error('OutputShader changed');
  this.output.material.fragmentShader=f.replace('varying vec2 vUv;', 'varying vec2 vUv;'+GLSL)
   .replace('// color space', 'if(metaGrade>0.)gl_FragColor.rgb=mix(gl_FragColor.rgb,metaLookup(gl_FragColor.rgb),metaGrade);\n// color space');
  this.renderPass.renderToScreen=false;this.bloom.renderToScreen=false;this.output.renderToScreen=true;
  this.size=new T.Vector2();this.lastW=0;this.lastH=0;this.lastRatio=0;
 }
 render(){
  const r=this.renderer;
  if(!this.enabled){this.directFrames++;r.render(this.scene,this.camera);return;}
  if(r.getRenderTarget()!==null)throw Error('HDR must run after all planar/refraction targets are restored');
  r.getSize(this.size);const p=r.getPixelRatio();
  if(this.lastRatio!==p||this.lastW!==this.size.x||this.lastH!==this.size.y){
   const w=Math.floor(this.size.x*p),h=Math.floor(this.size.y*p);
   this.target.setSize(w,h);this.bloom.setSize(w,h);
   this.lastRatio=p;this.lastW=this.size.x;this.lastH=this.size.y;
  }
  this.bloom.enabled=this.bloomEnabled;
  this.output.uniforms.metaGrade.value=this.grade;
  const clear=r.autoClear, color=r.getClearColor(new T.Color()),alpha=r.getClearAlpha();
  try{
   this.renderPass.render(r,null,this.target,0,false);
   if(this.bloomEnabled)this.bloom.render(r,null,this.target,0,false);
   this.output.render(r,null,this.target,0,false);
  }finally{r.setRenderTarget(null);r.autoClear=clear;r.setClearColor(color,alpha);}
  this.frames++;
 }
 state(){return{enabled:this.enabled,bloom:this.bloomEnabled,grade:this.grade,frames:this.frames,directFrames:this.directFrames,sceneBuffers:1,sceneTarget:[this.target.width,this.target.height],type:this.target.texture.type,bloomTarget:[this.bloom.renderTargetBright.width,this.bloom.renderTargetBright.height],renderTargetClean:this.renderer.getRenderTarget()===null};}
 dispose(){this.target.dispose();this.renderPass.dispose();this.bloom.dispose();this.output.dispose();this.lut.dispose();}
}
