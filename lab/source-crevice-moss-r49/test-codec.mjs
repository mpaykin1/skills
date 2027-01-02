import assert from 'node:assert/strict';import fs from 'node:fs';import{decode}from './decode.mjs';
const f=JSON.parse(fs.readFileSync('fixtures.json'));for(const r of f)assert.deepEqual(Array.from(decode(r.encoded)),r.original);
const q=f[13].encoded;for(const p of [{count:-1},{active:10000},{crc:1},{bits:''},{values:''}])assert.throws(()=>decode({...q,...p}));
console.log(JSON.stringify({exact:f.length,rejects:5}))
