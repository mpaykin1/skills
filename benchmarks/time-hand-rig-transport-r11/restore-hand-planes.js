// Exact reversible byte-plane transport, no quantization and no source mesh alteration.
// Ledger ranges are disjoint, sorted, and original GLB accessor boundaries.
function restoreHandPlanes(p,recipes){
 if(!(p instanceof Uint8Array)||!Array.isArray(recipes)||recipes.length>128)throw Error('invalid hand plane ledger');
 if(new Uint8Array(new Uint16Array([1]).buffer)[0]!==1)throw Error('little endian hand transport required');
 let end=0;
 for(const r of recipes){
  if(!Array.isArray(r)||r.length!==4||!r.every(Number.isSafeInteger))throw Error('invalid hand plane recipe');
  const [start,len,lanes,mode]=r;
  if(start<end||len<=0||start+len>p.length||![1,2,3,4].includes(lanes)||![1,2,3,4].includes(mode)||len%(4*lanes))throw Error('hand plane range');
  end=start+len;
 }
 for(const [start,len,lanes,mode] of recipes){
  const rows=len/(4*lanes),out=new Uint32Array(rows*lanes);
  for(let k=0;k<lanes;k++){
   const base=start+4*k*rows;let prev=0;
   for(let i=0;i<rows;i++){
    let v=(p[base+i]|p[base+rows+i]<<8|p[base+2*rows+i]<<16|p[base+3*rows+i]<<24)>>>0;
    if(mode===2)v=(v^prev)>>>0;
    else if(mode===3)v=(v+prev)>>>0;
    else if(mode===4)v=(((v>>>1)^-(v&1))+prev)>>>0;
    out[i*lanes+k]=v;prev=v;
   }
  }
  p.set(new Uint8Array(out.buffer),start);
 }
 return p;
}
