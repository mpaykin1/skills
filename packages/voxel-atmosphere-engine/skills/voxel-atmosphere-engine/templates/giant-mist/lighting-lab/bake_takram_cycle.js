import * as T from 'three';
import {SkyMaterial,AtmosphereParameters} from '@takram/three-atmosphere';
const W=512,H=256;const el=Number(new URLSearchParams(location.search).get("elevation")||9)*Math.PI/180;
const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:false,preserveDrawingBuffer:true});
renderer.setSize(W,H,false);renderer.setPixelRatio(1);
const load=(id,w,h,depth=0)=>{
 const raw=atob(document.getElementById(id).textContent.trim()),b=new Uint8Array(raw.length);
 for(let i=0;i<b.length;i++)b[i]=raw.charCodeAt(i);
 if(b.length!==w*h*(depth||1)*8)throw Error('Invalid LUT '+id);
 const a=new Uint16Array(b.buffer),tex=depth?new T.Data3DTexture(a,w,h,depth):new T.DataTexture(a,w,h,T.RGBAFormat,T.HalfFloatType);
 tex.format=T.RGBAFormat;tex.type=T.HalfFloatType;tex.minFilter=tex.magFilter=T.LinearFilter;tex.unpackAlignment=1;tex.needsUpdate=true;return tex;
};
const material=new SkyMaterial({sun:false,moon:false,ground:false,correctAltitude:false,
 transmittanceTexture:load('transmittance',256,64),irradianceTexture:load('irradiance',64,16),
 scatteringTexture:load('scattering',256,128,32),higherOrderScatteringTexture:load('higher_order_scattering',256,128,32),
 sunDirection:new T.Vector3(-.347*Math.cos(el),Math.sin(el),-.938*Math.cos(el)).normalize()});
material.vertexShader=`precision highp float;layout(location=0) in vec3 position;out vec2 vUv;out vec3 vCameraPosition;out vec3 vRayDirection;
void main(){vUv=position.xy*.5+.5;float a=(vUv.x-.5)*6.28318530718;float e=(vUv.y-.5)*3.14159265359;
e=max(e,.002);vCameraPosition=vec3(0.,6360.025,0.);vRayDirection=vec3(sin(a)*cos(e),sin(e),-cos(a)*cos(e));gl_Position=vec4(position.xy,1.,1.);}`;
material.fragmentShader=material.fragmentShader.replace('vec3 rayDirection = normalize(vRayDirection);','float az=(vUv.x-.5)*6.28318530718;float el=max((vUv.y-.5)*3.14159265359,.002);vec3 rayDirection=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));').replace('outputColor.a = 1.0;',`outputColor.rgb=pow(max(vec3(0.),vec3(1.)-exp(-max(outputColor.rgb,vec3(0.))*.7)),vec3(1./2.2));outputColor.a = 1.0;`);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,2,.1,10);
const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material);mesh.frustumCulled=false;scene.add(mesh);
renderer.render(scene,camera);
const gl=renderer.getContext(),pixels=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
let min=255,max=0;for(let i=0;i<pixels.length;i+=4){min=Math.min(min,pixels[i]);max=Math.max(max,pixels[i]);}
if(gl.getError()!==gl.NO_ERROR||max-min<5)throw Error('Sky bake invalid '+min+' '+max);
document.body.dataset.ready='true';console.info('TAKRAM_SKY_BAKED',min,max);
