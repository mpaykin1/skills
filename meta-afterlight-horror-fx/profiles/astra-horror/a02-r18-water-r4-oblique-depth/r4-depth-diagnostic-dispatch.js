 o.userData.reflectionSource=(name,on)=>{
   if(name==='lamp-depth-split-state')return {mirrorEnabled:!opts.reflectionSources.probe().hidden.includes('lamp'),localEnabled:o.material.uniforms.reflectionLamp.value>.5,depthFilterEnabled:o.material.uniforms.depthFilter.value>.5,metricDepthEnabled:o.material.uniforms.mirrorMetricDepth.value>.5};
   if(name==='lamp-mirror-diagnostic'){opts.reflectionSources.hideSource('lamp',on);o.userData.invalidate();return;}
   if(name==='lamp-local-diagnostic'){o.material.uniforms.reflectionLamp.value=on?1:0;o.userData.invalidate();return;}
   opts.reflectionSources.hideSource(name,on);
   if(name==='lamp')o.material.uniforms.reflectionLamp.value=on?1:0;
   if(name==='moon')o.material.uniforms.reflectionMoon.value=on?1:0;
   o.userData.invalidate();
 };
