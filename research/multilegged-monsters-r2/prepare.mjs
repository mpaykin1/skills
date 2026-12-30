import fs from 'node:fs';import crypto from 'node:crypto';import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
const source=process.argv[2];if(!source)throw Error('owner authorized source required');
const d=fs.readFileSync(source),sha=crypto.createHash('sha256').update(d).digest('hex');
if(sha!=='5b24827ca1acdd54c1b7164ef10d7d5f16f717f0c6622c2c5f7359eaf0a55c2b')throw Error('HOLD: re-calibrate this source, not Chitin');
await MeshoptDecoder.ready;const n=d.readUInt32LE(12),j=JSON.parse(d.subarray(20,20+n)),b=d.subarray(28+n);fs.mkdirSync('raw',{recursive:true});
for(let i=0;i<j.bufferViews.length;i++){let v=j.bufferViews[i],e=v.extensions?.EXT_meshopt_compression;if(e){let out=new Uint8Array(e.count*e.byteStride);MeshoptDecoder.decodeGltfBuffer(out,e.count,e.byteStride,b.subarray(e.byteOffset,e.byteOffset+e.byteLength),e.mode,e.filter);fs.writeFileSync('raw/view'+i+'.bin',out)}else fs.writeFileSync('raw/view'+i+'.bin',b.subarray(v.byteOffset,v.byteOffset+v.byteLength))}
