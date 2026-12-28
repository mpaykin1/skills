// Original sequence format, verified against pinned meshoptimizer 0.25 on every captured source stream.
export function encodeSequence(indices,len){
 const out=new Uint8Array(len);out[0]=0xd1;let p=1,cur=0,last=[0,0];
 for(const index of indices){if(Math.abs(index-last[cur])>=30)cur^=1;const d=index-last[cur];last[cur]=index;let v=((((d<<1)^(d>>31))<<1)|cur)>>>0;while(v>=128){if(p>=len-4)throw Error('sequence overflow');out[p++]=(v&127)|128;v>>>=7}if(p>=len-4)throw Error('sequence overflow');out[p++]=v}
 if(p!==len-4)throw Error('sequence length');return out;
}
export async function restoreGeometry(packed,decoder){
 await decoder.ready;const h=new DataView(packed.buffer,packed.byteOffset,packed.byteLength);
 if(packed.length<12||h.getUint32(0,true)!==0x38315457)throw Error('W18 topology magic');
 const total=h.getUint32(4,true),n=h.getUint32(8,true);if(!total||total>16000000||n>6||12+24*n>packed.length)throw Error('W18 header range');
 let p=12+24*n,q=0;const out=new Uint8Array(total);
 const take=(len)=>{if(p+len>packed.length)throw Error('W18 truncated stream');const s=packed.subarray(p,p+len);p+=len;return s};
 for(let i=0;i<n;i++){let j=12+i*24;const off=h.getUint32(j,true),oldLen=h.getUint32(j+4,true),count=h.getUint32(j+8,true),stride=h.getUint32(j+12,true),triLen=h.getUint32(j+16,true),rotLen=h.getUint32(j+20,true);
  if(off<q||off+oldLen>total||oldLen<5||!count||count%3||count>2000000||!(stride===2||stride===4)||rotLen!==Math.ceil(count/12)||triLen<17)throw Error('W18 range');
  out.set(take(off-q),q);const tri=take(triLen),rot=take(rotLen),raw=new Uint8Array(count*stride);decoder.decodeGltfBuffer(raw,count,stride,tri,'TRIANGLES');const a=stride===2?new Uint16Array(raw.buffer):new Uint32Array(raw.buffer);
  for(let k=0;k<count;k+=3){const t=k/3,r=(rot[t>>2]>>((t&3)*2))&3;if(r===3)throw Error('W18 rotation');const x=a[k],y=a[k+1],z=a[k+2];if(r===1){a[k]=y;a[k+1]=z;a[k+2]=x}else if(r===2){a[k]=z;a[k+1]=x;a[k+2]=y}}
  out.set(encodeSequence(a,oldLen),off);q=off+oldLen;
 }
 out.set(take(total-q),q);if(p!==packed.length)throw Error('W18 trailing bytes');return out;
}
