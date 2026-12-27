import fs from'node:fs';import zlib from'node:zlib';import crypto from'node:crypto';import{generateScutes,decodeSpec,decodeMapping,color16}from'./generate_scute.mjs';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),arr=(b,C)=>new C(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),view=(name,k,C)=>arr(fs.readFileSync('target/'+name+'-'+k+'.bin'),C);
const comp=a=>zlib.deflateSync(a,{level:9}),buf=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength),max=(a,b)=>a.reduce((m,x,i)=>Math.max(m,Math.abs(x-b[i])),0),reports=[];
for(const name of ['Ironback','Needlewing','Crownback','Reedclaw']){
 const original=JSON.parse(fs.readFileSync('capture/'+name.toLowerCase()+'.json')),recipe=Buffer.alloc(48+original.records.length*64);
 recipe.writeUInt32LE(original.sourceVertices,0);recipe.writeUInt32LE(original.records.length,4);recipe.writeDoubleLE(original.scale,8);for(let i=0;i<4;i++)recipe.writeDoubleLE(original.profile[i],16+i*8);let at=48;
 for(const r of original.records){recipe.writeUInt32LE(r.start,at);at+=4;for(const x of [...r.p,...r.back,...r.out,...r.tint,r.half,r.chip,r.tall]){recipe.writeFloatLE(x,at);at+=4}}
 const spec=decodeSpec(recipe),g=generateScutes(spec),mp=arr(fs.readFileSync('capture/'+name+'.map.u32'),Uint32Array),n=mp.length;
 const keys=['POSITION','TEXCOORD_0','COLOR_0','NORMAL','JOINTS_0','WEIGHTS_0'],prior=Object.fromEntries(keys.map((k,i)=>[k,view(name,k,[Float32Array,Float32Array,Uint16Array,Float32Array,Uint8Array,Float32Array][i])]));
 const fields=['positions','texcoords','colors','normals','joints','weights'],strides=[3,2,4,3,4,4],counts=Array(6).fill(0),fallback=keys.map(()=>[]),map=[],skin=Buffer.alloc(spec.records.length*20),seen=new Uint8Array(spec.records.length),exceptions=[],cd=[],nd=[],ud=[];let prev=0,generated=0,fb=0,rawNorm=0,rawUV=0;
 const varint=z=>{while(z>127){map.push((z&127)|128);z>>>=7}map.push(z)},writeSkin=(b,off,i)=>{for(let j=0;j<4;j++){b[off+j]=prior.JOINTS_0[i*4+j];b.writeFloatLE(prior.WEIGHTS_0[i*4+j],off+4+j*4)}};
 for(let i=0;i<n;i++){const k=mp[i],r=g.shape[k];let go=r>=0;
  if(go){for(let j=0;j<2;j++){const e=prior.TEXCOORD_0[i*2+j]-(j?1-g.uv[k*2+1]:g.uv[k*2]);if(Math.abs(e)*65536>32767)go=false;}for(let j=0;j<3;j++)if(Math.abs(prior.COLOR_0[i*4+j]-color16(g.color[k*3+j]))>32767)go=false;}
  if(!go){varint(0);keys.forEach((key,j)=>{const st=strides[j];fallback[j].push(...prior[key].subarray(i*st,(i+1)*st))});fb++;continue}
  const diff=k-prev;varint(((diff<<1)^(diff>>31))+1);prev=k;
  for(let j=0;j<3;j++){cd.push(prior.COLOR_0[i*4+j]-color16(g.color[k*3+j]));const e=prior.NORMAL[i*3+j]-g.normals[k*3+j];rawNorm=Math.max(rawNorm,Math.abs(e));nd.push(Math.round(e*8192))}
  for(let j=0;j<2;j++){const e=prior.TEXCOORD_0[i*2+j]-(j?1-g.uv[k*2+1]:g.uv[k*2]);rawUV=Math.max(rawUV,Math.abs(e));ud.push(Math.round(e*65536))}
  if(prior.COLOR_0[i*4+3]!==65535)throw Error('alpha');
  if(!seen[r]){writeSkin(skin,r*20,i);seen[r]=1}else{let match=true;for(let j=0;j<4;j++)if(skin[r*20+j]!==prior.JOINTS_0[i*4+j]||skin.readFloatLE(r*20+4+j*4)!==prior.WEIGHTS_0[i*4+j])match=false;if(!match){let b=Buffer.alloc(24);b.writeUInt32LE(i,0);writeSkin(b,4,i);exceptions.push(b)}}
  generated++;
 }
 const header=Buffer.alloc(20);[n,fb,spec.records.length,exceptions.length,map.length].forEach((v,i)=>header.writeUInt32LE(v,i*4));
 const raw=Buffer.concat([header,Buffer.from(map),skin,...exceptions,buf(Int16Array.from(cd)),buf(Int16Array.from(nd)),buf(Int16Array.from(ud)),...fallback.map((a,i)=>buf([Float32Array,Float32Array,Uint16Array,Float32Array,Uint8Array,Float32Array][i].from(a)))]);
 const a=decodeMapping(raw,spec),errors=Object.fromEntries(keys.map((key,i)=>[key,max(a[fields[i]],prior[key])]));
 if(errors.POSITION>.0003||errors.NORMAL>.000062||errors.TEXCOORD_0>.000008||errors.COLOR_0||errors.JOINTS_0||errors.WEIGHTS_0)throw Error(JSON.stringify(errors));
 const rd=comp(recipe),md=comp(raw);fs.writeFileSync('recipes/'+name+'.scute.deflate',rd);fs.writeFileSync('recipes/'+name+'.scute-map.deflate',md);
 const sourceBytes=keys.reduce((a,k)=>a+JSON.parse(fs.readFileSync('target/'+name+'-'+k+'.json')).v.extensions.EXT_meshopt_compression.byteLength,0);
 const report={name,sourceVertices:spec.sourceVertices,records:spec.records.length,n,generated,fallback:fb,skinExceptions:exceptions.length,sourceBytes,recipe:rd.length,map:md.length,total:rd.length+md.length,maxRawNorm:rawNorm,maxRawUV:rawUV,errors,recipeSHA:sha(rd),mapSHA:sha(md)};reports.push(report);console.log(report)
}
fs.writeFileSync('recipes/receipt.json',JSON.stringify(reports,null,2));
