// W22: stored DEFLATE transport rewrap preserving the exact decoded content.
// Jobs use bounded 65535-byte DEFLATE blocks; gzip CRC32 and zlib Adler32 remain valid.
function w22Stored(raw,kind){
 const gzip=kind==="g",start=gzip?10:2,tail=gzip?8:4,blocks=Math.max(1,Math.ceil(raw.length/65535));
 if(!gzip&&kind!=="d")throw Error("W22 wrapper kind");
 const out=new Uint8Array(start+raw.length+5*blocks+tail);
 if(gzip)out.set([31,139,8,0,0,0,0,0,0,255]);else out.set([120,1]);
 let at=0,p=start;
 for(let i=0;i<blocks;i++){const n=Math.min(65535,raw.length-at),inv=(~n)&65535;
 out[p++]=i===blocks-1?1:0;out[p++]=n&255;out[p++]=n>>>8;out[p++]=inv&255;out[p++]=inv>>>8;out.set(raw.subarray(at,at+n),p);p+=n;at+=n;}
 const dv=new DataView(out.buffer);
 if(gzip){dv.setUint32(p,crc32Bytes(raw),true);dv.setUint32(p+4,raw.length,true)}
 else{let a=1,b=0;for(let i=0;i<raw.length;i++){a=(a+raw[i])%65521;b=(b+a)%65521}dv.setUint32(p,((b<<16)|a)>>>0,false)}
 return out;
}
function w22B64(b){let s="";for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)}
function w22Restore(raw,jobs,runtimeCheck){
 const model=window.EMBEDDED_MODEL,receipt=window.packReceipt,staged=[];
 let offset=0;
 for(const j of jobs){
  if(!Array.isArray(j)||j.length!==5)throw Error("W22 job manifest");
  const [key,index,kind,n,crc]=j;
  const isArray=Array.isArray(model[key]),slot=isArray?model[key][index]:model[key];
  if(!Object.hasOwnProperty.call(model,key)||key==="recipes"||!Number.isInteger(index)||(isArray?(index<0||index>=model[key].length):index!==-1)||slot!==null||!Number.isSafeInteger(n)||n<0||offset+n>raw.length||!["g","d"].includes(kind))throw Error("W22 job bounds");
  if(staged.some(s=>s[0]===key&&s[1]===index))throw Error("W22 duplicate job");
  const payload=raw.subarray(offset,offset+n);offset+=n;
  if(crc32Bytes(payload)!==crc)throw Error("W22 job integrity");
  staged.push([key,index,kind,payload]);
 }
 const rt=raw.subarray(offset);
 if(rt.length!==runtimeCheck[0]||crc32Bytes(rt)!==runtimeCheck[1])throw Error("W22 runtime integrity");
 // Commit restored model only after the complete archive and every source job pass integrity.
 for(const [key,index,kind,payload] of staged){const wrapped=w22Stored(payload,kind),s=w22B64(wrapped);if(index<0)model[key]=s;else model[key][index]=s;receipt.restoredJobs++;receipt.restoredRawBytes+=payload.length;receipt.rewrappedBytes+=wrapped.length}
 for(const [key,v] of Object.entries(model))if(key!=="recipes"&&(v===null||(Array.isArray(v)&&v.includes(null))))throw Error("W22 missing job");
 return new TextDecoder().decode(rt);
}
