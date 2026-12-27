// Bit-exact source record fields, not new geometry or reduced source precision.
export function restoreScuteSpec(b){
 if(b.length<48)throw Error('W14 source spec header');const d=new DataView(b.buffer,b.byteOffset,b.byteLength),n=d.getUint32(4,true);if(n<1000||n>3000||b.length!==48+n*64)throw Error('W14 source spec length');
 const out=new Uint8Array(b.length);out.set(b.subarray(0,48));const o=new DataView(out.buffer);let last=0;
 for(let k=0;k<16;k++){
  let prev=0;
  for(let i=0;i<n;i++){
   const base=48+k*n*4+i,delta=(b[base]|b[base+n]<<8|b[base+2*n]<<16|b[base+3*n]<<24)>>>0;
   const v=i?(k===0?(prev+delta)>>>0:(prev^delta)>>>0):delta;
   if(k===0){if(i&&v<=last)throw Error('W14 source scute order');last=v}
   o.setUint32(48+i*64+k*4,v,true);prev=v;
  }
 }
 return out;
}
