import {damageMasks} from './layered-damage.mjs';
// Three.js r170 MeshStandardMaterial shader extension; all textures share UV layout.
export function layeredPBR(THREE,{layers,seed=1,damage=.38,size=512}){
 if(!Array.isArray(layers)||layers.length!==3||layers.some(l=>!l.color||!l.normal||!l.roughness))throw new Error('Three complete PBR layers required');
 const mask=damageMasks(THREE,{seed,damage,size});
 const mat=new THREE.MeshStandardMaterial({map:layers[0].color,normalMap:layers[0].normal,roughnessMap:layers[0].roughness,roughness:1,metalness:0});
 mat.onBeforeCompile=shader=>{
 const uniforms={damageMask:{value:mask}};
 for(let i=1;i<3;i++)for(const k of ['color','normal','roughness'])uniforms[k+i]={value:layers[i][k]};
 Object.assign(shader.uniforms,uniforms);
 const header='uniform sampler2D damageMask,color1,color2,normal1,normal2,roughness1,roughness2;\nvec3 weights(vec2 uv){vec3 w=texture2D(damageMask,uv).rgb;return w/max(dot(w,vec3(1.)),.001);}\n';
 shader.fragmentShader=header+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`vec3 w=weights(vMapUv);vec4 base=texture2D(map,vMapUv);diffuseColor*=base*w.x+texture2D(color1,vMapUv)*w.y+texture2D(color2,vMapUv)*w.z;`);
 shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness;vec3 rw=weights(vRoughnessMapUv);roughnessFactor*=texture2D(roughnessMap,vRoughnessMapUv).g*rw.x+texture2D(roughness1,vRoughnessMapUv).g*rw.y+texture2D(roughness2,vRoughnessMapUv).g*rw.z;`);
 shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`vec3 nw=weights(vNormalMapUv);vec3 mapN=(texture2D(normalMap,vNormalMapUv).xyz*nw.x+texture2D(normal1,vNormalMapUv).xyz*nw.y+texture2D(normal2,vNormalMapUv).xyz*nw.z)*2.-1.;mapN.xy*=normalScale;normal=normalize(tbn*normalize(mapN));`);
 };
 mat.customProgramCacheKey=()=> 'afterlight-layered-pbr-r170-v1';
 mat.addEventListener('dispose',()=>mask.dispose());
 return mat;
}
