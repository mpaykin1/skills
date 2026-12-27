import fs from'node:fs';import zlib from'node:zlib';import{decodeFullMapping,generateHorn}from'./generate_horn.mjs';import{hydrateHornJSON}from'./hydrate_horn.mjs';
const spec=JSON.parse(zlib.inflateSync(fs.readFileSync('recipes-q13/Ironback.recipe.deflate')));const raw=new Uint8Array(zlib.inflateSync(fs.readFileSync('recipes-q13/Ironback.map.deflate')));let passed=[];
function fail(n,fn){try{fn();throw Error('invalid case accepted '+n)}catch(e){if(e.message.startsWith('invalid case accepted'))throw e;passed.push({name:n,detected:e.message})}}
fail('truncated mapping',()=>decodeFullMapping(raw.slice(0,-1),spec));
let bad=raw.slice();new DataView(bad.buffer).setUint32(8,1,true);fail('wrong shape count',()=>decodeFullMapping(bad,spec));
let s=structuredClone(spec);s.records[0].start=1;fail('noncontiguous procedural shape',()=>generateHorn(s));
const j=JSON.parse(fs.readFileSync('proc-models/Ironback-Animated-Atlas.gltf')),bin=new Uint8Array(fs.readFileSync('proc-models/'+j.buffers[0].uri)),gen=decodeFullMapping(raw,spec);
fail('hydrated vertex length mismatch',()=>hydrateHornJSON(j,bin,{...gen,positions:gen.positions.slice(0,-1)}));
fs.writeFileSync('negative.json',JSON.stringify(passed,null,2));console.log(passed)
