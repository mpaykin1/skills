// Baked GI integration, not a runtime GI solver.
export async function installIndirectLight(THREE,renderer,scene,{environmentURL,lightmaps=[],resolveMesh,intensity=.35}={}){
 if(typeof resolveMesh!=='function')throw new Error('Mesh resolver required');
 const previous=scene.environment,previousIntensity=scene.environmentIntensity;
 const loader=new THREE.TextureLoader(),loaded=[],changes=[];
 let target;
 try{
 if(environmentURL){
 const env=await loader.loadAsync(environmentURL);loaded.push(env);env.colorSpace=THREE.SRGBColorSpace;env.mapping=THREE.EquirectangularReflectionMapping;
 const pmrem=new THREE.PMREMGenerator(renderer);try{target=pmrem.fromEquirectangular(env);}finally{pmrem.dispose();}
 scene.environment=target.texture;scene.environmentIntensity=intensity;
 }
 for(const entry of lightmaps){
 const mesh=resolveMesh(entry.meshId);
 if(!mesh?.isMesh||!mesh.geometry.attributes.uv1||Array.isArray(mesh.material))throw new Error('Missing unique lightmap UVs or mesh: '+entry.meshId);
 const t=await loader.loadAsync(entry.url);loaded.push(t);t.colorSpace=entry.colorSpace==='srgb'?THREE.SRGBColorSpace:THREE.LinearSRGBColorSpace;t.channel=1;t.flipY=entry.flipY??false;
 const old=mesh.material,mat=old.clone();mat.lightMap=t;mat.lightMapIntensity=entry.intensity??1;mesh.material=mat;changes.push({mesh,old,mat});
 }
 }catch(e){cleanup();throw e;}
 function cleanup(){for(const {mesh,old,mat} of changes.reverse()){mesh.material=old;mat.dispose();}scene.environment=previous;scene.environmentIntensity=previousIntensity;target?.dispose();loaded.forEach(t=>t.dispose());}
 return {dispose:cleanup};
}
