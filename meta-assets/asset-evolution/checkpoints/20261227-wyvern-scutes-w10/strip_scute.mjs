import fs from'node:fs';import path from'node:path';import crypto from'node:crypto';
const input='../w9/proc-models',out='proc-models';fs.mkdirSync(out+'/geometry',{recursive:true});const names=['Ironback','Needlewing','Crownback','Reedclaw'],receipt=[];
for(const name of names){const file=name+'-Animated-Atlas.gltf',orig=JSON.parse(fs.readFileSync(input+'/'+file)),j=structuredClone(orig),bin=fs.readFileSync(input+'/'+orig.buffers[0].uri);
 const horn=orig.meshes.find(m=>m.name==='Osteoderms').primitives[0],selected=new Map(Object.entries(horn.attributes).map(([k,ai])=>[orig.accessors[ai].bufferView,{k,ai}]));
 if(selected.size!==6)throw Error('expected unique horn attribute views');
 const oldViews=new Set(Object.values(orig.extras.METAHornRecipe.views).map(x=>x.view));const chunks=[];let len=0,removed=0;const add=b=>{const pad=(-len)&3;if(pad){chunks.push(Buffer.alloc(pad));len+=pad}const off=len;chunks.push(b);len+=b.length;return off};
 for(let i=0;i<orig.bufferViews.length;i++){
  const v=orig.bufferViews[i],dst=j.bufferViews[i],e=v.extensions?.EXT_meshopt_compression;
  if(oldViews.has(i))continue;
  if(selected.has(i)){if(!e)throw Error('expected compressed input');removed+=e.byteLength;j.bufferViews[i]={buffer:0,byteOffset:0,byteLength:v.byteLength};continue}
  if(e){const raw=bin.subarray(e.byteOffset||0,(e.byteOffset||0)+e.byteLength);dst.extensions.EXT_meshopt_compression.byteOffset=add(raw);}
  else{const raw=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);dst.byteOffset=add(raw);}
 }
 j.buffers[0].byteLength=len;j.extras={...j.extras,METAScuteRecipe:{name,views:Object.fromEntries([...selected].map(([i,v])=>[v.k,{view:i,accessor:v.ai}]))}};
 const bb=Buffer.concat(chunks);
 // Confirm every packed non-generated view remains exactly identical.
 let exact=0;for(let i=0;i<orig.bufferViews.length;i++)if(!selected.has(i)&&!oldViews.has(i)){
 const a=orig.bufferViews[i],b=j.bufferViews[i],e=a.extensions?.EXT_meshopt_compression,f=b.extensions?.EXT_meshopt_compression;
 const old=e?bin.subarray(e.byteOffset,e.byteOffset+e.byteLength):bin.subarray(a.byteOffset,a.byteOffset+a.byteLength);
 const neu=f?bb.subarray(f.byteOffset,f.byteOffset+f.byteLength):bb.subarray(b.byteOffset,b.byteOffset+b.byteLength);
 if(!old.equals(neu))throw Error('unprotected data changed');exact++}
 fs.writeFileSync(out+'/'+j.buffers[0].uri,bb);fs.writeFileSync(out+'/'+file,JSON.stringify(j));
 const r={name,beforeBin:bin.length,afterBin:bb.length,removedSourceViewsBytes:removed,exactOtherViews:exact,generatedViews:6,rawModelRecipeBinSHA:crypto.createHash('sha256').update(bb).digest('hex')};receipt.push(r);console.log(r)
}
fs.writeFileSync(out+'/receipt.json',JSON.stringify(receipt,null,2))
