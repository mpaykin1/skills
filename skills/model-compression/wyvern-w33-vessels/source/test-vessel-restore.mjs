import fs from 'node:fs';import assert from 'node:assert/strict';import crypto from 'node:crypto';import {restoreWV33,rawZstd,crc}from './vessel-restore.mjs';
const v=fs.readFileSync('vessel-recipe-w33.raw'),proof={},w=restoreWV33(v,proof),old=fs.readFileSync('seg-1-vessels.bin.raw');assert(Buffer.from(w).equals(old));const packed=rawZstd(w);fs.writeFileSync('vessels-reconstructed-wv19.zst',packed);const negatives=[];
for(const [name,at,expected]of [['magic',0,'header'],['panel-state',52,'source RNG final state'],['table',280,'table CRC'],['residual',v.length-1,'residual order/range'],['recordCRC',24,'record CRC'],['originalWV19CRC',28,'WV19 CRC']]){
 const q=Buffer.from(v);q[at]^=1;let e;try{restoreWV33(q);throw Error('accepted')}catch(x){e=x.message}assert(e.includes(expected),[name,e]);negatives.push({name,observed:e})
}
fs.writeFileSync('vessel-restore-receipt.json',JSON.stringify({...proof,rawWV19SHA:crypto.createHash('sha256').update(w).digest('hex'),exact:true,rawZstdBytes:packed.length,negatives},null,2));console.log(proof,negatives)
