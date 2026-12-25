// M14b fine optical snow grain: continuous nonperiodic metric noise, no texture wrap seams.
// One interpolated safety mask, no extra texture or new physical geometry.
function m14bFineSurface(T,ground,mask){
 const material=ground.material;ground.geometry.setAttribute('m14bMask',new T.Float32BufferAttribute(mask,1));
 material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nattribute float m14bMask; varying float vM14bMask;').replace('#include <begin_vertex>','#include <begin_vertex>\nvM14bMask=m14bMask;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
  varying float vM14bMask;
  float m14bHashGL(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
  float m14bNoiseGL(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(m14bHashGL(i),m14bHashGL(i+vec2(1.0,0.0)),f.x),mix(m14bHashGL(i+vec2(0.0,1.0)),m14bHashGL(i+vec2(1.0)),f.x),f.y);}
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float m14bGrain=0.0;
   #ifdef USE_BUMPMAP
   vec2 snowMetric=vBumpMapUv*vec2(92.0,107.0);
   vec2 q0=mat2(.819,.574,-.574,.819)*snowMetric*17.0+vec2(sin(snowMetric.y*.59),cos(snowMetric.x*.73))*1.3;
   vec2 q1=mat2(.371,.929,-.929,.371)*snowMetric*37.0+vec2(cos(snowMetric.x*.63),sin(snowMetric.y*.47))*2.1+vec2(17.39,63.17);
   vec2 footprint=fwidth(snowMetric);float fp=max(footprint.x,footprint.y);
   float medium=1.0-smoothstep(.025,.085,fp),fine=1.0-smoothstep(.008,.028,fp);
   m14bGrain=(m14bNoiseGL(q0)-.5)*.72*medium+(m14bNoiseGL(q1)-.5)*.64*fine;
   if(vM14bMask>.0001)diffuseColor.rgb*=1.0+vM14bMask*m14bGrain*.48;
   #endif`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   if(vM14bMask>.0001)roughnessFactor=clamp(roughnessFactor+vM14bMask*m14bGrain*.09,.35,1.0);`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   #ifdef USE_BUMPMAP
   vec2 m14bGrad=vec2(dFdx(m14bGrain),dFdy(m14bGrain))*.010;
   if(vM14bMask>.0001)normal=perturbNormalArb(-vViewPosition,normal,m14bGrad*vM14bMask,faceDirection);
   #endif`);
 };
 material.customProgramCacheKey=()=> 'm14b-ground-micro-v2-continuous';material.needsUpdate=true;
}
