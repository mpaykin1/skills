import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {createRequire} from 'node:module';
const require=createRequire(new URL('./deps/package.json',import.meta.url));
const {Document}=require('@gltf-transform/core');
const {resample}=require('@gltf-transform/functions');
const {MeshoptEncoder:E,MeshoptDecoder:D}=require('meshoptimizer');
await Promise.all([E.ready,D.ready]);
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const assert=(ok,m)=>{if(!ok)throw Error(m)};
const dirname=path.dirname(new URL(import.meta.url).pathname);
const source=path.resolve(dirname,'../shared-q98');
const output=path.resolve(dirname,process.argv[2]||'strict');fs.mkdirSync(path.join(output,'geometry'),{recursive:true});
if(!fs.existsSync(path.join(output,'textures')))fs.symlinkSync(path.join(source,'textures'),path.join(output,'textures'),'dir');
const bits=Number(process.argv[4]||0); const tol=Number(process.argv[3]||'0.0001'); const criticalTol=Math.min(tol,0.000001);
assert(Number.isFinite(tol)&&tol>=0&&tol<=.001,'unsafe tolerance');
const names=['Ironback','Needlewing','Crownback','Reedclaw'];
const receipts=[];
for(const name of names){
 const file=name+'-Animated-Atlas.gltf',old=JSON.parse(fs.readFileSync(path.join(source,file)));const j=structuredClone(old);
 const raw=fs.readFileSync(path.join(source,old.buffers[0].uri));
 const getV=i=>{const v=old.bufferViews[i];const m=v.extensions?.EXT_meshopt_compression;if(m){assert(m.buffer===0,'compressed buffer');const d=new Uint8Array(m.count*m.byteStride);D.decodeGltfBuffer(d,m.count,m.byteStride,raw.subarray(m.byteOffset,m.byteOffset+m.byteLength),m.mode,m.filter||'NONE');return Buffer.from(d)}assert(v.buffer===0,'unexpected view');return raw.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)};
 const getA=i=>{const a=old.accessors[i];assert(a.componentType===5126&&!a.sparse&&!a.normalized&&!a.byteOffset,'unsupported animation accessor');const d=getV(a.bufferView);return new Float32Array(d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength))};
 const motionA=new Set(old.animations.flatMap(a=>a.samplers.flatMap(s=>[s.input,s.output]))),motionV=new Set([...motionA].map(i=>old.accessors[i].bufferView));
 const protectedRefs=new Set();for(const m of old.meshes)for(const p of m.primitives){if(p.indices!=null)protectedRefs.add(p.indices);for(const a of Object.values(p.attributes))protectedRefs.add(a);for(const t of p.targets||[])for(const a of Object.values(t))protectedRefs.add(a)}for(const s of old.skins)protectedRefs.add(s.inverseBindMatrices);
 for(const i of protectedRefs)assert(!motionA.has(i),'animation used by mesh/skin');
 for(let i=0;i<old.accessors.length;i++)if(!motionA.has(i))assert(!motionV.has(old.accessors[i].bufferView),'shared protected view');
 const chunks=[];let len=0,virt=0;const add=b=>{const padding=(-len)&3;if(padding){chunks.push(Buffer.alloc(padding));len+=padding}const off=len;chunks.push(b);len+=b.length;return off};
 const views=[],vmap=new Map(),accessors=[],amap=new Map();
 for(let i=0;i<old.bufferViews.length;i++)if(!motionV.has(i)){
  const v=structuredClone(old.bufferViews[i]),e=v.extensions?.EXT_meshopt_compression;
  if(e){const data=raw.subarray(e.byteOffset,e.byteOffset+e.byteLength);e.byteOffset=add(data);virt=(virt+3)&~3;v.byteOffset=virt;v.buffer=1;virt+=v.byteLength;}else {v.byteOffset=add(getV(i));v.buffer=0;}
  vmap.set(i,views.length);views.push(v);
 }
 for(let i=0;i<old.accessors.length;i++)if(!motionA.has(i)){const a=structuredClone(old.accessors[i]);a.bufferView=vmap.get(a.bufferView);amap.set(i,accessors.length);accessors.push(a)}
 for(const m of j.meshes)for(const p of m.primitives){if(p.indices!=null)p.indices=amap.get(p.indices);for(const k of Object.keys(p.attributes))p.attributes[k]=amap.get(p.attributes[k]);for(const t of p.targets||[])for(const k of Object.keys(t))t[k]=amap.get(t[k]);}
 for(const s of j.skins)s.inverseBindMatrices=amap.get(s.inverseBindMatrices);
 for(const im of j.images)if(im.bufferView!==undefined)im.bufferView=vmap.get(im.bufferView);
 const dedup=new Map();let newAnimBytes=0;const create=(array,srcMeta,quatBits=0)=>{
  const data=Buffer.from(array.buffer,array.byteOffset,array.byteLength);
  const n={SCALAR:1,VEC3:3,VEC4:4}[srcMeta.type];assert(n&&data.length%(n*4)===0,'invalid data');
  const key=srcMeta.type+':'+quatBits+':'+hash(data);if(dedup.has(key))return dedup.get(key);
  if(quatBits){
   const packed=E.encodeFilterQuat(array,array.length/4,8,quatBits),e=Buffer.from(E.encodeGltfBuffer(packed,array.length/4,8,'ATTRIBUTES'));
   const v={buffer:1,byteOffset:(virt+3)&~3,byteLength:array.length*2,extensions:{EXT_meshopt_compression:{buffer:0,byteOffset:add(e),byteLength:e.length,byteStride:8,count:array.length/4,mode:'ATTRIBUTES',filter:'QUATERNION'}}};
   virt=v.byteOffset+v.byteLength;newAnimBytes+=e.length;
   const a={...srcMeta,bufferView:views.length,count:array.length/4,componentType:5122,normalized:true};delete a.min;delete a.max;
   const ai=accessors.length;views.push(v);accessors.push(a);dedup.set(key,ai);return ai;
  }
  let e=Buffer.from(E.encodeGltfBuffer(new Uint8Array(data),array.length/n,n*4,'ATTRIBUTES'));
  const v={buffer:0,byteOffset:0,byteLength:data.length};
  if(e.length+150<data.length){const d=new Uint8Array(data.length);D.decodeGltfBuffer(d,array.length/n,n*4,e,'ATTRIBUTES','NONE');assert(Buffer.from(d).equals(data),'meshopt reencode error');v.buffer=1;v.byteOffset=(virt+3)&~3;virt=v.byteOffset+v.byteLength;v.extensions={EXT_meshopt_compression:{buffer:0,byteOffset:add(e),byteLength:e.length,byteStride:n*4,count:array.length/n,mode:'ATTRIBUTES',filter:'NONE'}};newAnimBytes+=e.length}
  else{v.byteOffset=add(data);newAnimBytes+=data.length}
  const a={...srcMeta,bufferView:views.length,count:array.length/n};if(srcMeta.min||srcMeta.max){const min=Array(n).fill(Infinity),max=Array(n).fill(-Infinity);for(let i=0;i<array.length;i++){min[i%n]=Math.min(min[i%n],array[i]);max[i%n]=Math.max(max[i%n],array[i])}a.min=min;a.max=max}
  const ai=accessors.length;views.push(v);accessors.push(a);dedup.set(key,ai);return ai;
 };
 const clips=[];for(let ai=0;ai<old.animations.length;ai++){
  const a=old.animations[ai],b=j.animations[ai];let inKeys=0,outKeys=0;const trackReceipts=[];
  for(let si=0;si<a.samplers.length;si++){
   const s=a.samplers[si],target=a.channels.find(c=>c.sampler===si).target;
   const t=getA(s.input),v=getA(s.output); const critical=/Digit|Carpus|Radius|Humerus|Claws|Hock|Tibia|Haunch|Chest|Skull|Mandible|Grip|Step|Seat|Spur|Neck|Tail/i.test(old.nodes[target.node].name||'');
   let times=t,values=v;
   const applied=target.path==='weights'||target.path==='translation'?null:(critical?criticalTol:tol);
   if(applied!==null&&s.interpolation==='LINEAR'){
    const doc=new Document(),buf=doc.createBuffer(),node=doc.createNode(),anim=doc.createAnimation(a.name);
    const input=doc.createAccessor().setType('SCALAR').setBuffer(buf).setArray(t),out=doc.createAccessor().setType(old.accessors[s.output].type).setBuffer(buf).setArray(v);
    const smp=doc.createAnimationSampler().setInterpolation('LINEAR').setInput(input).setOutput(out);const channel=doc.createAnimationChannel().setTargetNode(node).setTargetPath(target.path).setSampler(smp);anim.addSampler(smp).addChannel(channel);
    await doc.transform(resample({tolerance:applied,cleanup:false}));times=smp.getInput().getArray();values=smp.getOutput().getArray();
   }
   assert(times[0]===t[0]&&times.at(-1)===t.at(-1),'duration changed');
   assert(times.length<=t.length,'key count increased');
   b.samplers[si].input=create(times,old.accessors[s.input]);b.samplers[si].output=create(values,old.accessors[s.output],bits&&target.path==='rotation'?(critical?16:bits):0);
   if(target.path==='weights'||target.path==='translation'){assert(Buffer.from(times.buffer,times.byteOffset,times.byteLength).equals(Buffer.from(t.buffer,t.byteOffset,t.byteLength)),'exact times');assert(Buffer.from(values.buffer,values.byteOffset,values.byteLength).equals(Buffer.from(v.buffer,v.byteOffset,v.byteLength)),'exact contacts/morph');}
   inKeys+=t.length;outKeys+=times.length;trackReceipts.push({node:old.nodes[target.node].name,path:target.path,in:t.length,out:times.length,tolerance:applied,quatBits:bits&&target.path==='rotation'?(critical?16:bits):0});
  }clips.push({name:a.name,inKeys,outKeys,tracks:trackReceipts})
 }
 j.accessors=accessors;j.bufferViews=views;j.buffers=[{byteLength:len,uri:old.buffers[0].uri},{byteLength:virt,extensions:{EXT_meshopt_compression:{fallback:true}}}];
 fs.writeFileSync(path.join(output,old.buffers[0].uri),Buffer.concat(chunks));const json=JSON.stringify(j);fs.writeFileSync(path.join(output,file),json);
 const oldAnimBytes=[...motionV].reduce((n,i)=>n+(old.bufferViews[i].extensions?.EXT_meshopt_compression?.byteLength||old.bufferViews[i].byteLength),0);
 const rec={name,sourceRaw:raw.length+fs.statSync(path.join(source,file)).size,candidateRaw:len+Buffer.byteLength(json),oldAnimBytes,newAnimBytes,protectedViews:vmap.size,clips,sourceSHA:hash(raw),candidateSHA:hash(Buffer.concat(chunks))};
 receipts.push(rec);console.log(name,oldAnimBytes,newAnimBytes,'raw',rec.sourceRaw,rec.candidateRaw,clips.map(c=>[c.inKeys,c.outKeys])); 
}
fs.writeFileSync(path.join(output,'resample-receipt.json'),JSON.stringify({tolerance:tol,criticalTol,receipts},null,2));
