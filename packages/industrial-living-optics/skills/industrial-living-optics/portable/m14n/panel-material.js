// Original map reuse, distinct vertical industrial lacquer/weathered steel. No new texture allocations.
function m14nAttach(m,kind){
 if(!m?.isMeshStandardMaterial||!m.map||!m.bumpMap||!['paint','rust'].includes(kind))throw Error('M14n original steel material required');
 m.onBeforeCompile=s=>{
 const rep=(a,k,v)=>{if(a.split(k).length!==2)throw Error('M14n shader marker '+k);return a.replace(k,v);};
 s.vertexShader=rep(s.vertexShader,'#include <common>','#include <common>\nvarying vec3 vM14nWorld;varying vec2 vM14nUv;');
 s.vertexShader=rep(s.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\nvM14nWorld=(modelMatrix*vec4(transformed,1.)).xyz;vM14nUv=uv;');
 s.fragmentShader=rep(s.fragmentShader,'#include <common>',`#include <common>
 varying vec3 vM14nWorld;varying vec2 vM14nUv;
 float n14Hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float n14Noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(n14Hash(i),n14Hash(i+vec2(1,0)),f.x),mix(n14Hash(i+vec2(0,1)),n14Hash(i+vec2(1,1)),f.x),f.y);}
 `);
 s.fragmentShader=rep(s.fragmentShader,'#include <map_fragment>',`#include <map_fragment>
 vec2 np=vec2(vM14nWorld.x+.43*vM14nWorld.z,vM14nWorld.y+.07*vM14nWorld.z);
 vec2 nq=np+.19*vec2(n14Noise(np*1.7+31.),n14Noise(np*1.9-11.));
 float nl=n14Noise(nq*1.18),nm=n14Noise(nq*4.1+17.),ne=1.-smoothstep(.014,.12,min(min(vM14nUv.x,1.-vM14nUv.x),min(vM14nUv.y,1.-vM14nUv.y)));
 float no=smoothstep(.32,.73,.59*nl+.41*nm+.17*ne);
 float nr=smoothstep(.48,.86,n14Noise(nq*vec2(12.,.85)+21.))*(.28+.72*no);
 float fp=max(fwidth(np).x,fwidth(np).y),f1=1.-smoothstep(.011,.037,fp),f2=1.-smoothstep(.003,.015,fp);
 float pit=smoothstep(.57,.86,n14Noise(nq*47.1+72.))*f1;
 float scratch=smoothstep(.70,.92,n14Noise(nq*vec2(7.,94.)-3.))*f2;
 float bare=smoothstep(.52,.83,n14Noise(nq*6.1-13.))*pow(1.-no,1.3);
 vec3 nc=${kind==='paint'?'vec3(.14,.21,.18)':'vec3(.24,.27,.29)'};
 vec3 ox=mix(vec3(.13,.050,.022),vec3(.41,.173,.051),nm);
 nc=mix(nc,ox,no);nc=mix(nc,vec3(.45,.47,.48),min(.91,.73*bare+.25*scratch));nc*=1.-.46*nr-.19*pit;
 diffuseColor.rgb=mix(diffuseColor.rgb,nc,.83);
 float nh=clamp(.0022*no-.0017*pit-.0008*scratch,-.003,.003);
 `);
 s.fragmentShader=rep(s.fragmentShader,'#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor=clamp(mix(.43,.93,no)+.11*pit-.20*bare-.12*scratch,.24,.98);`);
 s.fragmentShader=rep(s.fragmentShader,'#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
 metalnessFactor=clamp(mix(.60,.10,no)+.31*bare+.19*scratch,.06,.97);`);
 s.fragmentShader=rep(s.fragmentShader,'#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 #ifdef USE_BUMPMAP
 normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(nh),dFdy(nh)),faceDirection);
 #endif`);
 };m.customProgramCacheKey=()=> 'm14n-industrial-panel-'+kind+'-1';m.userData.m14nPanel=kind;m.needsUpdate=true;return m;
}
