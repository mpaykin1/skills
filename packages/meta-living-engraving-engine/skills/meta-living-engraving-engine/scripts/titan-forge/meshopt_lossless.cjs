/* Exact meshopt compression of bufferViews, with optional exact decoded-pixel WebP.
   Maintains original vertex and triangle order, all Float32 normals/UV, skins/animation.
   No quantization/reordering, no authored motion. Meshopt MIT licensed external runtime. */
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const {MeshoptEncoder:E,MeshoptDecoder:D}=require(process.env.MESHOPT_MODULE||'meshoptimizer');
function sha(b){return crypto.createHash('sha256').update(b).digest('hex')}
function packageGLB(j,b){let js=Buffer.from(JSON.stringify(j));js=Buffer.concat([js,Buffer.alloc((4-js.length%4)%4,32)]);b=Buffer.concat([b,Buffer.alloc((4-b.length%4)%4)]);let h=Buffer.alloc(20),bh=Buffer.alloc(8);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(20+js.length+8+b.length,8);h.writeUInt32LE(js.length,12);h.write('JSON',16);bh.writeUInt32LE(b.length,0);bh.write('BIN\0',4);return Buffer.concat([h,js,bh,b])}
(async()=>{await Promise.all([E.ready,D.ready]);let [src,prefix,webdir]=process.argv.slice(2),raw=fs.readFileSync(src),jn=raw.readUInt32LE(12),j0=JSON.parse(raw.toString('utf8',20,20+jn)),bin=raw.subarray(28+jn),j=JSON.parse(JSON.stringify(j0));
if(j0.extensionsRequired?.length)throw Error('expects original uncompressed GLB');let idx=new Set(j0.meshes.flatMap(m=>m.primitives.map(p=>p.indices)));let images=new Map(j0.images.map((im,i)=>[im.bufferView,i]));let chunks=[],len=0,virtualLen=0,exact=[],compressed=0,originalGeom=0;
const add=b=>{let pad=(4-len%4)%4;if(pad){chunks.push(Buffer.alloc(pad));len+=pad}let off=len;chunks.push(b);len+=b.length;return off}
const T={5126:4,5125:4,5123:2,5121:1},Q={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
for(let i=0;i<j.bufferViews.length;i++){let o=j0.bufferViews[i],v=j.bufferViews[i],b=bin.subarray(o.byteOffset||0,(o.byteOffset||0)+o.byteLength);
 if(images.has(i)){let data=b;const imIndex=images.get(i);if(webdir){data=fs.readFileSync(path.join(webdir,['albedo','orm','normal','emission'][imIndex]+'.webp'));j.images[imIndex].mimeType='image/webp';}v.buffer=0;v.byteOffset=add(data);v.byteLength=data.length;continue}
 let ai=j0.accessors.findIndex(a=>a.bufferView===i),a=j0.accessors[ai];
 if(!a||a.byteOffset||o.byteStride||a.count*T[a.componentType]*Q[a.type]!==b.length||(!idx.has(ai)&&(T[a.componentType]*Q[a.type])%4!==0)){v.buffer=0;v.byteOffset=add(b);exact.push({i,raw:true,sha256:sha(b)});continue}
 let stride=T[a.componentType]*Q[a.type],mode=idx.has(ai)?'INDICES':'ATTRIBUTES',enc=Buffer.from(E.encodeGltfBuffer(new Uint8Array(b),a.count,stride,mode)),out=new Uint8Array(b.length);D.decodeGltfBuffer(out,a.count,stride,enc,mode,'NONE');if(!Buffer.from(out).equals(b))throw Error('not exact '+i);
 let off=add(enc);virtualLen+=(-virtualLen%4+4)%4;v.buffer=1;v.byteOffset=virtualLen;v.byteLength=b.length;v.extensions={EXT_meshopt_compression:{buffer:0,byteOffset:off,byteLength:enc.length,byteStride:stride,count:a.count,mode,filter:'NONE'}};virtualLen+=b.length;originalGeom+=b.length;compressed+=enc.length;exact.push({i,mode,bytes:b.length,compressed:enc.length,sha256:sha(b),decodedByteExact:true})
}
j.buffers=[{byteLength:len},{byteLength:virtualLen,extensions:{EXT_meshopt_compression:{fallback:true}}}];j.extensionsUsed=['EXT_meshopt_compression'];j.extensionsRequired=['EXT_meshopt_compression'];if(webdir){j.extensionsUsed.push('EXT_texture_webp');j.extensionsRequired.push('EXT_texture_webp');for(let tex of j.textures){tex.extensions={EXT_texture_webp:{source:tex.source}};delete tex.source}}
let out=packageGLB(j,Buffer.concat(chunks)),r={source_sha256:sha(raw),compressed_sha256:sha(out),source_bytes:raw.length,compressed_bytes:out.length,geometry_animation_raw:originalGeom,geometry_animation_packed:compressed,allCompressedByteExact:true,mode:'lossless, original vertex/index/normal/UV/bind/animation values and triangle order preserved',textures:webdir?'lossless WebP exact decoded-pixel (verify separately)':'original PNG bytes exact',bufferViews:exact};fs.writeFileSync(prefix+'.glb',out);fs.writeFileSync(prefix+'-receipt.json',JSON.stringify(r,null,2));console.log(JSON.stringify({...r,bufferViews:r.bufferViews.length},null,2));
})().catch(e=>{console.error(e);process.exit(1)})
