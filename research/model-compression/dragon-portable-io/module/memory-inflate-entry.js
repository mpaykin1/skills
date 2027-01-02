// Pure in-memory gzip/zlib path. No Blob, fetch, stream, worker or native decompression API.
const {Inflate}=require('pako/lib/inflate.js');
const limit=32*1024*1024;
window.DGMemoryInflate=function(input,kind){
 const b=input instanceof Uint8Array?input:new Uint8Array(input);
 if(b.length<6||b.length>limit)throw Error('Portable compressed input size');
 if(kind==='gzip'&&(b[0]!==31||b[1]!==139||b[2]!==8))throw Error('Portable gzip header');
 if(kind==='deflate'&&(b[0]&15)!==8)throw Error('Portable zlib header');
 const inf=new Inflate({windowBits:kind==='gzip'?31:kind==='deflate'?15:47,chunkSize:65536});
 const parts=[];let total=0;
 inf.onData=x=>{total+=x.length;if(total>limit)throw Error('Portable decompressed output budget');parts.push(x.slice())};
 inf.push(b,true);if(inf.err||!inf.ended||inf.strm.avail_in!==0)throw Error('Portable stream integrity: '+(inf.msg||inf.err||'truncated/trailing'));
 let out=new Uint8Array(total),at=0;for(const part of parts){out.set(part,at);at+=part.length}
 return out;
};
