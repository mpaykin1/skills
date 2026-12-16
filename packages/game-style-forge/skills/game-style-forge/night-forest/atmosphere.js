import * as THREE from 'three';
import VolumeRenderer from './vendor/VolumeRenderer.js';
import { Tree } from '@dgreenheck/ez-tree';

// Keep authentic upstream source unchanged; adapt only the material instance.
// The upstream depth buffer is camera-space z, not distance along a ray.
function replaceExact(source, from, to) {
  if (!source.includes(from)) throw new Error('VolumeRenderer snapshot changed: shader anchor missing');
  return source.replace(from,to);
}
function patchFogMaterial(fog, lantern, power) {
  const m=fog.material;
  let shader=m.fragmentShader;
  shader=replaceExact(shader,'uniform float time;', 'uniform float time;\nuniform vec3 lanternPosition;\nuniform float lanternPower;');
  shader=replaceExact(shader,'// Calculate the ray entry and exit points on the volume',`
    #if USE_VOLUMETRIC_DEPTH_TEST
      float rayCos = max(0.0001, -(viewMatrix * vec4(rayDirection, 0.0)).z);
      tFar = min(tFar, depth / rayCos);
      if (tFar <= max(tNear, 0.0)) discard;
    #endif
    // Calculate the ray entry and exit points on the volume`);
  shader=replaceExact(shader,'stepWeight *= step(currentRayLength + tNear, depth);',
    'stepWeight *= step(currentRayLength + max(tNear, 0.0), depth / rayCos);');
  shader=replaceExact(shader,'vec4 color = vec4(texture(palette, vec2(normalizedValue, 0.5)).rgb, alpha);',`
    vec4 color = vec4(texture(palette, vec2(normalizedValue, 0.5)).rgb, alpha);
    vec3 lampDelta=lanternPosition-position;
    float lampScatter=lanternPower/(0.8+dot(lampDelta,lampDelta));
    color.rgb+=vec3(0.85,0.52,0.19)*lampScatter;`);
  shader=replaceExact(shader,'alphaBlendedColor.a += (1.0 - alphaBlendedColor.a) * color.a;',
    'alphaBlendedColor.a += (1.0 - alphaBlendedColor.a) * color.a;\n        if (alphaBlendedColor.a > 0.985) break;');
  m.uniforms.lanternPosition={value:lantern};
  m.uniforms.lanternPower=power;
  m.fragmentShader=shader;
  m.needsUpdate=true;
}

export function createNightFog(renderer, scene, camera, {
  steps=32, depthScale=1, lantern=new THREE.Vector3(1.66,2.55,-2.8)
}={}) {
  const depth=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
  depth.minFilter=depth.magFilter=THREE.NearestFilter;
  const target=new THREE.WebGLRenderTarget(1,1,{depthBuffer:true,depthTexture:depth});
  const fog=new VolumeRenderer();
  fog.frustumCulled=false;
  const u=fog.uniforms;
  u.volumeOrigin.value.set(-90,-2,-100);
  u.volumeSize.value.set(180,70,170);
  const pixels=new Uint8Array(256*4);
  for(let i=0;i<256;i++){
    const t=i/255;
    pixels.set([Math.round(11+30*t),Math.round(26+44*t),Math.round(39+56*t),255],i*4);
  }
  const palette=new THREE.DataTexture(pixels,256,1);
  palette.minFilter=palette.magFilter=THREE.LinearFilter;
  palette.needsUpdate=true;
  u.palette.value=palette;
  u.minCutoffValue.value=0.001;u.maxCutoffValue.value=1;
  u.extinctionMultiplier.value=0.13;
  u.alphaMultiplier.value=1;
  u.depthTexture.value=depth;u.random.value=.37;
  const power={value:1.7};
  const size=new THREE.Vector2();
  const fallbackFog=new THREE.FogExp2(0x15313c,0.036);
  const originalFog=scene.fog;
  let quality=0,disposed=false,enabled=true;
  function setQuality(n,scale=depthScale){
    if(disposed) return;
    depthScale=THREE.MathUtils.clamp(scale,.5,1);
    n=THREE.MathUtils.clamp(Math.round(n),16,48);
    if(n===quality)return;
    quality=n;
    fog.updateMaterial({customFunction:`
      vec3 p=vec3(x,y,z)+vec3(-90.0,-2.0,-100.0);
      float a=sin(p.x*.16+p.z*.11+t*.19)*sin(p.z*.24-p.x*.07-t*.12);
      float b=sin(p.x*.55+p.z*.19+t*.10)*cos(p.y*.3+p.z*.32-t*.16);
      float mist=exp(-max(p.y,0.0)*.16)*(.34+.16*a+.08*b);
      return clamp(mist+.11,0.005,.95);
    `,useVolumetricDepthTest:true,useExtinctionCoefficient:true,useValueAsExtinctionCoefficient:true,useRandomStart:true,raySteps:n});
    patchFogMaterial(fog,lantern,power);
    fog.material.toneMapped=false;
  }
  setQuality(steps,depthScale);
  scene.add(fog);
  function setEnabled(value){
    enabled=!!value;fog.visible=enabled;
    scene.fog=enabled?originalFog:fallbackFog;
  }
  function capture(t){
    if(disposed||!enabled)return;
    renderer.getDrawingBufferSize(size);
    const w=Math.max(1,Math.round(size.x*depthScale)),h=Math.max(1,Math.round(size.y*depthScale));
    if(target.width!==w||target.height!==h)target.setSize(w,h);
    const previous=renderer.getRenderTarget(),auto=renderer.autoClear;
    fog.visible=false;
    try{
      renderer.setRenderTarget(target);renderer.autoClear=true;renderer.render(scene,camera);
    } finally{
      renderer.setRenderTarget(previous);renderer.autoClear=auto;fog.visible=enabled;
    }
    u.depthTexture.value=target.depthTexture;
    u.time.value=t;power.value=1.65+.16*Math.sin(t*2.7)+.07*Math.sin(t*7.3);
  }
  return {fog,capture,setQuality,setEnabled,lantern,dispose(){
    if(disposed)return;disposed=true;scene.remove(fog);
    scene.fog=originalFog;
    fog.geometry.dispose();fog.material.dispose();palette.dispose();target.dispose();
  }};
}

export function createSeededTree(scene,seed,position,scale=1,{lod=true}={}){
  const tree=new Tree();
  tree.loadPreset('Ash Medium');tree.options.seed=seed;
  if(lod&&typeof tree.generateLODs==='function'){
    tree.generateLODs([
      {distance:0,detail:{}},
      {distance:24,hysteresis:.1,detail:{sectionStride:2,segmentFactor:.7,leafStride:2,leafScale:1.3,billboard:'single'}},
      {distance:55,hysteresis:.1,detail:{sectionStride:3,segmentFactor:.5,leafStride:3,leafScale:1.5,billboard:'single'}}
    ]);
  } else tree.generate();
  tree.position.copy(position);tree.scale.setScalar(scale);scene.add(tree);
  return tree;
}
export function updateNightTrees(trees,time){
  for(const tree of trees) if(typeof tree.update==='function')tree.update(time);
}
