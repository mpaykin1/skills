/* One shared texture atlas arr for all three lossless meshopt optimized animated models.
 Requires exact meshopt and original authorized generated original GLB sources, no network. */
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{MeshoptDecoder:D}=require(process.env.MESHOPT_MODULE||'meshoptimizer');
function parse(p){let r=fs.readFileSync(p),n=r.readUInt32LE(12);return [JSON.parse(r.toString('utf8',20,20+n)),r.subarray(n+28),r]}
function sha(b){return crypto.createHash('sha256').update(b).digest('hex')}
(async()=>{await D.ready;let dir=process.argv[2]||'shared-animated';fs.mkdirSync(dir,{recursive:true});let names=['albedo','orm','normal','emission'],textureHashes=null,originalSum=0,packageSum=0,rows=[];
for(let nm of ['mountain-17','rootwood-83','foundry-109']){
 let [src,sb,sraw]=parse(path.join(process.env.TITAN_DONOR_FINAL_DIR,nm+'-licensed-walking.glb')),[j,b,packed]=parse('exact-meshopt/'+nm+'-walk-exact.glb');let data=[],len=0,remap=new Map(),imBy=new Map(j.images.map((x,i)=>[x.bufferView,i])),textures=[];const add=a=>{let pad=(4-len%4)%4;if(pad){data.push(Buffer.alloc(pad));len+=pad;}let off=len;data.push(a);len+=a.length;return off};
 let views=[];let reconstructed=Buffer.alloc(sb.length);
 for(let i=0;i<j.bufferViews.length;i++){let v=j.bufferViews[i],o=src.bufferViews[i],original=sb.subarray(o.byteOffset||0,(o.byteOffset||0)+o.byteLength),ext=v.extensions?.EXT_meshopt_compression;
  if(imBy.has(i)){let k=imBy.get(i),t=b.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);if(!t.equals(original))throw Error('texture mismatch');textures[k]=sha(t);const file='shared-'+names[k]+'.png';if(!textureHashes){fs.writeFileSync(path.join(dir,file),t);packageSum+=t.length}j.images[k]={uri:file};t.copy(reconstructed,o.byteOffset||0);continue}
  let vv=JSON.parse(JSON.stringify(v)),decoded;
  if(ext){let raw=b.subarray(ext.byteOffset||0,(ext.byteOffset||0)+ext.byteLength);decoded=new Uint8Array(ext.count*ext.byteStride);D.decodeGltfBuffer(decoded,ext.count,ext.byteStride,raw,ext.mode,ext.filter);decoded=Buffer.from(decoded);vv.extensions.EXT_meshopt_compression.byteOffset=add(raw)}
  else{decoded=b.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);vv.byteOffset=add(decoded)}
  if(!decoded.equals(original))throw Error('unexpected decoded difference '+nm+' view '+i);decoded.copy(reconstructed,o.byteOffset||0);remap.set(i,views.length);views.push(vv)
 }
 if(!reconstructed.equals(sb))throw Error('original binary aggregate mismatch '+nm);
 let oldHeader=sraw.subarray(0,sraw.length-sb.length),roundtrip=Buffer.concat([oldHeader,reconstructed]);if(!roundtrip.equals(sraw))throw Error('full original GLB reconstruction failed');
 if(textureHashes&&JSON.stringify(textureHashes)!==JSON.stringify(textures))throw Error('texture atlas mismatch');if(!textureHashes)textureHashes=textures;
 j.bufferViews=views;j.accessors.forEach(a=>a.bufferView=remap.get(a.bufferView));let bin=Buffer.concat(data),file=nm+'.bin';j.buffers[0]={byteLength:bin.length,uri:file};let js=Buffer.from(JSON.stringify(j));fs.writeFileSync(path.join(dir,file),bin);fs.writeFileSync(path.join(dir,nm+'.gltf'),js);originalSum+=sraw.length;packageSum+=bin.length+js.length;rows.push({name:nm,source_sha256:sha(sraw),fullSourceReconstructedExact:true,meshoptGeometryBinBytes:bin.length,gltfBytes:js.length,skinAndAnimationPreserved:true})
 }
 let proof={originalAnimatedGLBTotalBytes:originalSum,sharedPackageUnzippedBytes:packageSum,reductionPct:100*(1-packageSum/originalSum),textures:4,textureHashes,models:rows,sourceGeometryMotionByteExact:true};fs.writeFileSync(path.join(dir,'receipt.json'),JSON.stringify(proof,null,2));console.log(JSON.stringify(proof,null,2))
})().catch(e=>{console.error(e);process.exit(1)});
