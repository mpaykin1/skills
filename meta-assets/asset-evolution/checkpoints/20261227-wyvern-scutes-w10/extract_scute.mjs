import fs from'node:fs';import {createRequire}from'node:module';const require=createRequire(new URL('../w7/deps/package.json',import.meta.url));const{MeshoptDecoder:D}=require('meshoptimizer');await D.ready;
const names=['Ironback','Needlewing','Crownback','Reedclaw'];const src='../w8/final-proc';fs.mkdirSync('target',{recursive:true});
for(const name of names){const j=JSON.parse(fs.readFileSync(src+'/'+name+'-Animated-Atlas.gltf')),bin=fs.readFileSync(src+'/'+j.buffers[0].uri),pr=j.meshes.find(m=>m.name==='Osteoderms').primitives[0];
 for(const [k,i] of Object.entries(pr.attributes)){const a=j.accessors[i],v=j.bufferViews[a.bufferView],e=v.extensions?.EXT_meshopt_compression;let b;if(e){b=new Uint8Array(e.count*e.byteStride);D.decodeGltfBuffer(b,e.count,e.byteStride,bin.subarray(e.byteOffset,e.byteOffset+e.byteLength),e.mode,e.filter||'NONE')}else b=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);fs.writeFileSync('target/'+name+'-'+k+'.bin',b);fs.writeFileSync('target/'+name+'-'+k+'.json',JSON.stringify({a,v}));}
 console.log(name,'verts',j.accessors[pr.attributes.POSITION].count)
}
