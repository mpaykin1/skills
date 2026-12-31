import assert from 'node:assert/strict';import {restoreW35Tokens} from './restore-tokens.mjs';
const c=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0});const crc=b=>{let v=0xffffffff;for(const x of b)v=(v>>>8)^c[(v^x)&255];return(v^0xffffffff)>>>0};
const arr=(...n)=>{const b=Buffer.alloc(n.length*4);n.forEach((x,i)=>b.writeUInt32LE(x,i*4));return b};
const dict=['alpha','beta'].map(s=>Buffer.concat([Buffer.from([s.length]),Buffer.from(s)]));
let source=Buffer.concat([Buffer.from([200,7]),Buffer.from('alpha beta alpha'),Buffer.from([9,255])]);
let code=Buffer.from([128,32,129,32,128]);const pack=Buffer.concat([arr(0x35335754,source.length,2,1),...dict,arr(2,16,code.length),Buffer.from([200,7]),code,Buffer.from([9,255])]);
let proof={};assert.deepEqual(Buffer.from(restoreW35Tokens(pack,crc,crc(source),proof)),source);assert.equal(proof.substitutions,3);
let n=0;for(const i of [0,4,8,12,17,pack.length-1]){const p=Buffer.from(pack);p[i]^=1;assert.throws(()=>restoreW35Tokens(p,crc,crc(source)));n++}
assert.throws(()=>restoreW35Tokens(pack.subarray(0,pack.length-1),crc,crc(source)));n++;
assert.throws(()=>restoreW35Tokens(Buffer.concat([pack,Buffer.from([0])]),crc,crc(source)));n++;
console.log(JSON.stringify({positive:2,malformed:n,scope:'synthetic transport only'}));
