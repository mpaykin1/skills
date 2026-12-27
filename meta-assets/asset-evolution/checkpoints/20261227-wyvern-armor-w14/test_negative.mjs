import fs from'node:fs';import zlib from'node:zlib';import{decompress}from'../w8/tools/esbuild-local/node_modules/fzstd/esm/index.mjs';import{reconstructLegacy,decodeScute14}from'./codec.mjs';import{generateScuteExtras}from'./generate_extras.mjs';import{restoreScuteSpec}from'./spec_codec.mjs';let results=[];
const fail=(name,f)=>{try{f()}catch(e){results.push({name,rejected:e.message});return}throw Error('negative accepted '+name)};
const name='Ironback',raw=decompress(new Uint8Array(fs.readFileSync('recipes/'+name+'.scute14.zst'))),spec=JSON.parse(zlib.inflateSync(fs.readFileSync('recipes/'+name+'.extras.deflate'))),old=decompress(new Uint8Array(fs.readFileSync('recipes/'+name+'.scuteSpec.zst'))),restored=restoreScuteSpec(old);
fail('truncated armor map',()=>reconstructLegacy(raw.slice(0,-1),spec));
let clone=raw.slice();clone[0]^=8;fail('wrong source-map header',()=>reconstructLegacy(clone,spec));
clone=raw.slice();new DataView(clone.buffer).setUint32(8,200000,true);fail('impossible fallback n',()=>reconstructLegacy(clone,spec));
clone=raw.slice();new DataView(clone.buffer).setUint32(12,1000000,true);fail('impossible valid n',()=>reconstructLegacy(clone,spec));
let foreign=structuredClone(spec);foreign.records[0].kind='primitive';fail('foreign armor shape',()=>generateScuteExtras(foreign));
foreign=structuredClone(spec);foreign.records[1].start=foreign.records[0].start;fail('overlap source grid',()=>generateScuteExtras(foreign));
foreign=structuredClone(spec);foreign.quantExponents.position[0]=5;fail('invalid lattice',()=>reconstructLegacy(raw,foreign));
foreign=structuredClone(spec);foreign.records[0].y=NaN;fail('nonfinite lamella input',()=>generateScuteExtras(foreign));
fail('truncated original source scute params',()=>restoreScuteSpec(old.slice(0,-1)));
clone=old.slice();new DataView(clone.buffer).setUint32(4,5,true);fail('invalid source count',()=>restoreScuteSpec(clone));
fail('truncated old decoder spec',()=>decodeScute14(raw,spec,restored.slice(0,-1)));
const rec=JSON.parse(fs.readFileSync('recipes/receipt.json'));if(rec.some(x=>!x.legacyMapExact||!x.sourceSpecExact||Object.values(x.exactAttributes).some(v=>!v)))throw Error('positive gate');fs.writeFileSync('negative.json',JSON.stringify(results,null,2));console.log(results.length,'negative gates')
