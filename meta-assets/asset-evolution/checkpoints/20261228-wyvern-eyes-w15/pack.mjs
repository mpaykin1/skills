import fs from'node:fs';import zlib from'node:zlib';import crypto from'node:crypto';import{generateEyes,color16}from'./generate_eyes.mjs';import{decodeEyes}from'./codec.mjs';
const arr=(b,C)=>new C(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)),buf=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function lattice(a,stride){return Array.from({length:stride},(_,j)=>{for(let exp=0;exp>=-30;exp--){const q=2**exp;let ok=true;for(let i=j;i<a.length;i+=stride)if(!Number.isInteger(a[i]/q)){ok=false;break}if(ok)return exp}throw Error('not on quantized source lattice')})}
let report=[];
for(const name of ['Ironback','Needlewing','Crownback','Reedclaw'])for(const mesh of ['Iris','Cornea']){
 const key=name+'-'+mesh,orig=JSON.parse(fs.readFileSync('capture/'+name.toLowerCase()+'-'+mesh+'.json')),spec={mesh,sourceVertices:orig.sourceVertices,scale:orig.scale,profile:orig.profile,records:orig.records},g=generateEyes(spec);
 const keys=['POSITION','TEXCOORD_0','COLOR_0','NORMAL','JOINTS_0','WEIGHTS_0'],Cs=[Float32Array,Float32Array,Uint16Array,Float32Array,Uint8Array,Float32Array],fields=['positions','texcoords','colors','normals','joints','weights'],prior=Object.fromEntries(keys.map((k,i)=>[fields[i],arr(fs.readFileSync('target/'+key+'-'+k+'.bin'),Cs[i])])),n=prior.positions.length/3;
 const mp=arr(fs.readFileSync('capture/'+key+'.map.u32'),Uint32Array),seamFlags=fs.readFileSync('capture/'+key+'.seam.u8'),seams=new Uint8Array(Math.ceil(n/8));spec.quantExponents={position:lattice(prior.positions,3),normal:lattice(prior.normals,3),uv:lattice(prior.texcoords,2)};const q=Object.fromEntries(Object.entries(spec.quantExponents).map(([k,v])=>[k,v.map(x=>2**x)]));
 const res=(x,d,s)=>d/s-Math.round(x/s),map=[],pd=[],ud=[],nd=[],cd=[],fp=[],fu=[],fc=[],fn=[];let generated=0,raw=0,prev=0,max=[0,0,0,0];
 const vint=z=>{while(z>127){map.push((z&127)|128);z>>>=7}map.push(z)};
 for(let i=0;i<n;i++){
  let k=mp[i],go=!!g.valid[k],a=[],b=[],c=[],d=[];
  if(go){for(let j=0;j<3;j++){a.push(res(g.pos[k*3+j],prior.positions[i*3+j],q.position[j]));b.push(res(g.normals[k*3+j],prior.normals[i*3+j],q.normal[j]));c.push(prior.colors[i*4+j]-color16(g.color[k*3+j]))}for(let j=0;j<2;j++)d.push(res(j?1-g.uv[k*2+1]:g.uv[k*2]+(seamFlags[i]?g.wrap[k]:0),prior.texcoords[i*2+j],q.uv[j]));if([...a,...d].some(x=>!Number.isInteger(x)||x< -128||x>127)||[...b,...c].some(x=>!Number.isInteger(x)||x< -32768||x>32767)||prior.colors[i*4+3]!==65535)go=false}
  if(!go){vint(0);fp.push(...prior.positions.subarray(i*3,i*3+3));fu.push(...prior.texcoords.subarray(i*2,i*2+2));fc.push(...prior.colors.subarray(i*4,i*4+4));fn.push(...prior.normals.subarray(i*3,i*3+3));raw++;continue}
  if(seamFlags[i])seams[i>>3]|=1<<(i&7);const delta=k-prev;vint(((delta<<1)^(delta>>31))+1);prev=k;pd.push(...a);nd.push(...b);cd.push(...c);ud.push(...d);generated++;[a,b,c,d].forEach((x,j)=>max[j]=Math.max(max[j],...x.map(Math.abs)));
 }
 const h=Buffer.alloc(20);[0x35314559,n,generated,map.length,1].forEach((x,i)=>h.writeUInt32LE(x,i*4));
 const bytes=Buffer.concat([h,Buffer.from(map),buf(seams),buf(Int8Array.from(pd)),buf(Int8Array.from(ud)),buf(Int16Array.from(nd)),buf(Int16Array.from(cd)),buf(Float32Array.from(fp)),buf(Float32Array.from(fu)),buf(Uint16Array.from(fc)),buf(Float32Array.from(fn)),buf(prior.joints),buf(prior.weights)]);
 const a=decodeEyes(bytes,spec),exact=Object.fromEntries(fields.map(k=>[k,buf(prior[k]).equals(buf(a[k]))]));if(Object.values(exact).some(x=>!x))throw Error('W15 attribute mismatch '+key+JSON.stringify(exact));
 const rd=zlib.deflateSync(Buffer.from(JSON.stringify(spec)),{level:9});fs.writeFileSync('recipes/'+key+'.spec.deflate',rd);fs.writeFileSync('recipes/'+key+'.map.raw',bytes);
 const priorPacked=keys.reduce((s,k)=>s+JSON.parse(fs.readFileSync('target/'+key+'-'+k+'.json')).v.extensions.EXT_meshopt_compression.byteLength,0);
 report.push({name,mesh,n,generated,raw,max,quantExponents:spec.quantExponents,oldPackedBytes:priorPacked,rawBytes:bytes.length,specBytes:rd.length,exact,decodedSHA:Object.fromEntries(fields.map(k=>[k,sha(buf(prior[k]))]))});console.log(report.at(-1));
}
fs.writeFileSync('recipes/receipt.json',JSON.stringify(report,null,2));
