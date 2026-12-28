// META HYBRID × ATLAS × LITHIUM: build-time adaptive lossless asset pack.
// Node 22+ builder, no dependencies. Browser decoder inlined; no CDN.
// Usage: node lossless-pack.mjs manifest.json assets-inline.js
// Manifest: {"assets":{"terrain":"terrain.bin","model":"model.glb"},"target":["deflate"]}
// Paths relative to manifest. Default target uses baseline modern DecompressionStream.
// For older devices target: []; brotli/zstd only after real target capability verification.
// Include generated JS as an inline classic script in the standalone game.
// await METAAssetPack.get("terrain") returns exact original bytes, cached once.
// Caller must await critical assets before initializing its unchanged renderer/physics.
// Do not pack already compressed assets if size grows. Keep originals.
// Compare final HTML bytes including script, base64 and decoder; reject non-improvements.
import * as z from 'node:zlib';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {types} from 'node:util';

function core(){
  const MAX=64*1024*1024;
  const fail=()=>{throw new Error("Invalid lossless asset pack")};
  const eq=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
  function size(n){if(!Number.isSafeInteger(n)||n<0||n>MAX)fail();return n}
  function hash(a){let h=2166136261;for(const x of a)h=Math.imul(h^x,16777619);return h>>>0}
  function rle(a){const o=[];for(let i=0;i<a.length;){let j=i+1;while(j<a.length&&a[j]===a[i]&&j-i<255)j++;o.push(j-i,a[i]);i=j}return Uint8Array.from(o)}
  function unrle(a,n){const o=new Uint8Array(size(n));let p=0;if(a.length%2)fail();for(let i=0;i<a.length;i+=2){if(!a[i]||p+a[i]>n)fail();o.fill(a[i+1],p,p+a[i]);p+=a[i]}if(p!==n)fail();return o}
  function palette(a){const pal=[...new Set(a)];if(pal.length<2||pal.length>128)return null;const bits=Math.ceil(Math.log2(pal.length)),m=new Map(pal.map((v,i)=>[v,i]));const o=new Uint8Array(1+pal.length+Math.ceil(a.length*bits/8));o[0]=pal.length;o.set(pal,1);let k=0;for(const v of a){const x=m.get(v);for(let b=0;b<bits;b++,k++)o[1+pal.length+(k>>3)]|=((x>>b)&1)<<(k&7)}return o}
  function unpalette(a,n){size(n);const p=a[0];if(p<2||p>128)fail();const bits=Math.ceil(Math.log2(p));if(a.length!==1+p+Math.ceil(n*bits/8))fail();const o=new Uint8Array(n);let k=0;for(let i=0;i<n;i++){let v=0;for(let b=0;b<bits;b++,k++)v|=((a[1+p+(k>>3)]>>(k&7))&1)<<b;if(v>=p)fail();o[i]=a[1+v]}return o}
  function delta(a){const o=new Uint8Array(a.length);let p=0;for(let i=0;i<a.length;i++){o[i]=a[i]-p;p=a[i]}return o}
  function undelta(a){const o=new Uint8Array(a.length);let p=0;for(let i=0;i<a.length;i++){p=(p+a[i])&255;o[i]=p}return o}
  function lz4(a){const o=[],m=new Map();let anchor=0,i=0;const key=j=>(a[j]|a[j+1]<<8|a[j+2]<<16|a[j+3]<<24)>>>0;function ext(n){while(n>=255){o.push(255);n-=255}o.push(n)}function emit(end,off,len){let l=end-anchor,t=len?len-4:0;o.push((Math.min(l,15)<<4)|Math.min(t,15));if(l>=15)ext(l-15);for(let j=anchor;j<end;j++)o.push(a[j]);if(len){o.push(off&255,off>>8);if(t>=15)ext(t-15)}}while(i<=a.length-12){const k=key(i),j=m.get(k);m.set(k,i);if(j!==undefined&&i-j<=65535){let l=4;while(i+l<a.length-5&&a[j+l]===a[i+l])l++;emit(i,i-j,l);i+=l;anchor=i}else i++}emit(a.length,0,0);return Uint8Array.from(o)}
  function unlz4(a,n){const o=new Uint8Array(size(n));let p=0,i=0;function length(x){if(x===15){let b;do{if(i>=a.length)fail();b=a[i++];x+=b;if(x>n)fail()}while(b===255)}return x}while(i<a.length){const t=a[i++],l=length(t>>4);if(i+l>a.length||p+l>n)fail();o.set(a.subarray(i,i+l),p);i+=l;p+=l;if(i===a.length){if(p!==n)fail();return o}if(i+2>a.length)fail();const d=a[i]|a[i+1]<<8;i+=2;if(!d||d>p)fail();const k=length(t&15)+4;if(p+k>n)fail();for(let j=0;j<k;j++,p++)o[p]=o[p-d]}fail()}
  function localDecode(codec,a,n){size(n);let o;switch(codec){case"raw":o=a;break;case"uniform":if(a.length!==1||!n)fail();o=new Uint8Array(n).fill(a[0]);break;case"rle":o=unrle(a,n);break;case"palette":o=unpalette(a,n);break;case"delta-rle":o=undelta(unrle(a,n));break;case"lz4":o=unlz4(a,n);break;default:return null}if(o.length!==n)fail();return o}
  return {MAX,size,hash,eq,rle,palette,delta,undelta,lz4,localDecode};
}
const C=core();
const B=a=>Buffer.from(a).toString('base64');
const format={deflate:'deflate',huffman:'deflate','delta-deflate':'deflate',brotli:'brotli',zstd:'zstd'};
export function packOne(input,target=['deflate']){
 let bytes;
 if(ArrayBuffer.isView(input)) bytes=new Uint8Array(input.buffer,input.byteOffset,input.byteLength);
 else if(types.isAnyArrayBuffer(input)) bytes=new Uint8Array(input);
 else throw new TypeError('Expected ArrayBuffer or ArrayBufferView');
 C.size(bytes.byteLength);const a=Uint8Array.from(bytes);
 const candidates=[['raw',a]];
 if(a.length&&a.every(v=>v===a[0]))candidates.push(['uniform',a.slice(0,1)]);
 // Avoid large temporary JS arrays for incompressible huge resources.
 if(a.length<=4*1024*1024){
  candidates.push(['rle',C.rle(a)],['delta-rle',C.rle(C.delta(a))],['lz4',C.lz4(a)]);
  const p=C.palette(a);if(p)candidates.push(['palette',p]);
 }
 if(target.includes('deflate')){
  candidates.push(['deflate',z.deflateSync(a,{level:9})],
  ['huffman',z.deflateSync(a,{strategy:z.constants.Z_HUFFMAN_ONLY})],
  ['delta-deflate',z.deflateSync(C.delta(a),{level:9})]);
 }
 if(target.includes('brotli'))candidates.push(['brotli',z.brotliCompressSync(a)]);
 if(target.includes('zstd')&&typeof z.zstdCompressSync==='function')candidates.push(['zstd',z.zstdCompressSync(a)]);
 let best=null,score=Infinity;
 for(const [codec,b] of candidates){
  let back=C.localDecode(codec,b,a.length);
  if(back===null){
   if(format[codec]==='deflate')back=z.inflateSync(b,{maxOutputLength:Math.max(1,a.length)});
   else if(codec==='brotli')back=z.brotliDecompressSync(b,{maxOutputLength:Math.max(1,a.length)});
   else if(codec==='zstd')back=z.zstdDecompressSync(b,{maxOutputLength:Math.max(1,a.length)});
   if(codec==='delta-deflate')back=C.undelta(back);
  }
  if(!back||!C.eq(a,back))throw Error('Lossless round-trip failed: '+codec);
  const e={codec,n:a.length,h:C.hash(a),b:B(b)},s=JSON.stringify(e).length;
  if(s<score){score=s;best=e}
 }
 return best;
}
function browser(pack,C){
 const cache=new Map();
 const native={deflate:'deflate',huffman:'deflate','delta-deflate':'deflate',brotli:'brotli',zstd:'zstd'};
 async function get(id){
  if(!Object.prototype.hasOwnProperty.call(pack,id))throw Error('Missing asset: '+id);
  if(cache.has(id))return cache.get(id);
  const task=(async()=>{
   const e=pack[id];C.size(e.n);
   const a=Uint8Array.from(atob(e.b),x=>x.charCodeAt(0));
   let o=C.localDecode(e.codec,a,e.n);
   if(o===null){
    const f=native[e.codec];if(!f||typeof DecompressionStream!=='function')throw Error('Unsupported asset codec: '+e.codec);
    const reader=new Blob([a]).stream().pipeThrough(new DecompressionStream(f)).getReader();
    o=new Uint8Array(e.n);let p=0;
    try{for(;;){const {done,value}=await reader.read();if(done)break;if(p+value.length>o.length)throw Error('Asset overflow');o.set(value,p);p+=value.length}if(p!==o.length)throw Error('Asset underflow')}
    catch(err){await reader.cancel().catch(()=>{});throw err}
    finally{reader.releaseLock()}
    if(e.codec==='delta-deflate')o=C.undelta(o);
   }
   if(o.length!==e.n||C.hash(o)!==e.h)throw Error('Asset integrity failure: '+id);
   return o;
  })();cache.set(id,task);
  try{return await task}catch(err){cache.delete(id);throw err}
 }
 return Object.freeze({get,has:id=>Object.prototype.hasOwnProperty.call(pack,id),release:id=>cache.delete(id)});
}
export function inlinePack(entries){
 return 'globalThis.METAAssetPack=('+browser.toString()+')(JSON.parse('+JSON.stringify(JSON.stringify(entries)).replace(/</g,'\\u003c')+'),('+core.toString()+')());';
}
export async function build(manifestPath,outPath){
 const manifest=JSON.parse(await readFile(manifestPath,'utf8'));
 const target=manifest.target??['deflate'];
 if(!Array.isArray(target)||target.some(x=>!['deflate','brotli','zstd'].includes(x)))throw Error('Invalid target');
 const entries=Object.create(null),raw=Object.create(null);let sourceBytes=0;
 for(const [id,path] of Object.entries(manifest.assets)){
  const a=await readFile(resolve(dirname(manifestPath),path));C.size(a.length);sourceBytes+=a.length;
  entries[id]=packOne(a,target);raw[id]={codec:'raw',n:a.length,h:C.hash(a),b:B(a)};
 }
 const packed=inlinePack(entries),baseline=inlinePack(raw);
 const output=Buffer.byteLength(packed)<Buffer.byteLength(baseline)?packed:baseline;
 await writeFile(outPath,output,'utf8');
 return {sourceBytes,inlineBytes:Buffer.byteLength(output),rawInlineBytes:Buffer.byteLength(baseline),codecs:Object.fromEntries(Object.entries(output===packed?entries:raw).map(([id,e])=>[id,e.codec]))};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 if(process.argv.length!==4)throw Error('Usage: node lossless-pack.mjs manifest.json assets-inline.js');
 console.log(JSON.stringify(await build(process.argv[2],process.argv[3])));
}
