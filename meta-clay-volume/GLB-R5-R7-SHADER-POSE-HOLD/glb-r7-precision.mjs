// Exact source-double TRS residuals for authorized original four STEP source clips.
// No quantization, no new motion; optional META exact runtime proof only.
import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {buildKnight,THREE as T} from './model-r3.mjs';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {MeshoptDecoder} from '../neon-city-r14-fracture/meshopt_decoder.mjs';
globalThis.self=globalThis;globalThis.ProgressEvent??=class{constructor(type,init){this.type=type;Object.assign(this,init)}};const sha=x=>createHash('sha256').update(x).digest('hex'),b=fs.readFileSync('glb-r4/ClayVolume3-Meshopt-Dedup.glb');assert.equal(sha(b),'bbcf46c47cc96d42dd242c83caa4364d01415d7ed81b39b8ca5120c3e042d49a');
const len=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+len));await MeshoptDecoder.ready;const l=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');const source=buildKnight();source.pose(0,'idle');const src=[],dst=[];source.root.traverse(o=>src.push(o));l.scene.traverse(o=>{if(o.userData.metaId!==undefined)dst[o.userData.metaId]=o});
const props=['position','quaternion','scale'],pathmap={translation:'position',rotation:'quaternion',scale:'scale'},states=['idle','walk','guard','salute'],N=48;assert.equal(src.length,135);
const spec=[],values=[];let sourceExact=0,baseExact=0;let v=new DataView(new ArrayBuffer(16));
function xor(a,b){v.setFloat64(0,a,true);v.setFloat64(8,b,true);return v.getBigUint64(0,true)^v.getBigUint64(8,true);}
function applyxor(a,x){v.setFloat64(0,a,true);v.setBigUint64(0,v.getBigUint64(0,true)^x,true);return v.getFloat64(0,true)}
function vbyte(n){do{let b=Number(n&127n);n>>=7n;values.push(b|(n?128:0));}while(n)}
// Original JSON base is Float64, compare actual loaded source neutral. Store a correction in rare nonexact base positions.
const base=[];for(let i=0;i<src.length;i++)for(const p of props){const a=src[i][p].toArray(),q=dst[i][p].toArray(),rec={i,p,n:a.length};const d=a.map((x,k)=>xor(x,q[k]));if(d.some(x=>x!==0n)){rec.offset=values.length;for(let x of d)vbyte(x);base.push(rec);}else baseExact+=a.length;}
const baseline=src.map(o=>props.map(p=>o[p].toArray()));
for(const act of states){
 const an=j.animations.find(a=>a.name===act),c=l.animations.find(c=>c.name===act),tracks=an.channels.map(ch=>{const i=j.nodes[ch.target.node].extras.metaId,p=pathmap[ch.target.path];assert(p);const name=dst[i].name+'.'+p;let t=c.tracks.find(t=>t.name===name);if(!t)t=c.tracks.find(t=>t.name===dst[i].uuid+'.'+p);if(!t)throw Error('track '+name);return {i,p,values:t.values,n:t.getValueSize()}});
 // Source values per channel frame and exact XOR vs actual loaded GLTF key float32.
 const frames=[];for(let f=0;f<N;f++){source.pose(f/12,act);frames.push(tracks.map(t=>src[t.i][t.p].toArray()));}
 const channels=[];for(let ti=0;ti<tracks.length;ti++){const t=tracks[ti],rec={i:t.i,p:t.p,n:t.n,offset:values.length};for(let f=0;f<N;f++)for(let k=0;k<t.n;k++){const a=frames[f][ti][k],q=t.values[f*t.n+k],d=xor(a,q);vbyte(d);assert(Object.is(applyxor(q,d),a));sourceExact++;}rec.bytes=values.length-rec.offset;channels.push(rec)}spec.push({act,channels});
}
const raw=Buffer.from(values);fs.writeFileSync('glb-r7/precision.bin',raw);const desc={glbSHA:sha(b),sourceModelSHA:sha(fs.readFileSync('model-r3.mjs')),frames:N,base,states:spec,rawSHA:sha(raw),rawBytes:raw.length,sourceExact,baseExact};fs.writeFileSync('glb-r7/precision.json',JSON.stringify(desc));console.log(JSON.stringify({rawBytes:raw.length,rawSHA:sha(raw),sourceExact,baseExact,baseCorrections:base.length,tracks:spec.map(x=>[x.act,x.channels.length]),descriptorBytes:fs.statSync('glb-r7/precision.json').size}));
