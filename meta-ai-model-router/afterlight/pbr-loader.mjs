export async function loadPBR(THREE,entry,{repeat=[1,1],anisotropy=4}={}){
 if(entry.licenseApproved!==true||!entry.source||!entry.maps?.color||!entry.maps?.normal||!entry.maps?.roughness)throw new Error('Incomplete or unapproved PBR asset');
 const loader=new THREE.TextureLoader(),textures={};
 try{
 for(const key of ['color','normal','roughness','ao','metalness','height']){
 if(!entry.maps[key])continue;
 const t=await loader.loadAsync(entry.maps[key]);textures[key]=t;
 t.colorSpace=key==='color'?THREE.SRGBColorSpace:THREE.NoColorSpace;
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...repeat);t.anisotropy=anisotropy;
 }
 const material=new THREE.MeshStandardMaterial({map:textures.color,normalMap:textures.normal,roughnessMap:textures.roughness,roughness:1,aoMap:textures.ao??null,metalnessMap:textures.metalness??null,metalness:textures.metalness?1:0,bumpMap:textures.height??null,bumpScale:.018});
 return {material,source:entry.source,dispose(){material.dispose();Object.values(textures).forEach(t=>t.dispose());}};
 }catch(e){Object.values(textures).forEach(t=>t.dispose());throw e;}
}
