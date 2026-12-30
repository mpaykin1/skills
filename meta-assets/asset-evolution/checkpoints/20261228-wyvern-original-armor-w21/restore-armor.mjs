import {encodePredicted} from './generate_armor.mjs';
const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let k=0;k<8;k++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0});
const crc32=b=>{let c=0xffffffff;for(const v of b)c=crcTable[(c^v)&255]^(c>>>8);return (c^0xffffffff)>>>0};
export function restoreScute21(raw){
 if(raw.length<64)throw Error('W21 truncated');const d=new DataView(raw.buffer,raw.byteOffset,raw.byteLength),k=d.getUint32(4,true),n=d.getUint32(8,true),sum=d.getUint32(12,true),tail=n-k;
 if(d.getUint32(0,true)!==0x31324353||k!==1067||n<k||n>3000||raw.length!==64+k*16+tail*64)throw Error('W21 format');
 const pred=encodePredicted();if(pred.length!==k*64)throw Error('W21 generator count');const out=new Uint8Array(48+n*64),v=new DataView(out.buffer),p=new DataView(pred.buffer,pred.byteOffset,pred.byteLength);out.set(raw.subarray(16,64));
 if(v.getUint32(4,true)!==n)throw Error('W21 foreign source count');
 let start=0,off=64+k*16;
 for(let c=0;c<16;c++){
  let prev=0;
  for(let i=0;i<k;i++){const x=d.getInt8(64+c*k+i),y=(p.getUint32(i*64+c*4,true)+x)>>>0;if(x< -8||x>8)throw Error('W21 residual range');if(c===0){if(i&&y<=start)throw Error('W21 source order');start=y}v.setUint32(48+i*64+c*4,y,true);prev=y}
  for(let i=0;i<tail;i++){const b=off+c*tail*4+i,z=(raw[b]|raw[b+tail]<<8|raw[b+tail*2]<<16|raw[b+tail*3]<<24)>>>0,y=c===0?(prev+z)>>>0:(prev^z)>>>0;if(c===0){if(y<=start)throw Error('W21 tail order');start=y}v.setUint32(48+(i+k)*64+c*4,y,true);prev=y}
 }
 if(crc32(out)!==sum)throw Error('W21 source oracle CRC');
 return out;
}
