// Bounded binary adapter for MIT js-lzma, upstream exact blob b20f6db520ac6b6b0c3fb237965a06affe2d989a.
// Prevalidated compressed segment; enforce header and output size before decoder allocation.
function w36DecodeLzma(b,expected,expectedCRC,crc32){
 if(!(b instanceof Uint8Array)||!Number.isSafeInteger(expected)||expected<1||expected>2000000||b.length<18||b.length>2000000)throw Error('W36 bounds');
 const v=new DataView(b.buffer,b.byteOffset,b.byteLength),dict=v.getUint32(1,true),lo=v.getUint32(5,true),hi=v.getUint32(9,true);
 if(b[0]>=225||dict<4096||dict>2097152||lo!==expected||hi!==0)throw Error('W36 header');
 let pos=13,prop=0,at=0;const raw=new Uint8Array(expected);
 const properties={readByte(){if(prop>=5)throw Error('W36 properties');return b[prop++]}};
 const input={readByte(){if(pos>=b.length)throw Error('W36 truncated');return b[pos++]}};
 const output={writeBytes(buf,n){if(!Number.isSafeInteger(n)||n<0||at+n>raw.length||n>buf.length)throw Error('W36 output overflow');raw.set(buf.subarray(0,n),at);at+=n}};
 LZMA.decompress(properties,input,output,expected);
 if(at!==expected||crc32(raw)!==expectedCRC)throw Error('W36 raw integrity');
 return raw;
}
// Exact stored Zstandard frame, no altered model data or original renderer.
function w36Stored(raw){
 if(!(raw instanceof Uint8Array)||raw.length<1||raw.length>2000000)throw Error('W36 raw size');
 const block=131071,num=Math.ceil(raw.length/block),out=new Uint8Array(9+3*num+raw.length),v=new DataView(out.buffer);
 v.setUint32(0,0xfd2fb528,true);out[4]=0xa0;v.setUint32(5,raw.length,true);
 let at=9,off=0;for(let i=0;i<num;i++){let n=Math.min(block,raw.length-off),h=(n<<3)|(i===num-1?1:0);out[at++]=h&255;out[at++]=h>>>8&255;out[at++]=h>>>16;out.set(raw.subarray(off,off+n),at);off+=n;at+=n}
 return out;
}
