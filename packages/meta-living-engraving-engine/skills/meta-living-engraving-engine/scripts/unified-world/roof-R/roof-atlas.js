/* Slate weather shares the exact existing Q atlas; no new textures or copied data.
 * Warm iron-mineral oxidation, pale delaminated laminae, damp darker valleys,
 * irregular narrow vertically flowing marks and restrained moss. */
const rRoofStats={sharedTextureCount:1,newTextureBytes:0,buildings:{},materialKinds:0};
function RRoofMaterial(mat,kind){
 const prev=mat.onBeforeCompile;mat.onBeforeCompile=shader=>{
  prev(shader);shader.uniforms.qWeatherAtlas={value:qWeatherAtlas};shader.fragmentShader=qAtlasGLSL+'\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec4 rW=qMaterialSample(engravingWorld*vec3(1.08,.91,1.21));float rFlow=qNoise(engravingWorld*vec3(1.9,.54,1.9)+vec3(2.,8.,4.));float rFine=qNoise(engravingWorld*vec3(9.3,1.8,8.7)+vec3(9.,3.,8.));float rWet=smoothstep(.45,.80,.63*rW.g+.37*rFlow);float rPale=smoothstep(.59,.83,.53*rW.r+.47*rFine)*(1.-rWet);float rMoss=smoothstep(.62,.85,.66*rW.a+.34*rFlow)*(1.-.45*rWet);float rOx=smoothstep(.47,.85,.52*rW.r+.48*rFlow)*(1.-rMoss);float rLamina=smoothstep(.67,.84,rFine);
 diffuseColor.rgb*=.82+.34*rW.r;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.43,.49,.65),rWet*.72);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.22,.87,.67),rOx*.45);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,1.02,.52),rMoss*.52);diffuseColor.rgb+=vec3(.033,.030,.026)*rPale;diffuseColor.rgb*=1.-rLamina*.13;`);
 shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor=clamp(roughnessFactor*(1.04+.12*rW.b-.43*rWet),.40,.99);`);
 };mat.customProgramCacheKey=()=> 'unified-violet-original-roof-atlas-R';rRoofStats.materialKinds++;return mat;
}
