// Deterministic exact source stream reconstruction, no geometry loss.
export function rebuild(u,D){
 let dv=new DataView(u.buffer,u.byteOffset,u.byteLength);if(u.length<4)throw Error('header');let h=dv.getUint32(0,true);if(h>u.length-4||h>1048576)throw Error('header size');let a=JSON.parse(new TextDecoder().decode(u.subarray(4,4+h))),j=a.j,off=4+h;
 if(!Number.isInteger(a.n)||a.n<=0||a.n>2000000||a.modes.length!==j.bufferViews.length||a.lengths.length!==a.modes.length)throw Error('schema');let chunks=[];
 for(let len of a.lengths){if(!Number.isInteger(len)||len<0||off+len>u.length)throw Error('length');chunks.push(u.subarray(off,off+len));off+=len}
 if(off!==u.length)throw Error('trailing bytes');let ti=a.topologyView;if(!Number.isInteger(ti)||ti<0||ti>=j.bufferViews.length)throw Error('topology view');let tv=j.bufferViews[ti],te=tv.extensions.EXT_meshopt_compression;if(a.modes[ti]!=='keep'||te.mode!=='TRIANGLES'||te.byteStride!==4||te.count%3)throw Error('topology descriptor');
 let tb=new Uint8Array(tv.byteLength);D.decodeGltfBuffer(tb,te.count,4,chunks[ti],te.mode,te.filter||'NONE');let tri=new Uint32Array(tb.buffer),n=a.n,prev=new Int32Array(n).fill(-1);
 for(let i=0;i<tri.length;i+=3)for(let k=0;k<3;k++){let x=tri[i+k];if(x>=n)throw Error('topology index');for(let m=0;m<3;m++){let y=tri[i+m];if(y>=n)throw Error('topology index');if(y<x&&y>prev[x])prev[x]=y}}
 let parts=[],p=0;
 for(let i=0;i<chunks.length;i++){
  let v=j.bufferViews[i],m=a.modes[i],q=chunks[i],x=v.extensions?.EXT_meshopt_compression;
  if(m.startsWith('adj')){
   let s=Number(m.slice(3));if((s!==4&&s!==8)||n*s!==q.length||q.length!==v.byteLength)throw Error('adj stride');
   let t=new Uint8Array(q.length),a16=new Uint16Array(t.buffer);for(let k=0;k<n;k++)for(let c=0;c<s/2;c++){let z=q[(c*2)*n+k]+(q[(c*2+1)*n+k]<<8),d=(z>>>1)^-(z&1),pred=k===0?0:a16[(prev[k]>=0?prev[k]:k-1)*(s/2)+c];a16[k*(s/2)+c]=(pred+d)&65535;}q=t;m='raw';
  }
  let pad=(-p)&3;parts.push(new Uint8Array(pad));p+=pad;
  if(m==='raw'){if(q.length!==v.byteLength)throw Error('raw len');delete v.extensions;v.buffer=0;v.byteOffset=p;}
  else if(m==='keep'){let e=x||v;if(q.length!==e.byteLength)throw Error('kept len');e.byteOffset=p;}
  else throw Error('mode');
  parts.push(q);p+=q.length;
 }
 j.buffers[0].byteLength=p;const json=new TextEncoder().encode(JSON.stringify(j)),jp=(-json.length)&3,bp=(-p)&3,all=new Uint8Array(28+json.length+jp+p+bp),d=new DataView(all.buffer);
 all.set([103,108,84,70]);d.setUint32(4,2,true);d.setUint32(8,all.length,true);d.setUint32(12,json.length+jp,true);all.set([74,83,79,78],16);all.set(json,20);all.fill(32,20+json.length,20+json.length+jp);let co=20+json.length+jp;d.setUint32(co,p+bp,true);all.set([66,73,78,0],co+4);let at=co+8;for(let x of parts){all.set(x,at);at+=x.length}return all;
}
