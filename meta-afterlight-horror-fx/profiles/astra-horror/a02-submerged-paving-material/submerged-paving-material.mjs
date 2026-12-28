// Local material-only correction for the actual near submerged original slab receiver.
// No new geometry, joints, water optics, texture replacement or painted highlight.
export const METRIC_FIELD_GLSL = `
float metaPaveHash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float metaPaveNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(metaPaveHash(i),metaPaveHash(i+vec2(1,0)),f.x),
 mix(metaPaveHash(i+vec2(0,1)),metaPaveHash(i+vec2(1,1)),f.x),f.y);
}
// metric world source coordinates of actual immutable floor vertices. 4 return
// channels: relative diffuse albedo, signed micro-height metres, roughness delta,
// top surface mask. No time, camera position, rng, light direction or emission.
vec4 metaPaveField(vec3 rest){
 vec3 dx=dFdx(rest),dy=dFdy(rest);
 float area=length(cross(dx,dy));
 float top=smoothstep(.43,.86,abs(cross(dx,dy).y)/max(1e-10,area));
 float footprint=max(length(dx),length(dy));
 float meso=1.-smoothstep(.050,.125,footprint);
 float micro=1.-smoothstep(.0028,.0085,footprint);
 vec2 p=rest.xz+vec2(17.31,-8.73);
 float region=metaPaveNoise(p*2.25)*.66+metaPaveNoise(p*4.93+vec2(3.,11.))*.34;
 // Uneven exposed mineral aggregate patches within existing stone; not a
 // regular field of new cobblestones. Warp the material in source metres.
 vec2 q=p+.058*vec2(metaPaveNoise(p*7.3)-.5,metaPaveNoise(p*6.1+vec2(8.,4.))-.5);
 float mineral=.68*metaPaveNoise(q*9.7)+.32*metaPaveNoise(q*25.7+vec2(7.,13.));
 float exposed=smoothstep(.43,.70,mineral);
 // Interrupted stress fissure network, bounded to eroded regions; not false
 // through-cracks/joints. Smooth derivative footprint prevents distant shimmer.
 float ve=abs(metaPaveNoise(vec2(q.x*10.7+q.y*3.8,q.y*6.9-q.x*2.1))-.5);
 float crack=(1.-smoothstep(.018,.066+min(.09,fwidth(ve)*.45),ve))*
   smoothstep(.42,.65,metaPaveNoise(q*3.7+vec2(14.,9.)));
 float grain=metaPaveNoise(q*121.+vec2(9.,-2.))*.66+metaPaveNoise(q*213.+vec2(-5.,7.))*.34;
 float albedo=clamp(1.+(region-.5)*.30+(exposed-.34)*1.35*meso-.42*crack*meso+(grain-.5)*.24*micro,.42,1.90);
 float h=(region-.5)*.0008+(exposed-.34)*.0028*meso-crack*.0032*meso+(grain-.5)*.00055*micro;
 float dr=(.17*crack+.070*(1.-exposed)-.145*exposed)*meso+.045*(grain-.5)*micro;
 return vec4(mix(1.,albedo,top),h*top,dr*top,top);
}
`;
export function installSubmergedPavingMaterial(T,root,source,{enabled=true,waterLevel=.225}={}){
 const matches=root.children.filter(o=>o.name==='Broken flooded paving sector 1');
 if(matches.length!==1)throw Error('Actual selected submerged paving receiver absent/ambiguous');
 const mesh=matches[0],g=mesh.geometry,a=g?.attributes?.position,parts=mesh.userData.surfaceParts;
 if(!mesh.isMesh||mesh.material!==source||!source.isMeshPhysicalMaterial||!a||!g.attributes.uv||!g.attributes.color||
    !g.attributes.normal||!g.index||parts?.length!==76||parts.some(p=>p.role!=='floor'||p.vertices!==26)||g.index.count/3!==3648||a.count!==1976)throw Error('Exact R19 physical floor/material receiver guard failed');
 if(mesh.position.length()>1e-10||Math.abs(mesh.rotation.x)+Math.abs(mesh.rotation.y)+Math.abs(mesh.rotation.z)>1e-10||mesh.scale.distanceTo(new T.Vector3(1,1,1))>1e-10||
    !source.map||!source.normalMap||!source.roughnessMap||source.roughnessMap!==source.metalnessMap)throw Error('R19 source metric transform/map contract failed');
 g.computeBoundingBox();
 if(g.boundingBox.max.y>=waterLevel-.05||Math.abs(waterLevel-.225)>1e-8)throw Error('not the actual fully submerged stone receiver');
 const originalMapSet=()=>[source.map,source.normalMap,source.roughnessMap,source.metalnessMap,source.clearcoatRoughnessMap];
 const m=source.clone();m.name=source.name;
 const scalar={value:enabled?1:0},prev=source.onBeforeCompile.bind(source),priorKey=source.customProgramCacheKey.bind(source);
 const maps=['map','normalMap','roughnessMap','metalnessMap','clearcoatRoughnessMap','bumpMap'];
 function syncMaps(){
   for(const k of maps)m[k]=source[k];m.normalScale.copy(source.normalScale);
   for(const k of ['roughness','metalness','clearcoat','clearcoatRoughness','bumpScale'])m[k]=source[k];
   m.needsUpdate=true;
 }
 syncMaps();
 m.onBeforeCompile=function(sh,renderer){
   prev(sh,renderer);
   const anchors=['#include <map_fragment>','#include <roughnessmap_fragment>','#include <normal_fragment_maps>'];
   if(!sh.vertexShader.includes('#include <begin_vertex>')||anchors.some(k=>!sh.fragmentShader.includes(k)))throw Error('paving source shader anchors lost');
   sh.uniforms.metaPaveOn=scalar;
   sh.vertexShader='varying vec3 vMetaPaveRest;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvMetaPaveRest=position;');
   sh.fragmentShader='uniform float metaPaveOn; varying vec3 vMetaPaveRest;\n'+METRIC_FIELD_GLSL+sh.fragmentShader;
   sh.fragmentShader=sh.fragmentShader.replace(anchors[0],anchors[0]+`
 vec4 metaPave=vec4(1.,0.,0.,0.);
 if(metaPaveOn>.5){metaPave=metaPaveField(vMetaPaveRest);diffuseColor.rgb*=metaPave.x;}
`).replace(anchors[1],anchors[1]+`
 if(metaPaveOn>.5)roughnessFactor=clamp(roughnessFactor+metaPave.z,.24,.96);
`).replace(anchors[2],anchors[2]+`
 if(metaPaveOn>.5){
  vec3 metaPDX=dFdx(-vViewPosition),metaPDY=dFdy(-vViewPosition);
  vec3 metaPR1=cross(metaPDY,normal),metaPR2=cross(normal,metaPDX);
  float metaPDet=dot(metaPDX,metaPR1)*faceDirection;
  vec3 metaPGrad=sign(metaPDet)*(dFdx(metaPave.y)*metaPR1+dFdy(metaPave.y)*metaPR2);
  if(abs(metaPDet)>1.e-11&&metaPave.w>.001)normal=normalize(abs(metaPDet)*normal-metaPGrad);
 }
`);
 };
 m.customProgramCacheKey=()=>priorKey()+'|meta-R19-paving-local-v1';m.needsUpdate=true;
 mesh.material=m;
 const exact=()=>originalMapSet().every((x,i)=>x===[m.map,m.normalMap,m.roughnessMap,m.metalnessMap,m.clearcoatRoughnessMap][i]);
 return {mesh,material:m,original:source,mode(v){scalar.value=v?1:0;return !!v},syncMaps,
   probe(){return {enabled:scalar.value===1,owner:mesh.name,parts:parts.length,triangles:g.index.count/3,vertices:a.count,
    geometryExact:mesh.geometry===g,originalMapPointersExact:exact(),sourceMaterialIdentityRetained:source!==m,
    waterLevel,maxY:g.boundingBox.max.y,sourceUV:true,oldMaps:maps.map(k=>({name:k,size:source[k]?.image?.width??null,exact:source[k]===m[k]})),
    noGeometryNoOpticsNoEmission:true,scope:'actual selected original submerged stone only, metric deterministic mineral variation/stress fissures, bounded physical roughness and normal; no new drawn joints or permanent highlights'}}
 };
}
