import fs from 'node:fs';
import {MeshoptDecoder} from './meshopt_decoder.mjs';
await MeshoptDecoder.ready;
const [src,dst]=process.argv.slice(2),b=fs.readFileSync(src),len=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+len)),bin=b.subarray(28+len);const pieces=[];let o=0;
for(const v of j.bufferViews){const ext=v.extensions?.EXT_meshopt_compression;let data;if(ext){data=new Uint8Array(ext.count*ext.byteStride);MeshoptDecoder.decodeGltfBuffer(data,ext.count,ext.byteStride,bin.subarray(ext.byteOffset||0,(ext.byteOffset||0)+ext.byteLength),ext.mode,ext.filter);delete v.extensions.EXT_meshopt_compression;if(!Object.keys(v.extensions).length)delete v.extensions;}else{if(v.buffer!==0)throw Error('unknown buffer');data=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);}
 const pad=(-o)&3; if(pad){pieces.push(Buffer.alloc(pad));o+=pad;}v.buffer=0;v.byteOffset=o;v.byteLength=data.length;pieces.push(Buffer.from(data));o+=data.length;
}
j.buffers=[{byteLength:o}];j.extensionsUsed=j.extensionsUsed.filter(x=>x!=='EXT_meshopt_compression');j.extensionsRequired=j.extensionsRequired.filter(x=>x!=='EXT_meshopt_compression');
let s=Buffer.from(JSON.stringify(j));s=Buffer.concat([s,Buffer.alloc((-s.length)&3,32)]);let bb=Buffer.concat(pieces);bb=Buffer.concat([bb,Buffer.alloc((-bb.length)&3)]);const h=Buffer.alloc(20),bh=Buffer.alloc(8);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+s.length+bb.length,8);h.writeUInt32LE(s.length,12);h.write('JSON',16);bh.writeUInt32LE(bb.length,0);bh.write('BIN\0',4);fs.writeFileSync(dst,Buffer.concat([h,s,bh,bb]));
