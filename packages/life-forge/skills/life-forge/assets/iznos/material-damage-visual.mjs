// Three.js injected by host. Visual overlay only; original collider remains unchanged.
export function materialDamageVisual(THREE, mesh, kind, seed=1){
 const presets={concrete:[0x292521,0.8,1],stone:[0x35312e,0.6,0.8],steel:[0x713b20,0.9,0.25],wood:[0x39251a,0.75,1.4]};
 if(!presets[kind])throw Error('Unknown material');
 const [color,roughness,stretch]=presets[kind];
 const original=mesh.material;if(Array.isArray(original))throw Error('Single material required');
 const mat=original.clone(), prior=mat.onBeforeCompile, oldKey=original.customProgramCacheKey();
 const damage={value:0}, tint={value:new THREE.Color(color)}, s={value:seed}, r={value:roughness}, anis={value:stretch};
 mat.onBeforeCompile=function(shader,renderer){prior.call(this,shader,renderer);Object.assign(shader.uniforms,{odDamage:damage,odTint:tint,odSeed:s,odRough:r,odAnis:anis});
 shader.vertexShader='varying vec3 odPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nodPos=position;');
 shader.fragmentShader=`varying vec3 odPos; uniform float odDamage,odSeed,odRough,odAnis; uniform vec3 odTint;
 float odHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7))+odSeed)*43758.5453);}
 float odMask(){vec3 p=odPos*12.;p.y*=odAnis; p+=.23*sin(p.zxy*2.7);vec3 f=floor(p);float a=100.,b=100.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 q=f+vec3(float(x),float(y),float(z));float h=odHash(q);vec3 j=vec3(h,odHash(q+19.),odHash(q+37.));float d=length(q+j-p);if(d<a){b=a;a=d;}else b=min(b,d);}float width=.008+odDamage*.16;float line=1.-smoothstep(width,width+.025,b-a);return line*smoothstep(1.-odDamage,1.05-odDamage,odHash(f))*step(.0001,odDamage);}
 `+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat odM=odMask(); diffuseColor.rgb=mix(diffuseColor.rgb,odTint,odM*.85);').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,odRough,odM);');};
 mat.customProgramCacheKey=()=>oldKey+'|organic-damage-v38';mesh.material=mat;
 return {update(value){damage.value=Math.max(0,Math.min(1,Number.isFinite(value)?value:0));},dispose(){if(mesh.material===mat)mesh.material=original;mat.dispose();}};
}
export function syncDamageVisuals(snapshot, visuals){const active=new Set(snapshot.active);for(const state of snapshot.states){visuals.get(state.id)?.update(active.has(state.id)?state.damage:1);}}
