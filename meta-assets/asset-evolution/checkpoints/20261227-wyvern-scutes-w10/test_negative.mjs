import fs from'node:fs';import zlib from'node:zlib';import{decodeSpec,decodeMapping,generateScutes}from'./generate_scute.mjs';import{hydrateScuteJSON}from'./hydrate_scute.mjs';
const bin=new Uint8Array(zlib.inflateSync(fs.readFileSync('recipes/Ironback.scute.deflate'))),spec=decodeSpec(bin),raw=new Uint8Array(zlib.inflateSync(fs.readFileSync('recipes/Ironback.scute-map.deflate'))),gen=decodeMapping(raw,spec);let passed=[];
function fail(n,fn){try{fn();throw Error('invalid case accepted '+n)}catch(e){if(e.message.startsWith('invalid case accepted'))throw e;passed.push({name:n,detected:e.message})}}
fail('truncated recipe',()=>decodeSpec(bin.slice(0,-1)));
fail('truncated mapping',()=>decodeMapping(raw.slice(0,-1),spec));
let bad=raw.slice();new DataView(bad.buffer).setUint32(8,1,true);fail('wrong shape count',()=>decodeMapping(bad,spec));
let s=structuredClone(spec);s.records[1].start=s.records[0].start;fail('overlapping shapes',()=>generateScutes(s));
const j=JSON.parse(fs.readFileSync('proc-models/Ironback-Animated-Atlas.gltf')),bb=new Uint8Array(fs.readFileSync('proc-models/'+j.buffers[0].uri));
fail('hydrated vertex length mismatch',()=>hydrateScuteJSON(j,bb,{...gen,positions:gen.positions.slice(0,-1)}));
fs.writeFileSync('negative.json',JSON.stringify(passed,null,2));console.log(passed)
