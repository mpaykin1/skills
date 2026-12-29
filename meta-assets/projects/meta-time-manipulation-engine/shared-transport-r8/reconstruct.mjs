// Exact shared byte-range transport: source and destination disjoint, no reinterpretation or material alteration.
export function restoreSharedRange(p,first,second,length,rawLength){
 if(!(p instanceof Uint8Array)||![first,second,length,rawLength].every(Number.isSafeInteger)||first<0||length<=0||second<first+length||second>p.length||rawLength!==p.length+length)throw Error('invalid shared range ledger');
 const out=new Uint8Array(rawLength);out.set(p.subarray(0,second));out.set(p.subarray(first,first+length),second);out.set(p.subarray(second),second+length);return out;
}
// Reconstruct individual region without allocating a second copy of the entire payload.
export function sourceRegions(p,sizes,first,second,length){
 if(!(p instanceof Uint8Array)||!Array.isArray(sizes)||!sizes.length||!sizes.every(v=>Number.isSafeInteger(v)&&v>0)||![first,second,length].every(Number.isSafeInteger)||first<0||length<=0||second<first+length||second>p.length)throw Error('invalid shared range ledger');
 let offset=0,found=0;const result=sizes.map(n=>{const start=offset,end=offset+n;offset=end;let v;
 if(end<=second) v=p.slice(start,end);
 else if(start>=second+length) v=p.slice(start-length,end-length);
 else if(start<=second&&end>=second+length){found++;v=new Uint8Array(n);v.set(p.subarray(start,second));v.set(p.subarray(first,first+length),second-start);v.set(p.subarray(second,end-length),second-start+length);}
 else throw Error('shared range crosses region boundary');
 if(v.length!==n)throw Error('truncated source region');return v;});
 if(found!==1||offset-length>p.length)throw Error('unresolved shared range');
 return {regions:result,main:p.subarray(offset-length)};
}
