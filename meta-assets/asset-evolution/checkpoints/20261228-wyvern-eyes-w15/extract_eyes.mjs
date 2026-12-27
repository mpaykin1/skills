import fs from'node:fs';import{createRequire}from'node:module';const require=createRequire(new URL('../w7/deps/package.json',import.meta.url));const{MeshoptDecoder:D}=require('meshoptimizer');await D.ready;
for(const name of ['Ironback','Needlewing','Crownback','Reedclaw']){
 const j=JSON.parse(fs.readFileSync('../w14/hydrated/'+name+'-Animated-Atlas.gltf')),bin=fs.readFileSync('../w14/hydrated/'+j.buffers[0].uri);
 for(const mesh of ['Iris','Cornea']){
  const p=j.meshes.find(m=>m.name===mesh).primitives[0];
  for(const [k,i] of Object.entries(p.attributes)){
   const a=j.accessors[i],v=j.bufferViews[a.bufferView],e=v.extensions?.EXT_meshopt_compression;let b;if(e){b=new Uint8Array(e.count*e.byteStride);D.decodeGltfBuffer(b,e.count,e.byteStride,bin.subarray(e.byteOffset,e.byteOffset+e.byteLength),e.mode,e.filter||'NONE')}else b=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);
   fs.writeFileSync('target/'+name+'-'+mesh+'-'+k+'.bin',b);fs.writeFileSync('target/'+name+'-'+mesh+'-'+k+'.json',JSON.stringify({a,v}))
  }
  console.log(name,mesh,j.accessors[p.attributes.POSITION].count)
 }
}
