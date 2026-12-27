import fs from 'node:fs';import zlib from 'node:zlib';import crypto from 'node:crypto';import{generateHide,decodeMapping,color16} from './generate_hide.mjs';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),arr=(b,C)=>new C(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),buf=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength),comp=b=>zlib.deflateSync(b,{level:9});
function lattice(a,stride){return Array.from({length:stride},(_,component)=>{for(let exp=0;exp>=-30;exp--){let q=2**exp,ok=true;for(let i=component;i<a.length;i+=stride)if(!Number.isInteger(a[i]/q)){ok=false;break}if(ok)return exp}throw Error('not on expected shared-component lattice')})}
let report=[];
for(const name of ['Ironback','Needlewing','Crownback','Reedclaw']){
 const spec=JSON.parse(fs.readFileSync('capture/'+name.toLowerCase()+'.json')),g=generateHide(spec),mp=arr(fs.readFileSync('capture/'+name+'.map.u32'),Uint32Array),n=mp.length;
 const seamFlags=fs.readFileSync('capture/'+name+'.seam.u8'),seams=new Uint8Array(Math.ceil(n/8));const keys=['POSITION','TEXCOORD_0','COLOR_0','NORMAL'],Cs=[Float32Array,Float32Array,Uint16Array,Float32Array],strides=[3,2,4,3],fields=['positions','texcoords','colors','normals'],prior=Object.fromEntries(keys.map((k,i)=>[k,arr(fs.readFileSync('target/'+name+'-'+k+'.bin'),Cs[i])]));
 spec.quantExact=2;spec.quantExponents={position:lattice(prior.POSITION,3),normal:lattice(prior.NORMAL,3),uv:lattice(prior.TEXCOORD_0,2)};
 const q=Object.fromEntries(Object.entries(spec.quantExponents).map(([k,v])=>[k,v.map(x=>2**x)]));
 const res=(src,dst,step)=>dst/step-Math.round(src/step);
 let map=[],fb=0,gn=0,prev=0,pd=[],cd=[],nd=[],ud=[],fallback=keys.map(()=>[]),rawNorm=0,rawUV=0,rawPos=0,maxInt=[0,0,0],zeros=[0,0,0];
 const varint=z=>{while(z>127){map.push((z&127)|128);z>>>=7}map.push(z)};
 for(let i=0;i<n;i++){
  const k=mp[i];let go=g.valid[k]>0,pr=[],nr=[],ur=[],cr=[];
  if(go){for(let j=0;j<3;j++){
   pr.push(res(g.pos[k*3+j],prior.POSITION[i*3+j],q.position[j]));nr.push(res(g.normals[k*3+j],prior.NORMAL[i*3+j],q.normal[j]));cr.push(prior.COLOR_0[i*4+j]-color16(g.color[k*3+j]));
  }for(let j=0;j<2;j++)ur.push(res(j?1-g.uv[k*2+1]:g.uv[k*2]+(seamFlags[i]?g.wrap[k]:0),prior.TEXCOORD_0[i*2+j],q.uv[j]));
   if([...pr,...nr,...ur].some(v=>!Number.isInteger(v)||v< -128||v>127)||cr.some(v=>v< -32768||v>32767)||prior.COLOR_0[i*4+3]!==65535)go=false;
  }
  if(!go){varint(0);for(let j=0;j<4;j++)fallback[j].push(...prior[keys[j]].subarray(i*strides[j],(i+1)*strides[j]));fb++;continue}
  if(seamFlags[i])seams[i>>3]|=1<<(i&7);const d=k-prev;varint(((d<<1)^(d>>31))+1);prev=k;pd.push(...pr);nd.push(...nr);ud.push(...ur);cd.push(...cr);
  for(let j=0;j<3;j++){rawPos=Math.max(rawPos,Math.abs(prior.POSITION[i*3+j]-g.pos[k*3+j]));rawNorm=Math.max(rawNorm,Math.abs(prior.NORMAL[i*3+j]-g.normals[k*3+j]))}for(let j=0;j<2;j++)rawUV=Math.max(rawUV,Math.abs(prior.TEXCOORD_0[i*2+j]-(j?1-g.uv[k*2+1]:g.uv[k*2]+(seamFlags[i]?g.wrap[k]:0))));
  [pr,nr,ur].forEach((a,j)=>{maxInt[j]=Math.max(maxInt[j],...a.map(Math.abs));zeros[j]+=a.filter(x=>x===0).length});gn++;
 }
 const h=Buffer.alloc(12);[n,fb,map.length].forEach((v,i)=>h.writeUInt32LE(v,i*4));const raw=Buffer.concat([h,Buffer.from(map),buf(seams),buf(Int8Array.from(pd)),buf(Int16Array.from(cd)),buf(Int8Array.from(nd)),buf(Int8Array.from(ud)),...fallback.map((a,i)=>buf(Cs[i].from(a)))]);
 const a=decodeMapping(raw,spec),exact=Object.fromEntries(keys.map((k,i)=>[k,buf(a[fields[i]]).equals(buf(prior[k]))]));
 if(Object.values(exact).some(v=>!v))throw Error('exact attr gate '+JSON.stringify(exact));
 const rd=comp(Buffer.from(JSON.stringify(spec))),md=comp(raw),sourceBytes=fs.statSync('../w11/recipes/'+name+'.hide-map.zst').size+fs.statSync('../w11/recipes/'+name+'.hide.deflate').size;
 fs.writeFileSync('recipes/'+name+'.hide.deflate',rd);fs.writeFileSync('recipes/'+name+'.hide-map.deflate',md);
 report.push({name,n,generated:gn,fallback:fb,sourceBytes,recipe:rd.length,map:md.length,total:rd.length+md.length,rawNorm,rawUV,rawPos,exact,quantExponents:spec.quantExponents,maxInt,zeros,recipeSHA:sha(rd),mapSHA:sha(md),decodedSHA:Object.fromEntries(keys.map((k,i)=>[k,sha(buf(a[fields[i]]))]))});console.log(report.at(-1))
}
fs.writeFileSync('recipes/receipt.json',JSON.stringify(report,null,2))
