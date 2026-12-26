// Metric, stationary aging of the five existing industrial steel roofs.
// Only roof skin uses the two materials; the snow, structure, moving equipment are untouched.
function m14mAttach(material,kind,audit){
 if(!material?.isMeshStandardMaterial||!material.map||!material.bumpMap||!['paint','rust'].includes(kind))throw Error('M14m original steel material required');
 material.onBeforeCompile=shader=>{
 const replace=(s,k,v)=>{if(s.split(k).length!==2)throw Error('M14m shader marker '+k);return s.replace(k,v);};
 shader.vertexShader=replace(shader.vertexShader,'#include <common>','#include <common>\nvarying vec3 vM14mWorld; varying vec2 vM14mUv;');
 shader.vertexShader=replace(shader.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\nvM14mWorld=(modelMatrix*vec4(transformed,1.)).xyz; vM14mUv=uv;');
 shader.fragmentShader=replace(shader.fragmentShader,'#include <common>',`#include <common>
 varying vec3 vM14mWorld; varying vec2 vM14mUv;
 float m14mHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float m14mNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(m14mHash(i),m14mHash(i+vec2(1,0)),f.x),mix(m14mHash(i+vec2(0,1)),m14mHash(i+vec2(1,1)),f.x),f.y);}
 `);
 shader.fragmentShader=replace(shader.fragmentShader,'#include <map_fragment>',`#include <map_fragment>
 vec2 m14mP=vM14mWorld.xz+vM14mWorld.y*vec2(.17,.23);
 vec2 m14mQ=mat2(.91,.414,-.414,.91)*m14mP;
 vec2 m14mW=m14mQ+.26*vec2(m14mNoise(m14mQ*1.61+9.),m14mNoise(m14mQ*1.83-27.));
 float m14mLow=m14mNoise(m14mW*.62+vec2(20.,-18.));
 float m14mMedium=m14mNoise(m14mW*2.9+vec2(-11.,6.));
 float m14mVein=m14mNoise(m14mW*vec2(8.7,.69)+13.);
 float m14mEdge=1.-smoothstep(.012,.13,min(min(vM14mUv.x,1.-vM14mUv.x),min(vM14mUv.y,1.-vM14mUv.y)));
 float m14mOxide=smoothstep(.31,.71,.55*m14mLow+.31*m14mMedium+.14*m14mVein+.13*m14mEdge);
 float m14mFoot=max(fwidth(m14mQ).x,fwidth(m14mQ).y),m14mFade=1.-smoothstep(.013,.052,m14mFoot),m14mFine=1.-smoothstep(.003,.016,m14mFoot);
 float m14mPit=smoothstep(.56,.86,m14mNoise(m14mQ*36.7+32.6))*m14mFade;
 float m14mScratch=smoothstep(.64,.89,m14mNoise(m14mQ*vec2(2.5,93.))+vec2(0.).x)*m14mFine*(1.-.67*m14mOxide);
 float m14mStreak=smoothstep(.57,.84,m14mNoise(m14mQ*vec2(11.2,.49)-7.3))*(.22+.78*m14mOxide);
 float m14mBare=smoothstep(.58,.80,m14mNoise(m14mQ*4.1+71.))*pow(1.-m14mOxide,1.45);
 vec3 m14mBase=${kind==='paint'?'vec3(.105,.168,.174)':'vec3(.20,.235,.26)'};
 vec3 m14mRust=mix(vec3(.115,.044,.018),vec3(.40,.169,.055),m14mMedium);
 vec3 m14mColor=mix(m14mBase,m14mRust,m14mOxide);
 m14mColor=mix(m14mColor,vec3(.46,.49,.51),m14mBare*.78+m14mScratch*.20);
 m14mColor*=1.-.43*m14mStreak-.16*m14mPit;
 diffuseColor.rgb=mix(diffuseColor.rgb,m14mColor,.82);
 float m14mHeight=clamp(.0029*m14mOxide-.0021*m14mPit-.0009*m14mScratch,-.004,.004);
 `);
 shader.fragmentShader=replace(shader.fragmentShader,'#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor=clamp(mix(.46,.94,m14mOxide)+.09*m14mPit-.22*m14mBare-.12*m14mScratch,.22,.98);`);
 shader.fragmentShader=replace(shader.fragmentShader,'#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
 metalnessFactor=clamp(mix(.53,.10,m14mOxide)+.43*m14mBare+.14*m14mScratch,.06,.97);`);
 shader.fragmentShader=replace(shader.fragmentShader,'#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 #ifdef USE_BUMPMAP
 normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(m14mHeight),dFdy(m14mHeight)),faceDirection);
 #endif`);
 audit.compiled=(audit.compiled||0)+1;
 };
 material.customProgramCacheKey=()=> 'm14m-source-roof-'+kind+'-v1';
 material.userData.m14mRoof=kind;
 material.needsUpdate=true;return material;
}
