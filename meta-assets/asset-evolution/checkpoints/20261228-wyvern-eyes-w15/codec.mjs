import{generateEyes,color16}from'./generate_eyes.mjs';const F=Math.fround;
export function decodeEyes(raw,spec){
 if(raw.length<20)throw Error('W15 eye header');const d=new DataView(raw.buffer,raw.byteOffset,raw.byteLength),magic=d.getUint32(0,true),n=d.getUint32(4,true),gn=d.getUint32(8,true),ml=d.getUint32(12,true),ver=d.getUint32(16,true);
 if(magic!==0x35314559||ver!==1||n<1||n>20000||gn>n||ml>n*6)throw Error('invalid W15 eye header');let at=20;
 const bytes=n=>{if(at+n>raw.length)throw Error('W15 eye truncated');const b=Uint8Array.from(raw.subarray(at,at+n));at+=n;return b},take=(n,C)=>new C(bytes(n*C.BYTES_PER_ELEMENT).buffer);
 const map=bytes(ml),seams=bytes(Math.ceil(n/8)),pd=take(gn*3,Int8Array),ud=take(gn*2,Int8Array),nd=take(gn*3,Int16Array),cd=take(gn*3,Int16Array),nf=n-gn;
 const fp=take(nf*3,Float32Array),fu=take(nf*2,Float32Array),fc=take(nf*4,Uint16Array),fn=take(nf*3,Float32Array),joints=take(n*4,Uint8Array),weights=take(n*4,Float32Array);
 if(at!==raw.length)throw Error('W15 eye unused bytes');
 const g=generateEyes(spec);const q=Object.fromEntries(Object.entries(spec.quantExponents).map(([k,v])=>[k,v.map(x=>2**x)]));if(!['position','normal','uv'].every(k=>q[k]?.length===(k==='uv'?2:3)&&spec.quantExponents[k].every(x=>Number.isInteger(x)&&x>=-30&&x<=0)))throw Error('W15 lattice');
 const positions=new Float32Array(n*3),texcoords=new Float32Array(n*2),colors=new Uint16Array(n*4),normals=new Float32Array(n*3),restore=(x,r,s)=>F((Math.round(x/s)+r)*s);let mi=0,k=0,gi=0,fi=0;
 const vint=()=>{let z=0,s=0;while(mi<map.length&&s<=28){const x=map[mi++];z|=(x&127)<<s;if(!(x&128))return z>>>0;s+=7}throw Error('W15 varint')};
 for(let i=0;i<n;i++){const a=vint();if(!a){if(fi>=nf)throw Error('W15 raw count');positions.set(fp.subarray(fi*3,fi*3+3),i*3);texcoords.set(fu.subarray(fi*2,fi*2+2),i*2);colors.set(fc.subarray(fi*4,fi*4+4),i*4);normals.set(fn.subarray(fi*3,fi*3+3),i*3);fi++;continue}
  const z=a-1;k+=(z>>>1)^-(z&1);if(k<0||k>=spec.sourceVertices||!g.valid[k]||gi>=gn)throw Error('W15 invalid source index');
  const seam=(seams[i>>3]>>(i&7))&1;if(seam&&!g.wrap[k])throw Error('W15 foreign UV seam');
  for(let j=0;j<3;j++){positions[i*3+j]=restore(g.pos[k*3+j],pd[gi*3+j],q.position[j]);normals[i*3+j]=restore(g.normals[k*3+j],nd[gi*3+j],q.normal[j]);const c=color16(g.color[k*3+j])+cd[gi*3+j];if(c<0||c>65535)throw Error('W15 color range');colors[i*4+j]=c}colors[i*4+3]=65535;
  texcoords[i*2]=restore(g.uv[k*2]+(seam?g.wrap[k]:0),ud[gi*2],q.uv[0]);texcoords[i*2+1]=restore(1-g.uv[k*2+1],ud[gi*2+1],q.uv[1]);gi++;
 }
 if(fi!==nf||gi!==gn||mi!==ml)throw Error('W15 source count mismatch');return {positions,texcoords,colors,normals,joints,weights};
}
