import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const sha=x=>createHash('sha256').update(x).digest('hex');
export function checkGLB(b, expectedSHA, maxBytes=32*1024*1024){
 if(b.length<28||b.length>maxBytes||sha(b)!==expectedSHA)throw Error('source integrity');
 const v=new DataView(b.buffer,b.byteOffset,b.byteLength);
 if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==b.length)throw Error('header');
 const n=v.getUint32(12,true);if(n%4||20+n+8>b.length||v.getUint32(16,true)!==0x4e4f534a)throw Error('JSON chunk');
 const j=JSON.parse(new TextDecoder().decode(b.subarray(20,20+n)));const size=v.getUint32(20+n,true);
 if(size%4||v.getUint32(24+n,true)!==0x004e4942||size+28+n!==b.length)throw Error('BIN chunk');
 if(j.buffers[0].byteLength>size)throw Error('buffer0');
 for(const v of j.bufferViews){const e=v.extensions?.EXT_meshopt_compression;if(e){if(e.buffer!==0||e.byteOffset<0||e.byteLength<1||e.byteOffset+e.byteLength>size||e.count*e.byteStride!==v.byteLength||!['INDICES','ATTRIBUTES'].includes(e.mode)||e.filter!=='NONE')throw Error('compressed view');}}
 return {json:j,bytes:b.length};
}
if(process.argv[2]){
 const b=fs.readFileSync(process.argv[2]),expected=process.argv[3],r=checkGLB(b,expected),neg=[];
 for(const [k,v,h] of [['truncated',b.subarray(0,b.length-1),expected],['wrong_hash',b,'0'.repeat(64)],['tampered',Buffer.from(b),expected]]){
  if(k==='tampered')v[v.length-4]^=1;
  assert.throws(()=>checkGLB(v,h));neg.push(k);
 }
 console.log(JSON.stringify({bytes:r.bytes,expected,negativeRejected:neg}));
}
