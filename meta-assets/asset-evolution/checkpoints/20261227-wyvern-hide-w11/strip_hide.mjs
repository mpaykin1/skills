import fs from 'node:fs';import crypto from 'node:crypto';
const input='../w10/proc-models',out='proc-models';fs.mkdirSync(out+'/geometry',{recursive:true});let receipts=[];
for(const name of ['Ironback','Needlewing','Crownback','Reedclaw']){
 const file=name+'-Animated-Atlas.gltf',orig=JSON.parse(fs.readFileSync(input+'/'+file)),j=structuredClone(orig),bin=fs.readFileSync(input+'/'+orig.buffers[0].uri),pr=orig.meshes.find(m=>m.name==='Hide').primitives[0];
 const chosen=['POSITION','NORMAL','TEXCOORD_0','COLOR_0'],selected=new Map(chosen.map(k=>[orig.accessors[pr.attributes[k]].bufferView,{k,ai:pr.attributes[k]}]));if(selected.size!==4)throw Error('invalid unique attributes');
 const oldViews=new Set([...Object.values(orig.extras.METAHornRecipe.views),...Object.values(orig.extras.METAScuteRecipe.views)].map(x=>x.view));const chunks=[];let len=0,removed=0;
 const add=b=>{const pad=(-len)&3;if(pad){chunks.push(Buffer.alloc(pad));len+=pad}let off=len;chunks.push(b);len+=b.length;return off};
 for(let i=0;i<orig.bufferViews.length;i++){
  const v=orig.bufferViews[i],dst=j.bufferViews[i],e=v.extensions?.EXT_meshopt_compression;if(oldViews.has(i))continue;
  if(selected.has(i)){if(!e)throw Error('expected compressed input');removed+=e.byteLength;j.bufferViews[i]={buffer:0,byteOffset:0,byteLength:v.byteLength};continue;}
  if(e){const raw=bin.subarray(e.byteOffset||0,(e.byteOffset||0)+e.byteLength);dst.extensions.EXT_meshopt_compression.byteOffset=add(raw)}
  else{const raw=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);dst.byteOffset=add(raw)}
 }
 j.buffers[0].byteLength=len;j.extras={...j.extras,METAHideRecipe:{name,views:Object.fromEntries([...selected].map(([i,v])=>[v.k,{view:i,accessor:v.ai}]))}};
 const bb=Buffer.concat(chunks);let exact=0;
 for(let i=0;i<orig.bufferViews.length;i++)if(!selected.has(i)&&!oldViews.has(i)){
  const a=orig.bufferViews[i],b=j.bufferViews[i],e=a.extensions?.EXT_meshopt_compression,f=b.extensions?.EXT_meshopt_compression;
  const old=e?bin.subarray(e.byteOffset,e.byteOffset+e.byteLength):bin.subarray(a.byteOffset,a.byteOffset+a.byteLength);
  const neu=f?bb.subarray(f.byteOffset,f.byteOffset+f.byteLength):bb.subarray(b.byteOffset,b.byteOffset+b.byteLength);
  if(!old.equals(neu))throw Error('protected buffer changed');exact++;
 }
 if(JSON.stringify(orig.animations)!==JSON.stringify(j.animations)||JSON.stringify(orig.nodes)!==JSON.stringify(j.nodes)||JSON.stringify(orig.skins)!==JSON.stringify(j.skins))throw Error('rig/animations metadata changed');
 fs.writeFileSync(out+'/'+j.buffers[0].uri,bb);fs.writeFileSync(out+'/'+file,JSON.stringify(j));let r={name,beforeBin:bin.length,afterBin:bb.length,removedSourceBytes:removed,exactOtherViews:exact,generatedViews:4,exactRigAnimationMetadata:true,packedSHA:crypto.createHash('sha256').update(bb).digest('hex')};receipts.push(r);console.log(r)
}
fs.writeFileSync(out+'/receipt.json',JSON.stringify(receipts,null,2))
