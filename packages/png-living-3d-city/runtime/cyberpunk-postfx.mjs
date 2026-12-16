// Genuine module injection: use the real pinned packages, not lookalike effects.
// Intended pins: three 0.187.0, postprocessing 6.39.6, n8ao 2.1.1.
// No package is installed by this file. Use one shared Three.js instance.
export function createCyberpunkPostFX({THREE,postprocessing,N8AOPostPass,renderer,scene,camera,mobile=true}){
  const {EffectComposer,RenderPass,EffectPass,BloomEffect,VignetteEffect}=postprocessing;
  if(!EffectComposer||!RenderPass||!EffectPass||!BloomEffect||!VignetteEffect||typeof N8AOPostPass!=="function")throw new Error("Actual N8AO and postprocessing modules required");
  const size=renderer.getSize(new THREE.Vector2());
  const composer=new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene,camera));
  const ao=new N8AOPostPass(scene,camera,Math.max(1,size.x),Math.max(1,size.y));
  Object.assign(ao.configuration,{halfRes:mobile,aoRadius:3.0,distanceFalloff:1,intensity:1.15,accumulate:false,aoSamples:mobile?8:16,denoiseSamples:mobile?4:8});
  composer.addPass(ao);
  const bloom=new BloomEffect({intensity:0.85,luminanceThreshold:0.65,luminanceSmoothing:0.25,mipmapBlur:true});
  const vignette=new VignetteEffect({offset:0.24,darkness:0.55});
  composer.addPass(new EffectPass(camera,bloom,vignette));
  return {composer,ao,bloom,vignette,render(dt){composer.render(Math.max(0,Math.min(dt,.1)))},resize(w,h){composer.setSize(Math.max(1,w),Math.max(1,h))},setQuality(mobile){ao.configuration.halfRes=mobile;ao.configuration.aoSamples=mobile?8:16;ao.configuration.denoiseSamples=mobile?4:8},dispose(){composer.dispose()}};
}
