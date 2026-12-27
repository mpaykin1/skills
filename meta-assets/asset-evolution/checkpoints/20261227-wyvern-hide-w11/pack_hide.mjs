import fs from 'node:fs';import zlib from 'node:zlib';import crypto from 'node:crypto';import{generateHide,decodeMapping,color16} from './generate_hide.mjs';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),arr=(b,C)=>new C(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),buf=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength),comp=b=>zlib.deflateSync(b,{level:9}),max=(a,b)=>a.reduce((m,x,i)=>Math.max(m,Math.abs(x-b[i])),0);
let report=[];
for(const name of ['Ironback','Needlewing','Crownback','Reedclaw']){
 const spec=JSON.parse(fs.readFileSync('capture/'+name.toLowerCase()+'.json')),g=generateHide(spec),mp=arr(fs.readFileSync('capture/'+name+'.map.u32'),Uint32Array),n=mp.length;
 const keys=['POSITION','TEXCOORD_0','COLOR_0','NORMAL'],Cs=[Float32Array,Float32Array,Uint16Array,Float32Array],strides=[3,2,4,3],fields=['positions','texcoords','colors','normals'],prior=Object.fromEntries(keys.map((k,i)=>[k,arr(fs.readFileSync('target/'+name+'-'+k+'.bin'),Cs[i])]));
 let map=[],fb=0,gn=0,prev=0,cd=[],nd=[],ud=[],fallback=keys.map(()=>[]),rawNorm=0,rawUV=0,rawPos=0;
 const varint=z=>{while(z>127){map.push((z&127)|128);z>>>=7}map.push(z)};
 for(let i=0;i<n;i++){
  const k=mp[i];let go=g.valid[k]>0;
  if(go){for(let j=0;j<3;j++){const e=prior.POSITION[i*3+j]-g.pos[k*3+j];if(Math.abs(e)>.00025)go=false; if(Math.abs(prior.NORMAL[i*3+j]-g.normals[k*3+j])*8192>32767||Math.abs(prior.COLOR_0[i*4+j]-color16(g.color[k*3+j]))>32767)go=false;}
   for(let j=0;j<2;j++){const e=prior.TEXCOORD_0[i*2+j]-(j?1-g.uv[k*2+1]:g.uv[k*2]);if(Math.abs(e)*65536>32767)go=false}
   if(prior.COLOR_0[i*4+3]!==65535)go=false;
  }
  if(!go){varint(0);for(let j=0;j<4;j++)fallback[j].push(...prior[keys[j]].subarray(i*strides[j],(i+1)*strides[j]));fb++;continue}
  const d=k-prev;varint(((d<<1)^(d>>31))+1);prev=k;
  for(let j=0;j<3;j++){cd.push(prior.COLOR_0[i*4+j]-color16(g.color[k*3+j]));let e=prior.NORMAL[i*3+j]-g.normals[k*3+j];rawNorm=Math.max(rawNorm,Math.abs(e));nd.push(Math.round(e*8192));rawPos=Math.max(rawPos,Math.abs(prior.POSITION[i*3+j]-g.pos[k*3+j]))}
  for(let j=0;j<2;j++){const e=prior.TEXCOORD_0[i*2+j]-(j?1-g.uv[k*2+1]:g.uv[k*2]);rawUV=Math.max(rawUV,Math.abs(e));ud.push(Math.round(e*65536))}gn++;
 }
 const h=Buffer.alloc(12);[n,fb,map.length].forEach((v,i)=>h.writeUInt32LE(v,i*4));const raw=Buffer.concat([h,Buffer.from(map),buf(Int16Array.from(cd)),buf(Int16Array.from(nd)),buf(Int16Array.from(ud)),...fallback.map((a,i)=>buf(Cs[i].from(a)))]);
 const a=decodeMapping(raw,spec),errors=Object.fromEntries(keys.map((k,i)=>[k,max(a[fields[i]],prior[k])]));
 if(errors.POSITION>.0003||errors.NORMAL>.000062||errors.TEXCOORD_0>.000008||errors.COLOR_0)throw Error('attr gate '+JSON.stringify(errors));
 const rd=comp(Buffer.from(JSON.stringify(spec))),md=comp(raw),sourceBytes=keys.reduce((a,k)=>a+JSON.parse(fs.readFileSync('target/'+name+'-'+k+'.json')).v.extensions.EXT_meshopt_compression.byteLength,0);
 fs.writeFileSync('recipes/'+name+'.hide.deflate',rd);fs.writeFileSync('recipes/'+name+'.hide-map.deflate',md);
 report.push({name,n,generated:gn,fallback:fb,sourceBytes,recipe:rd.length,map:md.length,total:rd.length+md.length,rawNorm,rawUV,rawPos,errors,recipeSHA:sha(rd),mapSHA:sha(md)});console.log(report.at(-1))
}
fs.writeFileSync('recipes/receipt.json',JSON.stringify(report,null,2))
