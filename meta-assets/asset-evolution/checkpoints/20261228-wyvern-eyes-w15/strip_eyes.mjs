import fs from'node:fs';import crypto from'node:crypto';const input='../w14/proc-models',out='proc-models';fs.mkdirSync(out+'/geometry',{recursive:true});const sha=b=>crypto.createHash('sha256').update(b).digest('hex');let receipts=[];
for(const name of ['Ironback','Needlewing','Crownback','Reedclaw']){
 const file=name+'-Animated-Atlas.gltf',orig=JSON.parse(fs.readFileSync(input+'/'+file)),j=structuredClone(orig),bin=fs.readFileSync(input+'/'+orig.buffers[0].uri),selected=new Map(),views={};
 for(const mesh of ['Iris','Cornea']){
  const pr=orig.meshes.find(m=>m.name===mesh).primitives[0];views[mesh]={};for(const k of ['POSITION','NORMAL','TEXCOORD_0','COLOR_0','JOINTS_0','WEIGHTS_0']){const ai=pr.attributes[k],view=orig.accessors[ai].bufferView;views[mesh][k]={view,accessor:ai};selected.set(view,{mesh,k,ai})}
 }
 if(selected.size!==12)throw Error('expected 12 unique eye attrs');
 const oldViews=new Set([...['METAHornRecipe','METAScuteRecipe','METAHideRecipe','METASailRecipe'].flatMap(k=>Object.values(orig.extras[k].views)).map(x=>x.view),...orig.extras.METAMorphRecipe.fields.map(x=>x.view)]);let len=0,removed=0,chunks=[];
 const add=b=>{const pad=(-len)&3;if(pad){chunks.push(Buffer.alloc(pad));len+=pad}const off=len;chunks.push(b);len+=b.length;return off};
 for(let i=0;i<orig.bufferViews.length;i++){
  const v=orig.bufferViews[i],dst=j.bufferViews[i],e=v.extensions?.EXT_meshopt_compression;if(oldViews.has(i))continue;
  if(selected.has(i)){if(!e)throw Error('missing original eye compressed view');removed+=e.byteLength;j.bufferViews[i]={buffer:0,byteOffset:0,byteLength:v.byteLength};continue}
  if(e)dst.extensions.EXT_meshopt_compression.byteOffset=add(bin.subarray(e.byteOffset||0,(e.byteOffset||0)+e.byteLength));else dst.byteOffset=add(bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength))
 }
 j.buffers[0].byteLength=len;j.extras={...j.extras,METAEyeRecipe:{name,views}};const bb=Buffer.concat(chunks);let exact=0;
 for(let i=0;i<orig.bufferViews.length;i++)if(!selected.has(i)&&!oldViews.has(i)){
  const a=orig.bufferViews[i],b=j.bufferViews[i],e=a.extensions?.EXT_meshopt_compression,f=b.extensions?.EXT_meshopt_compression,old=e?bin.subarray(e.byteOffset,e.byteOffset+e.byteLength):bin.subarray(a.byteOffset||0,(a.byteOffset||0)+a.byteLength),neu=f?bb.subarray(f.byteOffset,f.byteOffset+f.byteLength):bb.subarray(b.byteOffset||0,(b.byteOffset||0)+b.byteLength);if(!old.equals(neu))throw Error('protected original view changed');exact++;
 }
 if(!['nodes','skins','animations','meshes','materials','accessors'].every(k=>JSON.stringify(orig[k])===JSON.stringify(j[k])))throw Error('source metadata changed');
 fs.writeFileSync(out+'/'+file,JSON.stringify(j));fs.writeFileSync(out+'/'+j.buffers[0].uri,bb);
 const r={name,beforeBin:bin.length,afterBin:bb.length,removedPackedBytes:removed,exactOtherViews:exact,generatedViews:12,rigMetadataExact:true,packedSHA:sha(bb)};receipts.push(r);console.log(r)
}
fs.writeFileSync(out+'/receipt.json',JSON.stringify(receipts,null,2));
