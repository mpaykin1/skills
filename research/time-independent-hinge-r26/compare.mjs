import fs from 'node:fs';
import {createArcHinge} from './arc-hinge.mjs';
const input=fs.readFileSync(0);let n=input.readUInt32LE(0),h=JSON.parse(input.subarray(4,4+n)),o=4+n;
const take=(Type,count)=>{let b=Uint8Array.from(input.subarray(o,o+Type.BYTES_PER_ELEMENT*count));o+=b.length;return new Type(b.buffer)};
const N=h.vertices,F=h.faces,rest=take(Float32Array,N*3),indices=take(Uint32Array,F*3),weld=take(Uint32Array,N),labels=take(Uint8Array,N);take(Uint16Array,N*4);take(Uint8Array,N*4);
const rig=createArcHinge({rest,weld,labels,indices,centers:h.DIGITS[0].p,scale:h.scale,digit:0});
const meta=Buffer.from(JSON.stringify(rig.meta)),len=Buffer.alloc(4);len.writeUInt32LE(meta.length);process.stdout.write(len);process.stdout.write(meta);
for(const phase of h.frames){const M=take(Float32Array,16),wrist=take(Float32Array,N*3);take(Float32Array,N*3);const q=rig.apply(wrist,M,phase);process.stdout.write(Buffer.from(q.buffer))}
if(o!==input.length)throw Error('stream mismatch');
