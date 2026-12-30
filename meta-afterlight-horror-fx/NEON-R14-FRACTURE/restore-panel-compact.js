function restorePanelCompact(raw,panels,spec){
 if(raw.length!==spec.baseBytes+16*spec.exceptionCount||spec.baseBytes%14||spec.grid!==16384)throw Error('cladding compact length');
 const out=new Uint8Array(spec.baseBytes/14*20),r=new DataView(raw.buffer,raw.byteOffset,raw.length),w=new DataView(out.buffer);let k=0;
 for(const p of panels){if(p.offset!==k||p.vertices<1||!Array.isArray(p.origin)||p.origin.length!==3)throw Error('cladding compact descriptor');
  for(let i=0;i<p.vertices;i++,k++){let a=k*14,b=k*20;for(let j=0;j<3;j++)w.setFloat32(b+j*4,p.origin[j]+r.getInt16(a+j*2,true)/spec.grid,true);out.set(raw.subarray(a+6,a+14),b+12)}}
 if(k!==spec.baseBytes/14)throw Error('cladding compact count');let prev=-1;
 for(let a=spec.baseBytes;a<raw.length;a+=16){let i=r.getUint32(a,true);if(i<=prev||i>=k)throw Error('cladding exception range');prev=i;for(let j=0;j<3;j++){let v=r.getFloat32(a+4+j*4,true);if(!Number.isFinite(v))throw Error('cladding exception value');w.setFloat32(i*20+j*4,v,true)}}
 return out;
}
