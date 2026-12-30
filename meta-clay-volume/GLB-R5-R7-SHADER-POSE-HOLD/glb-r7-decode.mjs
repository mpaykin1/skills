// Source-scoped exact Float64 reconstruction on top of verified imported GLB STEP keys.
// Caller must verify GLB/source metadata and correction SHA prior to call.
export function prepareExactPose(loaded,nodes,spec,raw){
 if(!spec||spec.frames!==48||!Array.isArray(spec.states)||spec.states.length!==4||!Array.isArray(spec.base)||spec.base.length!==0||raw.byteLength!==spec.rawBytes||raw.byteLength>1024*1024||nodes.length!==135)throw Error('source exact pose contract');
 const v=new DataView(new ArrayBuffer(8)),prepared=new Map();let consumed=0,cells=0;
 function take(pos,end){let x=0n,shift=0n,n=0,b;do{if(pos>=end||n>=10)throw Error('pose residual truncated/overflow');b=raw[pos++];x|=BigInt(b&127)<<shift;shift+=7n;n++;}while(b&128);if(n>1&&(b&127)===0||x>0xffffffffffffffffn)throw Error('noncanonical pose residual');return [x,pos]}
 for(const s of spec.states){if(prepared.has(s.act)||!['idle','walk','guard','salute'].includes(s.act))throw Error('unknown/duplicate action');const c=loaded.animations.find(p=>p.name===s.act);if(!c||s.channels.length!==c.tracks.length)throw Error('source animation channel count');const tracks=[],seen=new Set();
  for(const t of s.channels){if(!Number.isInteger(t.i)||t.i<0||t.i>=nodes.length||!['position','quaternion','scale'].includes(t.p)||t.n!==(t.p==='quaternion'?4:3)||t.offset!==consumed||!Number.isInteger(t.bytes)||t.bytes<1||t.offset+t.bytes>raw.byteLength)throw Error('pose source descriptor');const name=nodes[t.i].name+'.'+t.p,key=t.i+':'+t.p;if(seen.has(key))throw Error('duplicate pose channel');seen.add(key);
   const tr=c.tracks.find(p=>p.name===name)||c.tracks.find(p=>p.name===nodes[t.i].uuid+'.'+t.p);if(!tr||tr.getValueSize()!==t.n||tr.times.length!==49)throw Error('source step keys');const a=new Float64Array(48*t.n);let p=t.offset;
   for(let i=0;i<a.length;i++){const [x,y]=take(p,t.offset+t.bytes);p=y;v.setFloat64(0,tr.values[i],true);v.setBigUint64(0,v.getBigUint64(0,true)^x,true);a[i]=v.getFloat64(0,true);if(!Number.isFinite(a[i]))throw Error('invalid corrected value');cells++;}
   if(p!==t.offset+t.bytes)throw Error('pose residual trailing bytes');consumed=p;tracks.push({node:nodes[t.i],prop:t.p,n:t.n,values:a});
  }prepared.set(s.act,tracks);
 }
 if(consumed!==raw.byteLength||cells!==spec.sourceExact)throw Error('pose residual length');
 return {cells,apply(act,f){if(!Number.isInteger(f)||f<0||f>=48||!prepared.has(act))throw Error('pose frame contract');for(const t of prepared.get(act))t.node[t.prop].fromArray(t.values,f*t.n);}};
}
