import{decodeMapping as oldDecode,decodeSpec as oldSpec}from'../w10/generate_scute.mjs';
import{generateScuteExtras,color16}from'./generate_extras.mjs';
const F=Math.fround;
export function reconstructLegacy(raw,spec){
 const d=new DataView(raw.buffer,raw.byteOffset,raw.byteLength);if(d.getUint32(0,true)!==0x34314353)throw Error('W14 magic');
 const prefixLen=d.getUint32(4,true),n=d.getUint32(8,true),generated=d.getUint32(12,true),ml=d.getUint32(16,true);if(n<1||n>15000||generated>n||prefixLen>3000000||ml>n*6)throw Error('invalid W14 header');let at=20;
 const bytes=n=>{if(at+n>raw.length)throw Error('W14 map truncated');const a=Uint8Array.from(raw.subarray(at,at+n));at+=n;return a};const take=(n,C)=>new C(bytes(n*C.BYTES_PER_ELEMENT).buffer);
 const prefix=bytes(prefixLen),phead=new DataView(prefix.buffer);if(phead.getUint32(4,true)!==n)throw Error('legacy fallback count');
 const map=bytes(ml),seams=bytes(Math.ceil(n/8)),pd=take(generated*3,Int8Array),ud=take(generated*2,Int8Array),nd=take(generated*3,Int16Array),cd=take(generated*3,Int16Array),nf=n-generated;
 const fp=take(nf*3,Float32Array),fu=take(nf*2,Float32Array),fc=take(nf*4,Uint16Array),fn=take(nf*3,Float32Array),joints=take(n*4,Uint8Array),weights=take(n*4,Float32Array);
 if(at!==raw.length)throw Error('unused W14 bytes');
 const g=generateScuteExtras(spec);
 const q=Object.fromEntries(Object.entries(spec.quantExponents).map(([k,v])=>[k,v.map(x=>2**x)]));if(!['position','normal','uv'].every(k=>q[k]?.length===(k==='uv'?2:3)&&spec.quantExponents[k].every(x=>Number.isInteger(x)&&x>=-30&&x<=0)))throw Error('W14 lattice');
 const p=new Float32Array(n*3),uv=new Float32Array(n*2),colors=new Uint16Array(n*4),normals=new Float32Array(n*3),rest=(x,r,s)=>F((Math.round(x/s)+r)*s);let mi=0,k=0,gi=0,fi=0;
 const vint=()=>{let v=0,s=0;while(mi<map.length&&s<=28){const a=map[mi++];v|=(a&127)<<s;if(!(a&128))return v>>>0;s+=7}throw Error('W14 varint')};
 for(let i=0;i<n;i++){
  const a=vint();
  if(!a){if(fi>=nf)throw Error('W14 raw count');p.set(fp.subarray(fi*3,fi*3+3),i*3);uv.set(fu.subarray(fi*2,fi*2+2),i*2);colors.set(fc.subarray(fi*4,fi*4+4),i*4);normals.set(fn.subarray(fi*3,fi*3+3),i*3);fi++;continue}
  const z=a-1;k+=(z>>>1)^-(z&1);if(k<0||k>=spec.sourceVertices||!g.valid[k]||gi>=generated)throw Error('W14 source index');
  const seam=(seams[i>>3]>>(i&7))&1;if(seam&&!g.wrap[k])throw Error('W14 invalid seam');
  for(let j=0;j<3;j++){p[i*3+j]=rest(g.pos[k*3+j],pd[gi*3+j],q.position[j]);normals[i*3+j]=rest(g.normals[k*3+j],nd[gi*3+j],q.normal[j]);const c=color16(g.color[k*3+j])+cd[gi*3+j];if(c<0||c>65535)throw Error('W14 color range');colors[i*4+j]=c}colors[i*4+3]=65535;
  uv[i*2]=rest(g.uv[k*2]+(seam?g.wrap[k]:0),ud[gi*2],q.uv[0]);uv[i*2+1]=rest(1-g.uv[k*2+1],ud[gi*2+1],q.uv[1]);gi++;
 }
 if(fi!==nf||gi!==generated||mi!==ml)throw Error('W14 map count');
 const chunks=[prefix,p,uv,colors,normals,joints,weights].map(a=>new Uint8Array(a.buffer,a.byteOffset,a.byteLength)),out=new Uint8Array(chunks.reduce((x,y)=>x+y.length,0));let offset=0;for(const x of chunks){out.set(x,offset);offset+=x.length}return out;
}
export function decodeScute14(raw,extraSpec,oldSpecBytes){return oldDecode(reconstructLegacy(raw,extraSpec),oldSpec(oldSpecBytes))}
