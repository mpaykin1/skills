import fs from'node:fs';import path from'node:path';import {createRequire} from'node:module';const require=createRequire(new URL('../w7/deps/package.json',import.meta.url));const{MeshoptEncoder:E,MeshoptDecoder:D,MeshoptSimplifier:S}=require('meshoptimizer');await Promise.all([E.ready,D.ready,S.ready]);
const ratio=Number(process.argv[2]||.5),error=Number(process.argv[3]||.001),out=process.argv[4]||'lod50',names=(process.argv[5]||'Ironback').split(',');if(!(ratio>0&&ratio<1&&error>0&&error<=.01))throw Error('invalid ratio/error');
const src='../w7/morph14';fs.mkdirSync(out+'/geometry',{recursive:true});if(!fs.existsSync(out+'/textures'))fs.symlinkSync(path.resolve('../shared-q98/textures'),out+'/textures','dir');
const dims={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},sizes={5121:1,5122:2,5123:2,5125:4,5126:4},assert=(b,m)=>{if(!b)throw Error(m)};
let rec=[];
for(const name of names){
 const file=name+'-Animated-Atlas.gltf',old=JSON.parse(fs.readFileSync(src+'/'+file)),j=structuredClone(old),raw=fs.readFileSync(src+'/'+old.buffers[0].uri);
 function view(i){const v=old.bufferViews[i],e=v.extensions?.EXT_meshopt_compression;if(e){let d=new Uint8Array(e.count*e.byteStride);D.decodeGltfBuffer(d,e.count,e.byteStride,raw.subarray(e.byteOffset,e.byteOffset+e.byteLength),e.mode,e.filter||'NONE');return Buffer.from(d)}assert(v.buffer===0,'buffer');return raw.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)}
 function accessor(i){const a=old.accessors[i];assert(!a.byteOffset&&!a.sparse,'accessor offset or sparse');const d=view(a.bufferView);assert(d.length===a.count*dims[a.type]*sizes[a.componentType],'accessor stride');return d}
 function floats(i){const a=old.accessors[i],b=accessor(i),v=new DataView(b.buffer,b.byteOffset,b.length);return Float32Array.from({length:a.count*dims[a.type]},(_,k)=>{if(a.componentType===5126)return v.getFloat32(k*4,true);if(a.componentType===5123)return v.getUint16(k*2,true)/(a.normalized?65535:1);if(a.componentType===5121)return v.getUint8(k)/(a.normalized?255:1);throw Error('floats unsupported')})}
 const changed=new Map(),meshlog=[];
 const skin=old.skins[0];
 for(const m of j.meshes)for(const p of m.primitives){
  const x=p.attributes,positions=floats(x.POSITION),num=positions.length/3,ii=old.accessors[p.indices],indices=accessor(p.indices),iv=new DataView(indices.buffer,indices.byteOffset,indices.length);
  const index32=Uint32Array.from({length:ii.count},(_,k)=>ii.componentType===5123?iv.getUint16(k*2,true):iv.getUint32(k*4,true));
  const morphs=(p.targets||[]).map(t=>floats(t.POSITION));const nor=floats(x.NORMAL),uv=floats(x.TEXCOORD_0),col=floats(x.COLOR_0),w=floats(x.WEIGHTS_0),jnt=floats(x.JOINTS_0);
  const stride=12+morphs.length*3,attrs=new Float32Array(num*stride),lock=new Uint8Array(num);
  const weights=[.5,.5,.5,1.5,1.5,.15,.15,.15,.3,.3,.3,.3,...morphs.flatMap(()=>[.25,.25,.25])];
  assert(weights.length===stride&&stride<=32,'stride');
  for(let v=0;v<num;v++){const off=v*stride;attrs.set(nor.subarray(v*3,v*3+3),off);attrs.set(uv.subarray(v*2,v*2+2),off+3);attrs.set(col.subarray(v*4,v*4+3),off+5);attrs.set(w.subarray(v*4,v*4+4),off+8);for(let k=0;k<morphs.length;k++)attrs.set(morphs[k].subarray(v*3,v*3+3),off+12+k*3);
    let mx=0,which=0;for(let k=0;k<4;k++)if(w[v*4+k]>mx){mx=w[v*4+k];which=jnt[v*4+k]};const bone=old.nodes[skin.joints[which]]?.name||'';if(mx>.85&&/Claws|Digit[0-9]C|Grip|Step|Eye|Lid|Mandible/i.test(bone))lock[v]=1;
  }
  // Keep small eye/cornea meshes unmodified under near inspection.
  if(['Cornea','Iris'].includes(m.name)){meshlog.push({name:m.name,oldVerts:num,newVerts:num,oldTris:index32.length/3,newTris:index32.length/3,skipped:'eyes'});continue}
  const [simp,err]=S.simplifyWithAttributes(index32,positions,3,attrs,stride,weights,lock,Math.max(3,Math.floor(index32.length*ratio/3)*3),error,['LockBorder']);assert(simp.length>0&&simp.length%3===0&&err<=error*1.02,'invalid simplify');
  const beforeCompact=simp.slice();const [remap,count]=S.compactMesh(simp);const reverse=new Uint32Array(count);let used=0;for(let v=0;v<num;v++){const k=remap[v];if(k!==0xffffffff&&k<count){reverse[k]=v;used++}}assert(used===count,'remap');
  for(let k=0;k<simp.length;k++)assert(reverse[simp[k]]===beforeCompact[k],'compaction triangle changed');
  for(const ai of [...Object.values(x),...(p.targets||[]).flatMap(Object.values)]){
    const a=old.accessors[ai],data=accessor(ai),stride=dims[a.type]*sizes[a.componentType],buf=Buffer.alloc(count*stride);assert(a.count===num,'attr size');
    for(let v=0;v<count;v++)data.copy(buf,v*stride,reverse[v]*stride,(reverse[v]+1)*stride);
    changed.set(a.bufferView,{ai,buf,count,stride,mode:'ATTRIBUTES'});
  }
  let newIndexType=count<65536?5123:5125,sz=sizes[newIndexType],buf=Buffer.alloc(simp.length*sz);
  for(let i=0;i<simp.length;i++)if(sz===2)buf.writeUInt16LE(simp[i],i*sz);else buf.writeUInt32LE(simp[i],i*sz);
  changed.set(ii.bufferView,{ai:p.indices,buf,count:simp.length,stride:sz,mode:'INDICES',newType:newIndexType});
  meshlog.push({name:m.name,oldVerts:num,newVerts:count,oldTris:index32.length/3,newTris:simp.length/3,locked:lock.reduce((a,b)=>a+b,0),err});
 }
 let len=0,virt=0;const chunks=[];const add=b=>{const pad=(-len)&3;if(pad){chunks.push(Buffer.alloc(pad));len+=pad}let off=len;chunks.push(b);len+=b.length;return off};
 for(let i=0;i<old.bufferViews.length;i++){
  const v=old.bufferViews[i],dst=j.bufferViews[i],e=v.extensions?.EXT_meshopt_compression,chg=changed.get(i);
  if(!chg){
   if(e){dst.extensions.EXT_meshopt_compression.byteOffset=add(raw.subarray(e.byteOffset,e.byteOffset+e.byteLength));dst.buffer=1;dst.byteOffset=(virt+3)&~3;virt=dst.byteOffset+dst.byteLength}
   else{dst.byteOffset=add(view(i));dst.buffer=0}
   continue
  }
  let {ai,buf,count,stride,mode,newType}=chg;const a=j.accessors[ai];a.count=count;if(newType)a.componentType=newType;
  if(a.min||a.max){const k=dims[a.type],mn=Array(k).fill(Infinity),mx=Array(k).fill(-Infinity);for(let t=0;t<count;t++)for(let z=0;z<k;z++){let at=t*stride+z*sizes[a.componentType],v=a.componentType===5126?buf.readFloatLE(at):a.componentType===5123?buf.readUInt16LE(at):a.componentType===5125?buf.readUInt32LE(at):buf.readUInt8(at);mn[z]=Math.min(mn[z],v);mx[z]=Math.max(mx[z],v)}a.min=mn;a.max=mx}
  let filter='NONE',packed=buf;
  if(e?.filter==='EXPONENTIAL'&&stride===12){const float=new Float32Array(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength)),q=E.encodeFilterExp(float,count,stride,14,'SharedComponent'),encoded=Buffer.from(E.encodeGltfBuffer(q,count,stride,mode));const decoded=new Uint8Array(buf.length);D.decodeGltfBuffer(decoded,count,stride,encoded,mode,'EXPONENTIAL');if(Buffer.from(decoded).equals(buf)){filter='EXPONENTIAL';packed=q}}
  const compressed=Buffer.from(E.encodeGltfBuffer(packed,count,stride,mode));const decoded=new Uint8Array(buf.length);D.decodeGltfBuffer(decoded,count,stride,compressed,mode,filter);assert(Buffer.from(decoded).equals(buf),'attribute compaction reencode');dst.buffer=1;dst.byteOffset=(virt+3)&~3;dst.byteLength=buf.length;virt=dst.byteOffset+buf.length;dst.extensions={EXT_meshopt_compression:{buffer:0,byteOffset:add(compressed),byteLength:compressed.length,byteStride:stride,count,mode,filter}};
 }
 j.buffers[0].byteLength=len;j.buffers[1].byteLength=virt;const result=Buffer.concat(chunks);fs.writeFileSync(out+'/'+j.buffers[0].uri,result);fs.writeFileSync(out+'/'+file,JSON.stringify(j));rec.push({name,oldBytes:raw.length,newBytes:len,meshlog});console.log(rec.at(-1));
}
fs.writeFileSync(out+'/lod-receipt.json',JSON.stringify({ratio,error,rec},null,2));
