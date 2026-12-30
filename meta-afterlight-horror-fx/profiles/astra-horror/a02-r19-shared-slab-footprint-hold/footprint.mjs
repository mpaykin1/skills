// Three.js r160 MeshPhysicalMaterial patch. Both textures must originate from the same exact source field.
export function installFootprintNormal(T,materials,high,low){
 if(high?.image?.width!==768||low?.image?.width!==512||high.image.height!==768||low.image.height!==512||high===low)throw Error('footprint source pair');
 const anchor='#include <normal_fragment_maps>',base=T.ShaderChunk.normal_fragment_maps,needle='vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;';
 if(base.split(needle).length!==2||!materials.size)throw Error('footprint Three chunk mismatch');
 const body=base.replace(needle,`vec3 nearN=texture2D(normalMap,vNormalMapUv).xyz;
 vec3 mapN=nearN*2.-1.;
 if(textureSize(normalMap,0).x==768){
 vec2 sdx=dFdx(vNormalMapUv),sdy=dFdy(vNormalMapUv);
 float fieldFootprint=512.*max(length(sdx),length(sdy));
 vec3 farN=texture2D(slabFarNormal,vNormalMapUv).xyz;
 float nearWeight=1.-smoothstep(.75,1.5,fieldFootprint);
 mapN=mix(farN,nearN,nearWeight)*2.-1.;
 }`);
 let binds=0;
 for(const m of materials){
  if(m.normalMap!==high)throw Error('footprint source holder');
  const prev=m.onBeforeCompile,priorKey=m.customProgramCacheKey.bind(m);
  m.onBeforeCompile=function(shader,renderer){
   prev.call(this,shader,renderer);
   if(!shader.uniforms.slabFarNormal){
    if(shader.fragmentShader.split(anchor).length!==2)throw Error('normal map shader anchor');
    shader.uniforms.slabFarNormal={value:low};shader.fragmentShader='uniform sampler2D slabFarNormal;\n'+shader.fragmentShader.replace(anchor,body);binds++;
   }
  };
  m.customProgramCacheKey=function(){return priorKey()+'/source-slab-footprint-live-sampler-v2'};
  m.needsUpdate=true;
 }
 return ()=>({holders:materials.size,shaderInstalls:binds});
}
