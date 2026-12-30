import fs from 'node:fs';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
import esbuild from '../titan-multilegged/node_modules/esbuild/lib/main.js';
const raw=fs.readFileSync('../astra-intake-20261230-2100/TukTuk-Lossless.glb');assert.equal(createHash('sha256').update(raw).digest('hex'),'514f0ac8744f7b6d692c9d1ff39e52461675b46d2ca4a1e84d9866dcbcbcfff1');
const j=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));const source='const ASSET='+JSON.stringify({b64:raw.toString('base64'),credit:j.asset.extras})+';\n'+fs.readFileSync('viewer-template.mjs','utf8');
await esbuild.build({stdin:{contents:source,resolveDir:process.cwd()+'/../ninth-vigil-meta-bridge',sourcefile:'viewer.mjs',loader:'js'},bundle:true,minify:true,format:'iife',outfile:'viewer.js'});
