// META shared cloud-light atlas, derived from MIT Tideline cloudMass.
// Uses one world-space, linear transmittance texture for water, floor, and
// direct directional PBR lighting rather than repeating a cloud raymarch.
import * as THREE from 'three';
export const RESOLUTION=128, EXTENT=4096;
export const shadowGLSL=`
uniform sampler2D uMetaCloudMap;
uniform float uMetaCloudEnabled;
uniform float uMetaCloudExtent;
float metaCloudT(vec3 p) {
  if (uMetaCloudEnabled < .5) return 1.;
  vec2 uv=p.xz/uMetaCloudExtent + .5;
  vec2 q=abs(uv-.5);
  float inside=1.-smoothstep(.45,.5,max(q.x,q.y));
  return mix(1.,texture2D(uMetaCloudMap,clamp(uv,vec2(.004),vec2(.996))).r,inside);
}
`;
export class CloudOptics {
  constructor(sourceMassGLSL) {
    this.resolution=RESOLUTION;this.updates=0;this.last=null;
    this.target=new THREE.WebGLRenderTarget(RESOLUTION,RESOLUTION,{depthBuffer:false,stencilBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,type:THREE.UnsignedByteType});
    this.target.texture.colorSpace=THREE.NoColorSpace;
    this.uniforms={uMetaCloudMap:{value:this.target.texture},uMetaCloudEnabled:{value:1},uMetaCloudExtent:{value:EXTENT}};
    this.scopes={water:{value:1},floor:{value:1},pbr:{value:1}};
    this.gpu={uCloudScale:{value:1.2},uCover:{value:0},uTime:{value:0},uSun:{value:new THREE.Vector3(0,1,0)}};
    this.mat=new THREE.ShaderMaterial({uniforms:this.gpu,depthTest:false,depthWrite:false,toneMapped:false,
      vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:`varying vec2 vUv;uniform float uCloudScale,uCover,uTime;uniform vec3 uSun;
      ${sourceMassGLSL}
      void main(){
        vec2 p=(vUv-.5)*${EXTENT.toFixed(1)};
        float y=max(uSun.y,.10);
        float covLo=1.-clamp(uCover,0.,1.)*.88;
        vec2 drift=vec2(1.,.35)*uTime*4.5;
        float optical=0.;
        for(int i=0;i<3;i++){
          float h=900.+float(i)*300.;
          vec2 hit=p+uSun.xz*(h/y);
          optical+=cloudMass(vec3(hit.x,h,hit.y),drift,covLo);
        }
        float t=exp(-optical*.94/max(y,.35));
        t=mix(1.,max(t,.20),smoothstep(.05,.18,uSun.y)*smoothstep(.02,.12,uCover));
        gl_FragColor=vec4(vec3(t),1.);
      }`});
    this.scene=new THREE.Scene();this.camera=new THREE.Camera();
    this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),this.mat);this.quad.frustumCulled=false;this.scene.add(this.quad);
  }
  set enabled(x){this.uniforms.uMetaCloudEnabled.value=x?1:0;for(const u of Object.values(this.scopes))u.value=x?1:0;}
  setScope(water,floor,pbr){this.uniforms.uMetaCloudEnabled.value=water||floor||pbr?1:0;this.scopes.water.value=water?1:0;this.scopes.floor.value=floor?1:0;this.scopes.pbr.value=pbr?1:0;}
  get enabled(){return !!this.uniforms.uMetaCloudEnabled.value;}
  update(renderer,time,cover,scale,sun,force=false) {
    if(!this.enabled)return false;
    const key=[Math.floor(time*10),cover,scale,sun.x,sun.y,sun.z];
    if(!force&&this.last&&key[0]===this.last[0]&&Math.abs(cover-this.last[1])<.003&&Math.abs(scale-this.last[2])<.003&&Math.abs(sun.x-this.last[3])+Math.abs(sun.y-this.last[4])+Math.abs(sun.z-this.last[5])<.004)return false;
    this.last=key;this.gpu.uTime.value=key[0]/10;this.gpu.uCover.value=cover;this.gpu.uCloudScale.value=scale;this.gpu.uSun.value.copy(sun);
    const old=renderer.getRenderTarget(),vp=renderer.getViewport(new THREE.Vector4()),sc=renderer.getScissor(new THREE.Vector4()),test=renderer.getScissorTest();
    try{renderer.setRenderTarget(this.target);renderer.setScissorTest(false);renderer.render(this.scene,this.camera);}
    finally{renderer.setRenderTarget(old);renderer.setViewport(vp);renderer.setScissor(sc);renderer.setScissorTest(test);}
    this.updates++;return true;
  }
  bind(shaderUniforms,scope){Object.assign(shaderUniforms,this.uniforms);shaderUniforms.uMetaCloudEnabled=this.scopes[scope];}
  bindPBR(material){
    if(!material?.isMeshStandardMaterial||material.userData.metaCloudBound)return false;
    if(material.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile)return false;
    material.userData.metaCloudBound=true;
    material.onBeforeCompile=shader=>{
      this.bind(shader.uniforms,"pbr");
      shader.vertexShader='varying vec3 vMetaCloudWorld;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
        vec4 mcWorld=vec4(transformed,1.);
        #ifdef USE_BATCHING
          mcWorld=batchingMatrix*mcWorld;
        #endif
        #ifdef USE_INSTANCING
          mcWorld=instanceMatrix*mcWorld;
        #endif
        vMetaCloudWorld=(modelMatrix*mcWorld).xyz;`);
      shader.fragmentShader='varying vec3 vMetaCloudWorld;\n'+shadowGLSL+shader.fragmentShader;
      const chunk=THREE.ShaderChunk.lights_fragment_begin;
      const anchor='getDirectionalLightInfo( directionalLight, directLight );';
      if(!chunk.includes(anchor))throw new Error('directional chunk incompatible');
      shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',chunk.replace(anchor,anchor+'\n directLight.color *= metaCloudT(vMetaCloudWorld);'));
    };
    material.customProgramCacheKey=()=> 'META-cloud-optics-r1';
    material.needsUpdate=true;return true;
  }
  read(renderer){const pixels=new Uint8Array(RESOLUTION*RESOLUTION*4);renderer.readRenderTargetPixels(this.target,0,0,RESOLUTION,RESOLUTION,pixels);return pixels;}
  dispose(){this.target.dispose();this.quad.geometry.dispose();this.mat.dispose();}
}
