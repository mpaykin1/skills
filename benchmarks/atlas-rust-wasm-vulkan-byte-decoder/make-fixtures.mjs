import fs from 'node:fs';import crypto from 'node:crypto';import path from 'node:path';import {packOne,inlinePack} from './reference/lossless-pack-candidate.mjs';
const original='./reference/lossless-pack-candidate.mjs',source=fs.readFileSync(original,'utf8');const start=source.indexOf('function core(){'),end=source.indexOf('const C=core();');if(start<0||end<start)throw Error('exact original core source shape changed');const C=new Function(source.slice(start,end)+';return core();')();
const ids={raw:0,uniform:1,rle:2,palette:3,'delta-rle':4,lz4:5};let records=[];let entries={};const sha=a=>crypto.createHash('sha256').update(a).digest('hex');
function add(id,raw,codec,bytes,provenance){if(bytes===null)return;const e={codec,n:raw.length,h:C.hash(raw),b:Buffer.from(bytes).toString('base64')};let d=C.localDecode(codec,Uint8Array.from(bytes),raw.length);if(!d||d.length!==raw.length||!C.eq(d,raw))throw Error('original JS reference mismatch '+id);entries[id]=e;
fs.writeFileSync('fixtures/'+id+'.pkt',bytes);fs.writeFileSync('fixtures/'+id+'.raw',raw);records.push({id,codec,codecId:ids[codec],decodedBytes:raw.length,encodedBytes:bytes.length,rawSha256:sha(raw),encodedSha256:sha(bytes),hash32:e.h,provenance});}
function rawfile(id,f){const a=fs.readFileSync(f),e=packOne(a,[]);add(id+'-bestlocal',a,e.codec,Buffer.from(e.b,'base64'),{kind:'existing META local real input',path:path.basename(f),sourceSha256:sha(a)});return a}
const alpha=rawfile('real-alpha','../afterlight-ref-cycle/filter-clearance/qa-original-card-alpha.bin');const vessel=rawfile('real-vessels','../w12-recovery/w8/proc/vessels.q16.bin');rawfile('legacy-voxels','../qa-atlas264/voxels.bin');rawfile('legacy-noise','../qa-atlas264/noise.bin');
add('alpha-rle',alpha,'rle',C.rle(alpha),{kind:'same actual source forced local codec'});
add('alpha-palette',alpha,'palette',C.palette(alpha),{kind:'same actual source forced local codec'});
add('alpha-lz4',alpha,'lz4',C.lz4(alpha),{kind:'same actual source forced local codec'});
add('vessels-lz4',vessel,'lz4',C.lz4(vessel),{kind:'same actual source forced local codec'});
add('empty',Buffer.alloc(0),'raw',Buffer.alloc(0),{kind:'edge fixture'});
let a=Buffer.alloc(4096,177);add('uniform',a,'uniform',Buffer.from([177]),{kind:'edge fixture'});a=Buffer.from(Array.from({length:10000},(_,i)=>Math.floor(i/150)%251));add('rle',a,'rle',C.rle(a),{kind:'edge fixture'});
a=Buffer.from(Array.from({length:10003},(_,i)=>Math.floor(i/151)%181));add('rle-tail',a,'rle',C.rle(a),{kind:'edge fixture'});
a=Buffer.from(Array.from({length:10007},(_,i)=>[7,19,0,124,221][i%5]));add('palette',a,'palette',C.palette(a),{kind:'edge fixture'});
a=Buffer.from(Array.from({length:50000},(_,i)=>(i*7)&255));add('delta-rle',a,'delta-rle',C.rle(C.delta(a)),{kind:'edge fixture'});
a=Buffer.from(('META-Atlas-Lithium: bounded byte decoder|').repeat(3000));add('lz4',a,'lz4',C.lz4(a),{kind:'edge fixture'});
fs.writeFileSync('fixtures/manifest.json',JSON.stringify({originalJSsha:sha(source),records},null,2));fs.writeFileSync('fixtures/pack.js',inlinePack(entries));fs.writeFileSync('fixtures/entries.json',JSON.stringify(entries));console.log(records.map(r=>[r.id,r.codec,r.decodedBytes,r.encodedBytes]));
