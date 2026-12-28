// Exact index packing for streamed districts only; byte-compare collisions, no quantization.
function packDistrictVertices(f,stride){
 const count=f.length/stride;if(!Number.isInteger(count)||count<3)return null;
 let n=1;while(n<count*1.4)n*=2;
 const table=new Int32Array(n),src=new Uint32Array(f.buffer,f.byteOffset,f.length),out=new Uint32Array(f.length),ids=new Uint32Array(count);
 let next=0;
 for(let i=0;i<count;i++){const a=i*stride;let h=2166136261;for(let k=0;k<stride;k++)h=Math.imul(h^src[a+k],16777619);
 let b=(h^(h>>>16))&(n-1);while(table[b]){const j=table[b]-1;let k=0;while(k<stride&&out[j*stride+k]===src[a+k])k++;if(k===stride)break;b=(b+1)&(n-1)}
 let ix=table[b]-1;if(ix<0){ix=next++;table[b]=ix+1;out.set(src.subarray(a,a+stride),ix*stride)}ids[i]=ix}
 const shorts=next<=65536,bytes=next*stride*4+count*(shorts?2:4);
 if(bytes>=f.byteLength)return null;
 return {vertices:new Float32Array(out.buffer,0,next*stride),indices:shorts?new Uint16Array(ids):ids,prior:f.byteLength,after:bytes}
}

