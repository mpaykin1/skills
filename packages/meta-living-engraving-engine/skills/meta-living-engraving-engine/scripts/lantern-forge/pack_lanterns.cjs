/* Atlas Lithium exact shared map + native Google? Meshoptimizer 0.25.0 codec.
 No vertex quantization or reorder; preserves all material/opacity/transmission/emissive factors and geometry.
 Decodes each compressed buffer and reconstructs original entire GLB byte-for-byte. */
const fs=require('fs'),path=require('path'),crypto=require('crypto'),{MeshoptEncoder:E,MeshoptDecoder:D}=require('./deps/node_modules/meshoptimizer'),validator=require('./deps/node_modules/gltf-validator');
function sha(b){return crypto.createHash('sha256').update(b).digest('hex')}
function parse(p){let b=fs.readFileSync(p),n=b.readUInt32LE(12);return [JSON.parse(b.toString('utf8',20,20+n)),b.subarray(n+28),b]}
const SZ={5126:4,5125:4,5123:2,5121:1},Q={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
(async()=>{
 await Promise.all([E.ready,D.ready]);let dir='exact-shared',names=['vesper-19','vesper-26','briar-83','briar-102','foundry-109','foundry-144'];fs.mkdirSync(dir,{recursive:true});fs.mkdirSync('validators',{recursive:true});fs.mkdirSync('decoded-masters',{recursive:true});
 let receipt={codec:'actual Meshoptimizer 0.25.0, no compression quantization or reordering',sharedMaps:3,models:[],geometryBytesBefore:0,geometryBytesAfter:0,originalGLBsBytes:0,exactSharedBytes:0};
 let atlas=null;
 for(let name of names){
  const p='masters/'+name+'-high.glb',[j,b,raw]=parse(p),orig=JSON.parse(JSON.stringify(j)),ims=new Map(j.images.map((x,i)=>[x.bufferView,i])),indices=new Set(j.meshes.flatMap(x=>x.primitives.map(p=>p.indices)));
  let remap=new Map(),views=[],chunks=[],len=0,virtual=0,decoded=Buffer.alloc(b.length),mapHashes=[];
  function add(q){let pad=(4-len%4)%4;if(pad){chunks.push(Buffer.alloc(pad));len+=pad}let z=len;chunks.push(q);len+=q.length;return z}
  for(let k=0;k<orig.bufferViews.length;k++){
   let v=orig.bufferViews[k],src=b.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);
   if(ims.has(k)){
    let n=ims.get(k),f='shared-'+['albedo','orm','normal'][n]+'.png';mapHashes[n]=sha(src);if(!atlas){fs.writeFileSync(dir+'/'+f,src);receipt.exactSharedBytes+=src.length}j.images[n]={uri:f};src.copy(decoded,v.byteOffset||0);continue
   }
   let ai=orig.accessors.findIndex(x=>x.bufferView===k),a=orig.accessors[ai],stride=SZ[a.componentType]*Q[a.type],mode=indices.has(ai)?'INDICES':'ATTRIBUTES';
   if(!a||a.byteOffset||v.byteStride||stride*a.count!==src.length||stride%4)throw Error('unexpected accessor layout');
   let enc=Buffer.from(E.encodeGltfBuffer(new Uint8Array(src),a.count,stride,mode)),out=new Uint8Array(src.length);D.decodeGltfBuffer(out,a.count,stride,enc,mode,'NONE');if(!Buffer.from(out).equals(src))throw Error('meshopt non-exact '+name+' '+k);
   Buffer.from(out).copy(decoded,v.byteOffset||0);let vv={...v,buffer:1,byteOffset:virtual,extensions:{EXT_meshopt_compression:{buffer:0,byteOffset:add(enc),byteLength:enc.length,byteStride:stride,count:a.count,mode,filter:'NONE'}}};virtual+=v.byteLength;remap.set(k,views.length);views.push(vv);receipt.geometryBytesBefore+=src.length;receipt.geometryBytesAfter+=enc.length
  }
  const reconstructed=Buffer.concat([raw.subarray(0,raw.length-b.length),decoded]);if(!decoded.equals(b)||!reconstructed.equals(raw))throw Error('full GLB reconstruct fail '+name);fs.writeFileSync('decoded-masters/'+name+'-high.glb',reconstructed);
  if(atlas&&JSON.stringify(mapHashes)!==JSON.stringify(atlas))throw Error('maps differ');if(!atlas)atlas=mapHashes;
  j.bufferViews=views;j.accessors.forEach(a=>a.bufferView=remap.get(a.bufferView));let bin=Buffer.concat(chunks),bf=name+'.bin';j.buffers=[{byteLength:bin.length,uri:bf},{byteLength:virtual,extensions:{EXT_meshopt_compression:{fallback:true}}}];j.extensionsUsed=[...(orig.extensionsUsed||[]),'EXT_meshopt_compression'];j.extensionsRequired=['EXT_meshopt_compression'];let js=Buffer.from(JSON.stringify(j));fs.writeFileSync(dir+'/'+bf,bin);fs.writeFileSync(dir+'/'+name+'.gltf',js);
  let val=await validator.validateBytes(new Uint8Array(raw),{uri:name+'.glb',maxIssues:1000});let va=await validator.validateString(js.toString(),{uri:name+'.gltf',externalResourceFunction:u=>Promise.resolve(new Uint8Array(fs.readFileSync(path.join(dir,decodeURIComponent(u)))))});fs.writeFileSync('validators/'+name+'-source.json',JSON.stringify(val,null,2));fs.writeFileSync('validators/'+name+'-shared.json',JSON.stringify(va,null,2));if(val.issues.numErrors||va.issues.numErrors)throw Error('Khronos errors '+name);
  let q={name,source_sha256:sha(raw),source_bytes:raw.length,packed_geometry_bin:bin.length,packed_gltf_json:js.length,source_restored_exact:true,all_material_params_exact:JSON.stringify(orig.materials)===JSON.stringify(j.materials),source_validator_errors:val.issues.numErrors,source_validator_warnings:val.issues.numWarnings,shared_validator_errors:va.issues.numErrors,shared_validator_warnings:va.issues.numWarnings,triangles:orig.meshes[0].primitives.reduce((n,p)=>n+orig.accessors[p.indices].count/3,0)};receipt.models.push(q);receipt.originalGLBsBytes+=raw.length;receipt.exactSharedBytes+=bin.length+js.length;console.log(q)
 }
 receipt.sharedMapHashes=atlas;receipt.reductionPct=100*(1-receipt.exactSharedBytes/receipt.originalGLBsBytes);receipt.geometryReductionPct=100*(1-receipt.geometryBytesAfter/receipt.geometryBytesBefore);fs.writeFileSync(dir+'/receipt.json',JSON.stringify(receipt,null,2));console.log(receipt)
})().catch(e=>{console.error(e);process.exit(1)});
