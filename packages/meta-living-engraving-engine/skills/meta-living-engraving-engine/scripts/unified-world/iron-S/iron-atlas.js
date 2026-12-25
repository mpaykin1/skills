/* Original shared procedural metal patina, same exact Q atlas. Metallic specular
 * response remains on exposed steel/brass; rust and green copper salts are dielectric. */
const sIronStats={sharedTextureCount:1,newTextureBytes:0,buildings:{},materialKinds:0};
function SIronMaterial(mat,name){
 const brass=name==='brass',prev=mat.onBeforeCompile;mat.onBeforeCompile=shader=>{
  prev(shader);shader.uniforms.qWeatherAtlas={value:qWeatherAtlas};shader.fragmentShader=qAtlasGLSL+'\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec4 sW=qMaterialSample(engravingWorld*vec3(1.6,1.22,1.4));float sDown=qNoise(engravingWorld*vec3(7.4,1.2,7.4)+vec3(9.,3.,1.));float sFine=qNoise(engravingWorld*vec3(27.0,18.0,26.0)+vec3(3.,17.,2.));float sOx=smoothstep(.38,.72,.61*sW.r+.39*sDown);float sBare=smoothstep(.53,.85,.60*sW.g+.40*sFine)*(1.-sOx);float sPore=smoothstep(.58,.83,.72*sW.b+.28*sFine);float sSalt=smoothstep(.58,.85,.54*sW.a+.46*sDown)*sOx;
 ${brass?`diffuseColor.rgb=mix(diffuseColor.rgb*vec3(1.42,1.18,.67),vec3(.09,.071,.038),sOx*.84);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.23,.13),sSalt*.68);diffuseColor.rgb+=vec3(.15,.10,.045)*sBare;`:`diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.90,.98,1.08),vec3(.23,.069,.026),sOx*.79);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.35,.36,.37),sBare*.67);diffuseColor.rgb*=1.-sSalt*.34;`}diffuseColor.rgb*=1.-sPore*.23;`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n roughnessFactor=clamp(.35+.52*sOx+.14*sPore-.16*sBare,.24,.99);`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>\n metalnessFactor=clamp(${brass?'0.86':'0.78'}*(1.-.87*sOx)+.16*sBare,.08,.98);`);
 };mat.customProgramCacheKey=()=> 'unified-violet-original-iron-brass-S-'+name;sIronStats.materialKinds++;return mat;
}
