import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
const dep=process.env.META_MESHOPT_DIR; if(!dep)throw Error('META_MESHOPT_DIR must point to the pinned MIT encoder/decoder from Wyvern-v1');
const pins={"meshopt_encoder.mjs": "1fe465d801aac0b5fb9c7590e7a8d50a675a602f4769610a7efe6cde1b2c2a1c", "meshopt_decoder.mjs": "09052bd8176290a56cc8fadae456c8a42b62d4d686f3d470aa78b368cf986e47"};for(const [n,h] of Object.entries(pins))if(crypto.createHash('sha256').update(fs.readFileSync(path.join(dep,n))).digest('hex')!==h)throw Error('vendor hash mismatch '+n);
const {MeshoptEncoder:E}=await import(pathToFileURL(path.join(dep,'meshopt_encoder.mjs')).href);
const {MeshoptDecoder:D}=await import(pathToFileURL(path.join(dep,'meshopt_decoder.mjs')).href);
await Promise.all([E.ready,D.ready]);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function assert(c,m){if(!c)throw Error(m)}
function parse(b){assert(b.subarray(0,4).toString()==='glTF'&&b.readUInt32LE(4)===2&&b.readUInt32LE(8)===b.length,'GLB header');const n=b.readUInt32LE(12);return [JSON.parse(b.subarray(20,20+n)),b.subarray(28+n)]}
function pack(j,b){let js=Buffer.from(JSON.stringify(j));js=Buffer.concat([js,Buffer.alloc((-js.length)&3,32)]);b=Buffer.concat([b,Buffer.alloc((-b.length)&3)]);const h=Buffer.alloc(20),bh=Buffer.alloc(8);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+js.length+b.length,8);h.writeUInt32LE(js.length,12);h.write('JSON',16);bh.writeUInt32LE(b.length,0);bh.write('BIN\0',4);return Buffer.concat([h,js,bh,b])}
const sizes={5126:4,5125:4,5123:2,5122:2,5121:1,5120:1},dim={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
function resolved(v,b){if(v.extensions?.EXT_meshopt_compression){const e=v.extensions.EXT_meshopt_compression;assert(e.buffer===0,'unexpected compression buffer');const d=new Uint8Array(e.count*e.byteStride);D.decodeGltfBuffer(d,e.count,e.byteStride,b.subarray(e.byteOffset||0,(e.byteOffset||0)+e.byteLength),e.mode,e.filter||'NONE');return Buffer.from(d)}assert(v.buffer===0,'external unsupported');return b.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)}
const [src,out]=process.argv.slice(2),raw=fs.readFileSync(src),[orig,bb]=parse(raw),j=structuredClone(orig);
const imageViews=new Set(j.images.map(i=>i.bufferView));const idxAccessors=new Set(j.meshes.flatMap(m=>m.primitives.map(p=>p.indices)));
const chunks=[];let len=0,virt=0,extra=0,bytesSaved=0;const add=b=>{let pad=(-len)&3;if(pad){chunks.push(Buffer.alloc(pad));len+=pad}let off=len;chunks.push(b);len+=b.length;return off}
for(let i=0;i<j.bufferViews.length;i++){
 const v=j.bufferViews[i],old=orig.bufferViews[i],d=resolved(old,bb);
 if(old.extensions?.EXT_meshopt_compression){
  const e=v.extensions.EXT_meshopt_compression;const packed=bb.subarray(e.byteOffset||0,(e.byteOffset||0)+e.byteLength);e.byteOffset=add(packed);virt=(virt+3)&~3;v.buffer=1;v.byteOffset=virt;virt+=v.byteLength;continue
 }
 assert(!old.extensions||Object.keys(old.extensions).length===0,'unsupported extension');
 const ac=j.accessors.map((a,ai)=>[a,ai]).filter(([a])=>a.bufferView===i);
 if(!imageViews.has(i)&&ac.length===1){
  const [a,ai]=ac[0],stride=sizes[a.componentType]*dim[a.type],mode=idxAccessors.has(ai)?'INDICES':'ATTRIBUTES';
  if(!a.byteOffset&&!a.sparse&&!v.byteStride&&a.count*stride===d.length&&stride>=4&&stride%4===0&&d.length>=512){
   const enc=Buffer.from(E.encodeGltfBuffer(new Uint8Array(d),a.count,stride,mode));const dec=new Uint8Array(d.length);D.decodeGltfBuffer(dec,a.count,stride,enc,mode,'NONE');assert(Buffer.from(dec).equals(d),'encoder mismatch');
   if(enc.length+180<d.length){const off=add(enc);virt=(virt+3)&~3;v.buffer=1;v.byteOffset=virt;v.extensions={EXT_meshopt_compression:{buffer:0,byteOffset:off,byteLength:enc.length,byteStride:stride,count:a.count,mode,filter:'NONE'}};virt+=v.byteLength;bytesSaved+=d.length-enc.length;extra++;continue}
  }
 }
 v.buffer=0;v.byteOffset=add(d)
}
j.buffers=[{byteLength:len},{byteLength:virt,extensions:{EXT_meshopt_compression:{fallback:true}}}];
const encoded=pack(j,Buffer.concat(chunks)),[jj,b2]=parse(encoded);
const expected=structuredClone(orig);expected.buffers=jj.buffers;expected.bufferViews=jj.bufferViews;assert(JSON.stringify(expected)===JSON.stringify(jj),'protected JSON changed');
for(let i=0;i<orig.bufferViews.length;i++){const a=resolved(orig.bufferViews[i],bb),b=resolved(jj.bufferViews[i],b2);assert(a.equals(b),'decoded mismatch view '+i)}
assert(encoded.length<raw.length,'not smaller');
fs.writeFileSync(out,encoded);
const rec={source:sha(raw),candidate:sha(encoded),source_bytes:raw.length,candidate_bytes:encoded.length,extra_compressed_views:extra,raw_buffer_savings:bytesSaved,all_resolved_bufferViews_byte_exact:true,view_count:orig.bufferViews.length,texture_bytes_exact:true,animations:j.animations.map(a=>a.name),morph_preserved:true};
fs.writeFileSync(out+'.json',JSON.stringify(rec,null,2));console.log(JSON.stringify(rec));
