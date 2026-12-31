// W35 lossless dictionary layer over independently verified W34 runtime bytes.
// ASCII text regions only. Numeric and binary W34 payloads remain exact. No renderer edit.
export function restoreW35Tokens(data,crc32Bytes,expectedCRC,proof={}){
 if(!(data instanceof Uint8Array)||data.length<16)throw Error("W35 header");
 const v=new DataView(data.buffer,data.byteOffset,data.byteLength),magic=v.getUint32(0,true),total=v.getUint32(4,true),dictN=v.getUint32(8,true),regionN=v.getUint32(12,true);
 if(magic!==0x35335754||total<1||total>64000000||dictN<1||dictN>383||regionN<1||regionN>128)throw Error("W35 size");
 let at=16,dst=0,words=[],seen=new Set(),tokens=0;const out=new Uint8Array(total),td=new TextDecoder();
 for(let i=0;i<dictN;i++){
  if(at>=data.length)throw Error("W35 dictionary truncated");
  const n=data[at++];if(n<2||n>81||at+n>data.length)throw Error("W35 dictionary bounds");
  const b=data.subarray(at,at+=n),s=td.decode(b);if(!/^[A-Za-z_$][A-Za-z0-9_$]{1,80}$/.test(s)||seen.has(s))throw Error("W35 dictionary token");seen.add(s);words.push(b);
 }
 for(let i=0;i<regionN;i++){
  if(at+12>data.length)throw Error("W35 region header");
  const gap=v.getUint32(at,true),want=v.getUint32(at+4,true),len=v.getUint32(at+8,true);at+=12;
  if(gap+want>total-dst||gap+len>data.length-at||!want||!len)throw Error("W35 region bounds");
  out.set(data.subarray(at,at+=gap),dst);dst+=gap;const end=at+len,target=dst+want;
  while(at<end){const c=data[at++];if(c<128){if(dst>=target)throw Error("W35 literal overflow");out[dst++]=c;continue}
   let id=c-128;if(c===255){if(at>=end)throw Error("W35 escape truncated");id=127+data[at++];}
   const w=words[id];if(!w||dst+w.length>target)throw Error("W35 token range");out.set(w,dst);dst+=w.length;tokens++;
  }
  if(dst!==target)throw Error("W35 expansion extent");
 }
 if(data.length-at!==total-dst)throw Error("W35 trailing extent");out.set(data.subarray(at),dst);
 if(crc32Bytes(out)!==expectedCRC)throw Error("W35 exact W34 integrity");
 proof.originalBytes=total;proof.dictionaryTokens=dictN;proof.regions=regionN;proof.substitutions=tokens;return out;
}
