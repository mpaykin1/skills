import * as T from 'three';
import {EffectComposer,RenderPass,EffectPass,ToneMappingEffect,ToneMappingMode} from 'postprocessing';
import {N8AOPostPass} from 'n8ao';
import {GodraysPass} from 'three-good-godrays';
// One composer and the original scene. No duplicate world/renderer.
export function createAtmosphereFX(renderer,scene,camera,sun){
 const original={autoClear:renderer.autoClear,toneMapping:renderer.toneMapping,toneMappingExposure:renderer.toneMappingExposure,outputColorSpace:renderer.outputColorSpace};
 const composer=new EffectComposer(renderer,{frameBufferType:T.HalfFloatType,multisampling:0});
 const beauty=new RenderPass(scene,camera);composer.addPass(beauty);
 const ao=new N8AOPostPass(scene,camera,1,1);
 ao.setQualityMode('Low');
 Object.assign(ao.configuration,{aoRadius:1.1,distanceFalloff:1.5,intensity:.85,halfRes:true,accumulate:false,color:new T.Color(0x132325)});
 composer.addPass(ao);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.BasicShadowMap;
 sun.castShadow=true;sun.shadow.mapSize.set(512,512);
 Object.assign(sun.shadow.camera,{left:-17,right:17,top:17,bottom:-17,near:.5,far:80});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.0003;sun.shadow.normalBias=.03;
 const rays=new GodraysPass(sun,camera,{density:.0012,maxDensity:.045,edgeStrength:1.5,edgeRadius:1,distanceAttenuation:2,color:new T.Color(0x9abdb8),raymarchSteps:24,blur:true,gammaCorrection:false});
 composer.addPass(rays);
 composer.addPass(new EffectPass(camera,new ToneMappingEffect({mode:ToneMappingMode.ACES_FILMIC})));
 let tier=2,disposed=false;
 function setTier(n){tier=n;if(n===0)Object.assign(renderer,original);ao.enabled=n>=1;rays.enabled=n>=2;sun.castShadow=n>=2;renderer.shadowMap.enabled=n>=2;}
 setTier(2);
 return {resize(w,h){composer.setSize(w,h,false);},render(dt){if(disposed||tier===0){renderer.render(scene,camera);return;}const prior={autoClear:renderer.autoClear,toneMapping:renderer.toneMapping,toneMappingExposure:renderer.toneMappingExposure,outputColorSpace:renderer.outputColorSpace};try{composer.render(dt);}finally{Object.assign(renderer,prior);renderer.setRenderTarget(null);}},setTier,get tier(){return tier},dispose(){if(disposed)return;disposed=true;setTier(0);composer.dispose();}};
}
