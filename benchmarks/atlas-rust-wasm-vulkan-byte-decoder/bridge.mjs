// Isolated optional accelerator for existing META AssetPack. Legacy source remains authority.
// Unsupported valid formats/oversized inputs route to explicit verified JS fallback.
// A supported-but-corrupt packet is rejected; no silent fallback, no partial output.
const IDS=Object.freeze({raw:0,uniform:1,rle:2,palette:3,'delta-rle':4,lz4:5});
const NATIVE=new Set(['deflate','huffman','delta-deflate','brotli','zstd']);
const MAX=64*1024*1024;
function checkSize(n){if(!Number.isSafeInteger(n)||n<0||n>MAX)throw Error('invalid asset length')}
function fnv(a){let h=2166136261;for(let x of a)h=Math.imul(h^x,16777619);return h>>>0}
function verify(a,n,h){if(!(a instanceof Uint8Array)||a.length!==n||fnv(a)!==h)throw Error('asset integrity mismatch');return a.slice()}
export async function createAtlasLocalDecoder(wasmBytes,fallback){
 if(typeof fallback!=='function')throw Error('explicit source fallback required');
 const {module,instance}=await WebAssembly.instantiate(wasmBytes);if(WebAssembly.Module.imports(module).length!==0)throw Error('unexpected wasm imports');
 const e=instance.exports,cap=e.capacity(),input=e.input_ptr(),output=e.output_ptr(),m=e.memory;
 if(!(m instanceof WebAssembly.Memory)||!Number.isInteger(cap)||cap!==1048576||input<0||output<0||input+cap>m.buffer.byteLength||output+cap>m.buffer.byteLength||!(input+cap<=output||output+cap<=input))throw Error('unsafe WASM memory contract');
 return Object.freeze({capacity:cap, async decode(id,packet){
  if(!packet||typeof packet.codec!=='string'||typeof packet.b!=='string')throw Error('invalid asset packet');checkSize(packet.n);
  if(!Number.isInteger(packet.h)||packet.h<0||packet.h>0xffffffff)throw Error('invalid asset hash');
  const local=Object.hasOwn(IDS,packet.codec);
  if(!local&&!NATIVE.has(packet.codec))throw Error('unknown asset codec');
  // Avoid materializing oversized encoded binary just to route it to authority.
  if(!local||packet.n>cap||packet.b.length>Math.ceil(cap*4/3)+4)return {bytes:verify(await fallback(id,packet),packet.n,packet.h),route:'source-fallback'};
  const a=Uint8Array.from(atob(packet.b),c=>c.charCodeAt(0));if(a.length>cap)return {bytes:verify(await fallback(id,packet),packet.n,packet.h),route:'source-fallback'};
  const mem=new Uint8Array(m.buffer);mem.set(a,input);const result=e.decode_packet(IDS[packet.codec],a.length,packet.n,packet.h);
  if(result!==0)throw Error('Rust decoder rejected packet '+result);
  return {bytes:verify(mem.slice(output,output+packet.n),packet.n,packet.h),route:'rust-wasm'};
 }});
}
