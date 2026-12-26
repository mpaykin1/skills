function m14qGlassMaterial(T,kind,env){
 const m=new T.MeshStandardMaterial({color:kind==='glassCold'?0x9bbccf:0xc2c4aa,metalness:.08,roughness:.26,transparent:true,opacity:.28,depthWrite:false,envMap:env,envMapIntensity:.42,side:T.FrontSide});
 m.userData.m14qGlass=true;m.onBeforeCompile=s=>{
 const rep=(a,k,v)=>{if(a.split(k).length!==2)throw Error('M14q glass shader marker '+k);return a.replace(k,v);};
 s.vertexShader=rep(s.vertexShader,'#include <common>','#include <common>\nvarying vec2 vM14qUV;');
 s.vertexShader=rep(s.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\nvM14qUV=uv;');
 s.fragmentShader=rep(s.fragmentShader,'#include <common>',`#include <common>
 varying vec2 vM14qUV;
 float q14Hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float q14Noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(q14Hash(i),q14Hash(i+vec2(1,0)),f.x),mix(q14Hash(i+vec2(0,1)),q14Hash(i+vec2(1,1)),f.x),f.y);}
 `);
 s.fragmentShader=rep(s.fragmentShader,'#include <map_fragment>',`#include <map_fragment>
 vec2 u=vM14qUV;float qe=min(min(u.x,1.-u.x),min(u.y,1.-u.y));
 float qf=(1.-smoothstep(.012,.18,qe))*smoothstep(.25,.83,q14Noise(u*9.3));
 float qd=smoothstep(.59,.83,q14Noise(u*vec2(33.,4.7)+13.))*.23;
 float qgrain=(1.-smoothstep(.014,.042,max(fwidth(u).x,fwidth(u).y)))*(q14Noise(u*119.)-.5);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.60,.67,.72),qf*.43)*(1.+.075*qgrain-q d*0.);
 diffuseColor.a=clamp(.15+.43*qf+.28*qd+.055*qgrain,.13,.66);
 `.replace('q d*0.','qd*.15'));
 s.fragmentShader=rep(s.fragmentShader,'#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor=clamp(.20+.53*qf+.23*qd,.20,.83);`);
 };m.customProgramCacheKey=()=> 'm14q-weathered-glass-v1';return m;
}
function m14qFabricMaterial(T,kind){
 let m=new T.MeshStandardMaterial({color:[0x6c6050,0x565c62,0x594541][kind],roughness:.96,side:T.DoubleSide});m.userData.m14qFabric=true;
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vM14qCloth;').replace('#include <begin_vertex>','#include <begin_vertex>\nvM14qCloth=uv;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vM14qCloth;').replace('#include <map_fragment>',`#include <map_fragment>
 float f=1.-smoothstep(.005,.023,max(fwidth(vM14qCloth).x,fwidth(vM14qCloth).y));float weave=sin(vM14qCloth.x*422.)*sin(vM14qCloth.y*512.);float worn=.93+.07*sin(vM14qCloth.y*28.+vM14qCloth.x*9.);
 diffuseColor.rgb*=worn*(1.+.065*weave*f);
 `);};m.customProgramCacheKey=()=> 'm14q-curtain-weave-v1';return m;
}
