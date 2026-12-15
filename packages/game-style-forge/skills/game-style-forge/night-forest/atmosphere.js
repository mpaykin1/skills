import * as THREE from 'three';
import VolumeRenderer from './vendor/VolumeRenderer.js';
import { Tree } from '@dgreenheck/ez-tree';

// Depth is captured from opaque geometry before drawing the transparent fog.
export function createNightFog(renderer, scene, camera, {steps=32}={}) {
  const target=new THREE.WebGLRenderTarget(1,1,{depthBuffer:true,depthTexture:new THREE.DepthTexture(1,1)});
  const fog=new VolumeRenderer();
  fog.frustumCulled=false;
  const u=fog.uniforms;
  u.volumeOrigin.value.set(-90,-2,-100);
  u.volumeSize.value.set(180,70,170);
  const pixels=new Uint8Array(256*4);
  for(let i=0;i<256;i++){
    let t=i/255;
    pixels.set([Math.round(19+42*t),Math.round(40+65*t),Math.round(51+71*t),255],i*4);
  }
  const palette=new THREE.DataTexture(pixels,256,1);
  palette.minFilter=palette.magFilter=THREE.LinearFilter;
  palette.needsUpdate=true;
  u.palette.value=palette;
  u.minCutoffValue.value=0.001; u.maxCutoffValue.value=1;
  u.extinctionMultiplier.value=0.045;
  u.alphaMultiplier.value=0.9;
  fog.updateMaterial({customFunction:`
    vec3 p=vec3(x,y,z)+vec3(-90.0,-2.0,-100.0);
    float a=sin(p.x*.16+p.z*.11+t*.19)*sin(p.z*.24-p.x*.07-t*.12);
    float b=sin(p.x*.55+p.z*.19+t*.10)*cos(p.y*.3+p.z*.32-t*.16);
    float mist=exp(-max(p.y,0.0)*.16)*(.34+.16*a+.08*b);
    return clamp(mist+.07,0.005,.95);
  `,useVolumetricDepthTest:true,useExtinctionCoefficient:true,useValueAsExtinctionCoefficient:true,useRandomStart:true,raySteps:steps});
  u.depthTexture.value=target.depthTexture;u.random.value=.37;
  scene.add(fog);
  const size=new THREE.Vector2();
  function capture(t){
    renderer.getDrawingBufferSize(size);
    if(target.width!==size.x||target.height!==size.y)target.setSize(size.x,size.y);
    const previous=renderer.getRenderTarget();
    const auto=renderer.autoClear;
    fog.visible=false;
    try {renderer.setRenderTarget(target);renderer.autoClear=true;renderer.render(scene,camera);}
    finally {renderer.setRenderTarget(previous);renderer.autoClear=auto;fog.visible=true;}
    u.time.value=t;
  }
  return {fog,capture,dispose(){scene.remove(fog);fog.geometry.dispose();fog.material.dispose();palette.dispose();target.dispose();}};
}

export function createSeededTree(scene,seed,position,scale=1){
  const tree=new Tree();
  tree.loadPreset('Ash Medium');
  tree.options.seed=seed;
  tree.generate();
  tree.position.copy(position);
  tree.scale.setScalar(scale);
  scene.add(tree);
  return tree;
}
