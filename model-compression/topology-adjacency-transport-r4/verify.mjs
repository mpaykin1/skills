/* Caller supplies exact authorized GLB, payload and local decoder paths. No assets bundled. */
import fs from 'node:fs';import crypto from 'node:crypto';import assert from 'node:assert/strict';import {pathToFileURL} from 'node:url';
import {rebuild} from './hybrid.mjs';
const [master,payload,meshopt,fzstd]=process.argv.slice(2);if(!fzstd)throw Error('usage: node verify.mjs master.glb payload.zst path-to-meshopt-decoder.mjs path-to-fzstd-index.mjs');
const {decompress}=await import(pathToFileURL(fzstd));const {MeshoptDecoder:D}=await import(pathToFileURL(meshopt));await D.ready;
const u=decompress(fs.readFileSync(payload)),out=rebuild(u,D),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const P=b=>{let d=new DataView(b.buffer,b.byteOffset,b.byteLength),n=d.getUint32(12,true);return {j:JSON.parse(new TextDecoder().decode(b.subarray(20,20+n))),b:b.subarray(28+n)}};
function get(s,i){let v=s.j.bufferViews[i],e=v.extensions?.EXT_meshopt_compression;if(e){let q=new Uint8Array(v.byteLength);D.decodeGltfBuffer(q,e.count,e.byteStride,s.b.subarray(e.byteOffset,e.byteOffset+e.byteLength),e.mode,e.filter||'NONE');return q}return s.b.subarray(v.byteOffset,v.byteOffset+v.byteLength)}
let full=P(fs.readFileSync(master)),hyb=P(out);for(let i=0;i<full.j.bufferViews.length;i++)assert.equal(sha(get(full,i)),sha(get(hyb,i)), 'source data mismatch '+i);
for(let k of ['animations','skins','nodes','meshes','accessors','materials','textures','images'])assert.deepEqual(full.j[k],hyb.j[k], 'metadata '+k);
let corrupt=u.slice();corrupt.fill(255,0,4);for(let c of [u.subarray(0,u.length-1),new Uint8Array(2),corrupt])assert.throws(()=>rebuild(c,D));
console.log(JSON.stringify({allDecodedExact:true,metadataExact:true,streams:full.j.bufferViews.length,negativeControls:3,rebuiltRuntimeGLBBytes:out.length}));
