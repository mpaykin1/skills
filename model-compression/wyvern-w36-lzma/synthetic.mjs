import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const ctx={Uint8Array,DataView,Math,console,ArrayBuffer};vm.runInNewContext(fs.readFileSync('lzma-upstream.js','utf8')+'\n'+fs.readFileSync('bounded-lzma.js','utf8'),ctx);
const t=Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0});const crc=b=>{let v=0xffffffff;for(const x of b)v=(v>>>8)^t[(v^x)&255];return (v^0xffffffff)>>>0};
const d=JSON.parse(fs.readFileSync('synthetic.json')),b=new Uint8Array(fs.readFileSync('synthetic-data.lzma')),a=ctx.w36DecodeLzma(b,d.size,d.crc,crc);
assert.deepEqual(Buffer.from(a),fs.readFileSync('synthetic-data.bin'));let bad=0;
for(const m of [x=>x[0]=255,x=>x[4]=255,x=>x[5]^=1,x=>x[9]=1]){const q=new Uint8Array(b);m(q);assert.throws(()=>ctx.w36DecodeLzma(q,d.size,d.crc,crc));bad++;}
assert.throws(()=>ctx.w36DecodeLzma(b.subarray(0,Math.floor(b.length/2)),d.size,d.crc,crc));bad++;
assert.throws(()=>ctx.w36DecodeLzma(b,d.size,d.crc^1,crc));bad++;
fs.writeFileSync('synthetic-stored.zst',ctx.w36Stored(a));console.log(JSON.stringify({exactBytes:a.length,negative:bad,scope:'synthetic codec guard only'}));
