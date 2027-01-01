export function installMetalMicrotexture(root,renderer,draw){const pairs=[];let mode=0;let info=[];root.traverse(o=>{if(!o.isMesh)return;const base=o.material;if(Array.isArray(base)||!base.isMeshStandardMaterial||!base.metalnessMap||!base.roughnessMap)return;
const patch=base.clone();
patch.customProgramCacheKey=()=> 'metal-local-roughness-v1';
patch.onBeforeCompile=s=>{
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
float mrhash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float mrnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mrhash(i),mrhash(i+vec2(1,0)),f.x),mix(mrhash(i+vec2(0,1)),mrhash(i+vec2(1,1)),f.x),f.y);}
`);
 s.fragmentShader=s.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
#ifdef USE_METALNESSMAP
vec2 mrp = vMetalnessMapUv*420.0;
vec2 mrv=vec2(mrp.x+.36*mrp.y,mrp.y-.14*mrp.x);
float mrg=mrnoise(mrv*vec2(.13,.9));
float mrs=1.-smoothstep(.02,.13+fwidth(mrv.y)*.5,abs(fract(mrv.y+mrnoise(mrv*.021)*2.2)-.5));
float mrfade=1.-smoothstep(.3,1.8,max(length(dFdx(mrp)),length(dFdy(mrp))));
float mrmetal=smoothstep(.60,.86,metalnessFactor);
float mrdelta=clamp((mrg-.5)*.105+mrs*.061-.028,-.07,.10);
if(mrmetal>0. && mrfade>0.) roughnessFactor=clamp(roughnessFactor+mrmetal*mrfade*mrdelta,.075,1.);
#endif
`);
};
const mask=base.clone();mask.customProgramCacheKey=()=> 'metal-local-roughness-mask-v1';mask.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
float mrmask=smoothstep(.60,.86,metalnessFactor);
`).replace('#include <opaque_fragment>','gl_FragColor=vec4(vec3(mrmask),1.);').replace('#include <tonemapping_fragment>','').replace('#include <colorspace_fragment>','')};
pairs.push({o,base,patch,mask});info.push({name:o.name,metalness:base.metalness,roughness:base.roughness,metalMap:base.metalnessMap.image?.width,roughMap:base.roughnessMap.image?.width});
});return {info,set(v){if(![0,1,2].includes(v))throw Error('invalid mode');mode=v;for(const p of pairs)p.o.material=v===1?p.patch:v===2?p.mask:p.base;draw();return {mode,pairs:pairs.length,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,gl:renderer.getContext().getError()};}};
}
