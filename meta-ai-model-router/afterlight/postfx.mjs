// Dependencies must be supplied from compatible installed packages:
// postprocessing and n8ao. No duplicate renderer or tone mapping.
export function createPostFX({THREE,renderer,scene,camera,postprocessing,N8AOPostPass,width,height,mobile=true}){
 const {EffectComposer,RenderPass,EffectPass,BloomEffect,VignetteEffect,ToneMappingEffect,ToneMappingMode}=postprocessing;
 if(!N8AOPostPass||!EffectComposer)throw new Error('Missing postprocessing dependencies');
 const previousTone=renderer.toneMapping;
 renderer.toneMapping=THREE.NoToneMapping;
 const composer=new EffectComposer(renderer,{frameBufferType:THREE.HalfFloatType,multisampling:0});
 composer.addPass(new RenderPass(scene,camera));
 const ao=new N8AOPostPass(scene,camera,width,height);
 ao.configuration.aoRadius=.55;ao.configuration.intensity=1.6;ao.configuration.distanceFalloff=.7;ao.configuration.halfRes=mobile;ao.configuration.gammaCorrection=false;
 composer.addPass(ao);
 const bloom=new BloomEffect({intensity:.18,luminanceThreshold:1.15,luminanceSmoothing:.35,mipmapBlur:true});
 const vignette=new VignetteEffect({offset:.3,darkness:.35});
 const tone=new ToneMappingEffect({mode:ToneMappingMode.ACES_FILMIC});
 composer.addPass(new EffectPass(camera,bloom,vignette,tone));
 composer.setSize(width,height);
 return {render(dt){composer.render(dt);},resize(w,h){composer.setSize(w,h);},dispose(){composer.dispose();renderer.toneMapping=previousTone;}};
}
