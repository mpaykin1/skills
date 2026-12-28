export function createAssetLibrary({loader,clone,manifest,baseURL}){
 if(!loader?.loadAsync||typeof clone!=='function'||!Array.isArray(manifest))throw new Error('Missing asset dependencies');
 const cache=new Map(), entries=new Map();
 for(const e of manifest){
 if(!e.id||!e.url||!e.source||!e.license||e.licenseApproved!==true||!e.category)continue;
 if(entries.has(e.id))throw new Error('Duplicate asset ID: '+e.id);
 entries.set(e.id,e);
 }
 return {
 list(category){return [...entries.values()].filter(e=>e.category===category);},
 async instantiate(id){
 const e=entries.get(id);if(!e)throw new Error('Unapproved or missing asset: '+id);
 if(!cache.has(id))cache.set(id,loader.loadAsync(new URL(e.url,baseURL).href).catch(err=>{cache.delete(id);throw err;}));
 const gltf=await cache.get(id),object=clone(gltf.scene);
 object.traverse(n=>{if(n.isMesh){n.castShadow=true;n.receiveShadow=true;}});
 return {object,animations:gltf.animations??[],metadata:e};
 },
 async variant(id,{scale=1,rotation=0}={}){
 if(!Number.isFinite(scale)||scale<=0||!Number.isFinite(rotation))throw new Error('Invalid variant');
 const a=await this.instantiate(id);a.object.scale.multiplyScalar(scale);a.object.rotation.y+=rotation;return a;
 }
 };
}
