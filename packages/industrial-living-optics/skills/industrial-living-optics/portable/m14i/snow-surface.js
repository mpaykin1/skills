// Original physically motivated powder, crust, ice and grit in a single existing material.
// The field is in world metres; no body-temperature or time input, no new textures.
function m14iAttach(material,audit){
 if(!material?.isMeshStandardMaterial||!material.vertexColors)throw Error('M14i requires the actual bank color material');
 material.onBeforeCompile=shader=>{
  const replace=(text,marker,replacement)=>{if(text.split(marker).length!==2)throw Error('M14i missing unique shader marker '+marker);return text.replace(marker,replacement);};
  shader.vertexShader=replace(shader.vertexShader,'#include <common>','#include <common>\nvarying vec3 vM14iWorld;');
  shader.vertexShader=replace(shader.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\nvM14iWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
  shader.fragmentShader=replace(shader.fragmentShader,'#include <common>',`#include <common>
 varying vec3 vM14iWorld;
 float m14iHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float m14iNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(m14iHash(i),m14iHash(i+vec2(1,0)),f.x),mix(m14iHash(i+vec2(0,1)),m14iHash(i+vec2(1,1)),f.x),f.y);}
 vec3 m14iPerturb(vec3 n,float h,vec3 p,float face){
  vec3 sx=dFdx(p),sy=dFdy(p),r1=cross(sy,n),r2=cross(n,sx);
  float det=dot(sx,r1)*face;
  vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);
  return abs(det)>1e-10?normalize(abs(det)*n-g):n;
 }`);
  shader.fragmentShader=replace(shader.fragmentShader,'#include <map_fragment>',`#include <map_fragment>
 vec2 m14iP=vM14iWorld.xz+vM14iWorld.y*vec2(.71,.43);
 vec2 m14iQ=mat2(.831,.556,-.556,.831)*m14iP;
 vec2 m14iW=vec2(m14iNoise(m14iQ*2.2+17.3),m14iNoise(m14iQ*2.4-31.8))-.5;
 vec2 m14iS=m14iQ+m14iW*.16;
 float m14iCoarse=m14iNoise(m14iS*7.4);
 float m14iIce=smoothstep(.55,.77,.66*m14iCoarse+.34*m14iNoise(m14iS*15.3+9.8));
 float m14iDirty=smoothstep(.60,.84,m14iNoise(m14iS*12.7+vec2(32.1,-14.2)))*(.45+.55*m14iCoarse);
 float m14iFP=max(fwidth(m14iS).x,fwidth(m14iS).y);
 float m14iMed=1.-smoothstep(.013,.040,m14iFP);
 float m14iFine=1.-smoothstep(.003,.014,m14iFP);
 float m14iG=(m14iNoise(m14iS*31.0+vec2(13.7,-7.2))-.5)*m14iMed;
 float m14iCrystal=(m14iNoise(m14iS*115.0+vec2(-73.2,56.9))-.5)*m14iFine;
 float m14iPores=smoothstep(.57,.84,m14iNoise(m14iS*46.0-11.8))*m14iMed;
 float m14iHeight=clamp((m14iCoarse-.5)*.0026+(m14iG*.0034+m14iCrystal*.0011-m14iPores*.0012)*(1.-.78*m14iIce),-.004,.004);
 vec3 m14iTint=mix(vec3(1.08,1.09,1.10),vec3(.79,.87,.96),m14iIce*.85);
 m14iTint*=mix(vec3(1.),vec3(.65,.54,.43),m14iDirty*.74);
 diffuseColor.rgb*=m14iTint*(1.+m14iG*.34+m14iCrystal*.21-m14iPores*.14);
 `);
  shader.fragmentShader=replace(shader.fragmentShader,'#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor=clamp(mix(.94,.40,m14iIce*.94)+m14iG*.09+m14iCrystal*.044+m14iDirty*.055,.37,.98);`);
  shader.fragmentShader=replace(shader.fragmentShader,'#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 normal=m14iPerturb(normal,m14iHeight,-vViewPosition,faceDirection);`);
  audit.compiled=(audit.compiled||0)+1;
 };
 material.customProgramCacheKey=()=> 'm14i-metric-powder-crust-grit-v1';
 material.needsUpdate=true;return material;
}
if(typeof module!=='undefined'&&module.exports)module.exports={m14iAttach};
