import fs from'node:fs';import zlib from'node:zlib';
export const readLegacy=raw=>{
 const d=new DataView(raw.buffer,raw.byteOffset,raw.byteLength),n=d.getUint32(0,true),fallback=d.getUint32(4,true),shapes=d.getUint32(8,true),extra=d.getUint32(12,true),mapBytes=d.getUint32(16,true);
 const pre=20+mapBytes+shapes*20+extra*24+(n-fallback)*16;let at=pre;
 const take=(n,C)=>{const len=n*C.BYTES_PER_ELEMENT;if(at+len>raw.length)throw Error('legacy truncated');const a=new C(Uint8Array.from(raw.subarray(at,at+len)).buffer);at+=len;return a};
 const p=take(fallback*3,Float32Array),uv=take(fallback*2,Float32Array),colors=take(fallback*4,Uint16Array),normals=take(fallback*3,Float32Array),joints=take(fallback*4,Uint8Array),weights=take(fallback*4,Float32Array);if(at!==raw.length)throw Error('legacy unused bytes');
 return{n,fallback,p,uv,colors,normals,joints,weights,prefix:raw.subarray(0,pre)};
};
if(process.argv[1]?.endsWith('extract_legacy.mjs')){
const buf=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
for(const name of ['Ironback','Needlewing','Crownback','Reedclaw']){
 const r=readLegacy(zlib.inflateSync(fs.readFileSync('../w10/recipes/'+name+'.scute-map.deflate')));
 fs.writeFileSync('target/'+name+'.position.f32',buf(r.p));fs.writeFileSync('target/'+name+'.uv.f32',buf(r.uv));console.log(name,r.n,r.fallback,r.prefix.length)
}
}
