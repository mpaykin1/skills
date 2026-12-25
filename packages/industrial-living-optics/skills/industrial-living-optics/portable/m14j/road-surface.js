// Original nonperiodic wet/slush optical surface for the existing road ribbon.
// Retain source geometry, vertex colors, original map/bump, route and wheel support.
function m14jAttachRoad(material,prior,audit){
 if(!material?.isMeshStandardMaterial||!material.map||!material.bumpMap||!prior?.onBeforeCompile)throw Error('M14j actual road material required');
 const priorCompile=prior.onBeforeCompile;
 material.onBeforeCompile=shader=>{
  priorCompile.call(material,shader);
  const replace=(text,marker,replacement)=>{if(text.split(marker).length!==2)throw Error('M14j missing unique shader marker '+marker);return text.replace(marker,replacement);};
  shader.vertexShader=replace(shader.vertexShader,'#include <common>','#include <common>\nvarying vec3 vM14jWorld; varying float vM14jU;');
  shader.vertexShader=replace(shader.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\nvM14jWorld=(modelMatrix*vec4(transformed,1.0)).xyz; vM14jU=uv.x;');
  shader.fragmentShader=replace(shader.fragmentShader,'#include <common>',`#include <common>
 varying vec3 vM14jWorld; varying float vM14jU;
 float m14jHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float m14jNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(m14jHash(i),m14jHash(i+vec2(1,0)),f.x),mix(m14jHash(i+vec2(0,1)),m14jHash(i+vec2(1,1)),f.x),f.y);}
 `);
  shader.fragmentShader=replace(shader.fragmentShader,'#include <map_fragment>',`#include <map_fragment>
 vec2 m14jP=vM14jWorld.xz;
 float m14jL=2.*clamp(vM14jU,0.,1.)-1.;
 float m14jWarp=(m14jNoise(vec2(m14jP.y*.78,29.4))-.5)*.085;
 float m14jA=abs(m14jL-m14jWarp);
 float m14jWidth=.105+.047*m14jNoise(vec2(m14jP.y*1.47,13.7));
 float m14jRut=exp(-pow((m14jA-(.34+.028*m14jNoise(vec2(m14jP.y*.93,7.7))))/m14jWidth,2.));
 float m14jEdge=smoothstep(.66+.12*(m14jNoise(m14jP*2.8)-.5),.99,m14jA);
 float m14jWet=m14jRut*(.38+.62*smoothstep(.24,.80,m14jNoise(vec2(m14jL*5.2,m14jP.y*1.15))));
 float m14jLongIce=smoothstep(.49,.82,m14jNoise(vec2(m14jL*14.,m14jP.y*.69)+vec2(9.4,-32.1)))*m14jRut;
 float m14jSediment=smoothstep(.47,.85,m14jNoise(m14jP*8.7+vec2(19.2,-7.5)))*(.35+.65*m14jEdge);
 float m14jFP=max(fwidth(m14jP).x,fwidth(m14jP).y);
 float m14jMedium=1.-smoothstep(.014,.048,m14jFP),m14jFine=1.-smoothstep(.003,.015,m14jFP);
 vec2 m14jQ=mat2(.887,.462,-.462,.887)*m14jP;
 float m14jGrain=(m14jNoise(m14jQ*32.7+11.8)-.5)*m14jMedium;
 float m14jChips=(m14jNoise(m14jQ*101.2-19.1)-.5)*m14jFine;
 float m14jCrack=(1.-smoothstep(.013,.048,abs(m14jNoise(m14jQ*4.8+vec2(8.7,3.1))-.5)))*smoothstep(.5,.82,m14jNoise(m14jQ*1.7))*m14jMedium*(1.-.72*m14jWet);
 float m14jHeight=clamp(-.0027*m14jRut+.0014*m14jEdge+.0025*m14jGrain+.0008*m14jChips-.0012*m14jCrack,-.004,.004);
 vec3 m14jTint=mix(vec3(.98,.99,1.),vec3(.61,.68,.78),m14jWet*.70);
 m14jTint*=mix(vec3(1.),vec3(.75,.61,.48),m14jSediment*.57);
 m14jTint=mix(m14jTint,vec3(1.13,1.16,1.19),m14jEdge*.80+m14jLongIce*.30);
 diffuseColor.rgb*=m14jTint*(1.+m14jGrain*.34+m14jChips*.18-m14jCrack*.32);
 `);
  shader.fragmentShader=replace(shader.fragmentShader,'#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 #ifdef USE_BUMPMAP
 normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(m14jHeight),dFdy(m14jHeight)),faceDirection);
 #endif`);
  // Preserve original rut roughness hook, then give actual ice patches lower physically plausible roughness.
  const old='roughnessFactor=mix(roughnessFactor,0.38,ruts*0.65);';
  shader.fragmentShader=replace(shader.fragmentShader,old,old+`
 roughnessFactor=clamp(mix(roughnessFactor,.25,max(m14jWet*.72,m14jLongIce*.91))+m14jEdge*.12+m14jSediment*.06+m14jGrain*.08,.22,.97);`);
  audit.compiled=(audit.compiled||0)+1;
 };
 material.customProgramCacheKey=()=> 'm14j-continuous-road-native-ruts-v1';
 material.needsUpdate=true;
 return material;
}
if(typeof module!=='undefined'&&module.exports)module.exports={m14jAttachRoad};
