import fs from 'node:fs';import zlib from'node:zlib';import{generateHide,decodeMapping}from'./generate_hide.mjs';import{hydrateHideJSON}from'./hydrate_hide.mjs';
const s=JSON.parse(zlib.inflateSync(fs.readFileSync('recipes/Ironback.hide.deflate'))),raw=new Uint8Array(zlib.inflateSync(fs.readFileSync('recipes/Ironback.hide-map.deflate'))),gen=decodeMapping(raw,s),proof=[];
function fail(n,fn){let ok=false;try{fn()}catch(e){ok=true;proof.push({name:n,rejected:e.message})}if(!ok)throw Error('invalid case accepted '+n)}
fail('truncated map',()=>decodeMapping(raw.slice(0,-1),s));
let bad=raw.slice();new DataView(bad.buffer).setUint32(4,200000,true);fail('impossible fallback count',()=>decodeMapping(bad,s));
let wrong=structuredClone(s);wrong.records[1].m=192;fail('foreign maxilla grid',()=>generateHide(wrong));
let overlap=structuredClone(s);overlap.records[1].start=overlap.records[0].start;fail('overlapping source grids',()=>generateHide(overlap));
let unknown=structuredClone(s);unknown.records[2].kind='unknown';fail('unknown structural family',()=>generateHide(unknown));
const j=JSON.parse(fs.readFileSync('proc-models/Ironback-Animated-Atlas.gltf')),b=new Uint8Array(fs.readFileSync('proc-models/'+j.buffers[0].uri));
fail('hydration wrong POSITION byte count',()=>hydrateHideJSON(j,b,{...gen,positions:gen.positions.slice(0,-1)}));
fs.writeFileSync('negative.json',JSON.stringify(proof,null,2));console.log(proof)
