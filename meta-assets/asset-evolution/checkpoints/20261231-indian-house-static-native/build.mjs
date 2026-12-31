import fs from 'node:fs';import{createHash}from'node:crypto';import assert from'node:assert/strict';import{spawnSync}from'node:child_process';import{crc32}from'node:zlib';
const raw=fs.readFileSync('IndianHouse-Lossless.glb'),sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(sha(raw),'7892caa76f8d259274d014eda55772f526bd54a8bbc7f5aa0a88451989d7eff8');
const j=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));assert.equal(j.asset.extras.title,'Indian House Old');
const src='const ASSET='+JSON.stringify({credit:j.asset.extras,bytes:raw.length,crc:crc32(raw)})+';\n'+fs.readFileSync('viewer-template.mjs','utf8');fs.writeFileSync('viewer-entry.mjs',src);
const esbuild=process.env.ESBUILD||'../meta-smooth-voxel-r3/local/esbuild';
const r=spawnSync(esbuild,['viewer-entry.mjs','--bundle','--minify','--format=iife','--target=es2020','--legal-comments=none','--outfile=viewer.js'],{stdio:'inherit'});assert.equal(r.status,0);
console.log('bundle',fs.statSync('viewer.js').size,sha(fs.readFileSync('viewer.js')));
