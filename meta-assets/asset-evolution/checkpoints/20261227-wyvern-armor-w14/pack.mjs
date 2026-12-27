import fs from'node:fs';import zlib from'node:zlib';import crypto from'node:crypto';
import{readLegacy}from'./extract_legacy.mjs';import{generateScuteExtras,color16}from'./generate_extras.mjs';import{reconstructLegacy,decodeScute14}from'./codec.mjs';import{decodeMapping,decodeSpec}from'../w10/generate_scute.mjs';
const arr=(b,C)=>new C(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),buf=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function lattice(a,stride){return Array.from({length:stride},(_,j)=>{for(let exp=0;exp>=-30;exp--){const q=2**exp;let ok=true;for(let i=j;i<a.length;i+=stride)if(!Number.isInteger(a[i]/q)){ok=false;break}if(ok)return exp}throw Error('not on source lattice')})}
let report=[];
for(const name of ['Ironback','Needlewing','Crownback','Reedclaw']){
 const s=JSON.parse(fs.readFileSync('capture/'+name.toLowerCase()+'.json')),spec={sourceVertices:s.sourceVertices,scale:s.scale,profile:s.profile,records:s.extras};
 const prior=zlib.inflateSync(fs.readFileSync('../w10/recipes/'+name+'.scute-map.deflate')),r=readLegacy(prior),g=generateScuteExtras(spec),n=r.fallback,mp=arr(fs.readFileSync('capture/'+name+'.map.u32'),Uint32Array),seamFlags=fs.readFileSync('capture/'+name+'.seam.u8'),seams=new Uint8Array(Math.ceil(n/8));spec.quantExponents={position:lattice(r.p,3),normal:lattice(r.normals,3),uv:lattice(r.uv,2)};const q=Object.fromEntries(Object.entries(spec.quantExponents).map(([k,v])=>[k,v.map(x=>2**x)]));
 const res=(x,d,s)=>d/s-Math.round(x/s),map=[],pd=[],ud=[],nd=[],cd=[],fp=[],fu=[],fc=[],fn=[];let generated=0,raw=0,prev=0,max=[0,0,0,0];
 const vint=z=>{while(z>127){map.push((z&127)|128);z>>>=7}map.push(z)};
 for(let i=0;i<n;i++){
  let k=mp[i],go=!!g.valid[k],a=[],b=[],c=[],d=[];
  if(go){for(let j=0;j<3;j++){a.push(res(g.pos[k*3+j],r.p[i*3+j],q.position[j]));b.push(res(g.normals[k*3+j],r.normals[i*3+j],q.normal[j]));c.push(r.colors[i*4+j]-color16(g.color[k*3+j]))}for(let j=0;j<2;j++)d.push(res(j?1-g.uv[k*2+1]:g.uv[k*2]+(seamFlags[i]?g.wrap[k]:0),r.uv[i*2+j],q.uv[j]));if([...a,...d].some(x=>!Number.isInteger(x)||x< -128||x>127)||[...b,...c].some(x=>!Number.isInteger(x)||x< -32768||x>32767)||r.colors[i*4+3]!==65535)go=false}
  if(!go){vint(0);fp.push(...r.p.subarray(i*3,i*3+3));fu.push(...r.uv.subarray(i*2,i*2+2));fc.push(...r.colors.subarray(i*4,i*4+4));fn.push(...r.normals.subarray(i*3,i*3+3));raw++;continue}
  if(seamFlags[i])seams[i>>3]|=1<<(i&7);const delta=k-prev;vint(((delta<<1)^(delta>>31))+1);prev=k;pd.push(...a);nd.push(...b);cd.push(...c);ud.push(...d);generated++;[a,b,c,d].forEach((x,j)=>max[j]=Math.max(max[j],...x.map(Math.abs)));
 }
 const h=Buffer.alloc(20);[0x34314353,r.prefix.length,n,generated,map.length].forEach((x,i)=>h.writeUInt32LE(x,i*4));
 const bytes=Buffer.concat([h,buf(r.prefix),Buffer.from(map),buf(seams),buf(Int8Array.from(pd)),buf(Int8Array.from(ud)),buf(Int16Array.from(nd)),buf(Int16Array.from(cd)),buf(Float32Array.from(fp)),buf(Float32Array.from(fu)),buf(Uint16Array.from(fc)),buf(Float32Array.from(fn)),buf(r.joints),buf(r.weights)]);
 const restored=reconstructLegacy(bytes,spec);if(!buf(restored).equals(prior))throw Error('legacy map not exact '+name);
 const oldSpec=zlib.inflateSync(fs.readFileSync('../w10/recipes/'+name+'.scute.deflate')),ref=decodeMapping(prior,decodeSpec(oldSpec)),cand=decodeScute14(bytes,spec,oldSpec),exact=Object.fromEntries(Object.keys(ref).map(k=>[k,buf(ref[k]).equals(buf(cand[k]))]));if(Object.values(exact).some(x=>!x))throw Error('source attribute diff '+name);
 const rd=zlib.deflateSync(Buffer.from(JSON.stringify(spec)),{level:9});fs.writeFileSync('recipes/'+name+'.extras.deflate',rd);fs.writeFileSync('recipes/'+name+'.scute14.raw',bytes);
 report.push({name,sourceFallback:n,generated,raw,max,quantExponents:spec.quantExponents,oldMapBytes:fs.statSync('../w10/recipes/'+name+'.scute-map.deflate').size,oldRawBytes:prior.length,newRawBytes:bytes.length,extraSpecBytes:rd.length,legacyMapExact:sha(prior)===sha(buf(restored)),exactAttributes:exact,decodedSHA:Object.fromEntries(Object.keys(ref).map(k=>[k,sha(buf(ref[k]))]))});console.log(report.at(-1))
}
fs.writeFileSync('recipes/receipt.json',JSON.stringify(report,null,2));
