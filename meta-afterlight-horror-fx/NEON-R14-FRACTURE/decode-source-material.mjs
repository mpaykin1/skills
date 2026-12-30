import fs from 'node:fs';import {MeshoptDecoder as D} from './meshopt_decoder.mjs';import crypto from 'node:crypto';await D.ready;
let out=[];
for(let name of ['city','factory']){
 const b=fs.readFileSync('source-materials/'+name+'.glb'),d=new DataView(b.buffer,b.byteOffset,b.byteLength);let j,bin;for(let p=12;p<b.length;){let n=d.getUint32(p,true),k=d.getUint32(p+4,true),q=b.subarray(p+8,p+8+n);if(k===0x4e4f534a)j=JSON.parse(q.toString());if(k===0x4e4942)bin=q;p+=8+n;}
 let views=j.bufferViews.map(v=>{let e=v.extensions?.EXT_meshopt_compression;if(!e)return Uint8Array.from(bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength));let x=new Uint8Array(e.count*e.byteStride);D.decodeGltfBuffer(x,e.count,e.byteStride,bin.subarray(e.byteOffset,e.byteOffset+e.byteLength),e.mode,e.filter||'NONE');return x}),p=j.meshes[0].primitives[0],uv=j.accessors[p.attributes.TEXCOORD_0],idx=j.accessors[p.indices],mat=j.materials[p.material||0].pbrMetallicRoughness,im=j.images[j.textures[mat.baseColorTexture.index].source];
 const bytes=views[uv.bufferView],ii=views[idx.bufferView],image=views[im.bufferView];fs.writeFileSync('source-materials/'+name+'.uv',bytes);fs.writeFileSync('source-materials/'+name+'.idx',ii);fs.writeFileSync('source-materials/'+name+'.image',image);let sh=x=>crypto.createHash('sha256').update(x).digest('hex');out.push({name,uvCount:uv.count,indexCount:idx.count,indexType:idx.componentType,uvSHA:sh(bytes),indexSHA:sh(ii),imageSHA:sh(image),mime:im.mimeType});
}
fs.writeFileSync('source-materials/receipt.json',JSON.stringify(out,null,2));console.log(out)
