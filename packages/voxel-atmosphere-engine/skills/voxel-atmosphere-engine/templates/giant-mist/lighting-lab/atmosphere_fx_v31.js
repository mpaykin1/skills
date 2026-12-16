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
 const base=new T.FramebufferTexture(1,1), enhanced=new T.FramebufferTexture(1,1);
 for(const t of [base,enhanced]){t.minFilter=T.NearestFilter;t.magFilter=T.NearestFilter;t.generateMipmaps=false;}
 const blendScene=new T.Scene(),blendCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const blendMaterial=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{base:{value:base},enhanced:{value:enhanced}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`uniform sampler2D base;uniform sampler2D enhanced;varying vec2 vUv;void main(){vec3 b=texture2D(base,vUv).rgb,e=texture2D(enhanced,vUv).rgb;
 // Remove measured broad colour bias. A bounded residual cannot wash out the reference.
 vec3 corrected=e*vec3(.69,.79,.79);
 vec3 delta=clamp(corrected-b,vec3(-.065),vec3(.035));
 gl_FragColor=vec4(clamp(b+.30*delta,0.,1.),1.);
 }`});
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),blendMaterial);blendScene.add(quad);quad.frustumCulled=false;
 let tier=2,disposed=false;
 function sizeCopies(){const size=renderer.getDrawingBufferSize(new T.Vector2());for(const t of [base,enhanced]){if(t.image.width!==size.x||t.image.height!==size.y){t.dispose();t.image.width=size.x;t.image.height=size.y;t.needsUpdate=true;}}}

 function setTier(n){tier=n;if(n===0)Object.assign(renderer,original);ao.enabled=n>=1;rays.enabled=n>=2;sun.castShadow=n>=2;renderer.shadowMap.enabled=n>=2;}
 setTier(2);
 return {resize(w,h){composer.setSize(w,h,false);sizeCopies();},render(dt){if(disposed||tier===0){renderer.render(scene,camera);return;}const prior={autoClear:renderer.autoClear,toneMapping:renderer.toneMapping,toneMappingExposure:renderer.toneMappingExposure,outputColorSpace:renderer.outputColorSpace};try{
 // Direct original framebuffer first, with shadow state unchanged from original.
 const shadow=renderer.shadowMap.enabled,cast=sun.castShadow;
 renderer.shadowMap.enabled=false;sun.castShadow=false;Object.assign(renderer,original);renderer.setRenderTarget(null);renderer.render(scene,camera);renderer.copyFramebufferToTexture(base);
 renderer.shadowMap.enabled=shadow;sun.castShadow=cast;composer.render(dt);renderer.copyFramebufferToTexture(enhanced);
 renderer.setRenderTarget(null);renderer.render(blendScene,blendCamera);
 }finally{Object.assign(renderer,prior);renderer.setRenderTarget(null);}},setTier,get tier(){return tier},dispose(){if(disposed)return;disposed=true;setTier(0);composer.dispose();base.dispose();enhanced.dispose();quad.geometry.dispose();blendMaterial.dispose();}};
}
