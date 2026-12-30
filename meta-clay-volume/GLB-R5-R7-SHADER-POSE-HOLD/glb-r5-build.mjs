import fs from 'node:fs';import esbuild from '../titan-multilegged/node_modules/esbuild/lib/main.js';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const glb=fs.readFileSync('glb-r4/ClayVolume3-Meshopt-Dedup.glb');assert.equal(createHash('sha256').update(glb).digest('hex'),'bbcf46c47cc96d42dd242c83caa4364d01415d7ed81b39b8ca5120c3e042d49a');
const source="const COMPACT_B64='"+glb.toString('base64')+"';\n"+fs.readFileSync('glb-r5-viewer.mjs','utf8');
await esbuild.build({stdin:{contents:source,resolveDir:process.cwd(),sourcefile:'glb-r5-viewer.mjs',loader:'js'},bundle:true,minify:true,format:'iife',outfile:'glb-r5/bundle.js'});
const b=fs.readFileSync('glb-r5/bundle.js');
fs.writeFileSync('glb-r5/diagnostic.html','<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>html,body{margin:0;overflow:hidden;background:#171418}canvas{width:100vw;height:100vh;display:block}#boot{position:fixed;inset:0;background:#171418;color:#eee;display:grid;place-items:center;font:18px system-ui}</style><canvas></canvas><div id="boot">Проверка исходной фигурки…</div><script>'+b.toString().replace(/<\/script/gi,'<\\/script')+'</script>');
console.log('bundle',b.length,createHash('sha256').update(b).digest('hex'));
