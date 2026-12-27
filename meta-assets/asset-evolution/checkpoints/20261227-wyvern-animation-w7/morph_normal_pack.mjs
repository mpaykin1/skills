import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import{createRequire}from'node:module';const require=createRequire(new URL('./deps/package.json',import.meta.url));const{MeshoptEncoder:E,MeshoptDecoder:D}=require('meshoptimizer');await Promise.all([E.ready,D.ready]);const bits=Number(process.argv[2]||14),input='quant16',out='morph'+bits;fs.mkdirSync(out+'/geometry',{recursive:true});if(!fs.existsSync(out+'/textures'))fs.symlinkSync(path.resolve('../shared-q98/textures'),out+'/textures','dir');
const assert=(a,m)=>{if(!a)throw Error(m)};let rec=[];
for(const name of ['Ironback','Needlewing','Crownback','Reedclaw']){
 const file=name+'-Animated-Atlas.gltf',old=JSON.parse(fs.readFileSync(input+'/'+file)),j=structuredClone(old),raw=fs.readFileSync(input+'/'+old.buffers[0].uri);
 const selected=new Set(j.meshes.flatMap(m=>m.primitives.flatMap(p=>(p.targets||[]).map(t=>j.accessors[t.NORMAL].bufferView))));
 const chunks=[];let len=0,errorMax=0,saved=0;const add=b=>{const pad=(-len)&3;if(pad){chunks.push(Buffer.alloc(pad));len+=pad}let off=len;chunks.push(b);len+=b.length;return off};let quantized=0;
 for(let i=0;i<old.bufferViews.length;i++){
  const v=old.bufferViews[i],dst=j.bufferViews[i],e=v.extensions?.EXT_meshopt_compression;
  if(e){let b=raw.subarray(e.byteOffset,e.byteOffset+e.byteLength),f=e.filter;
   if(selected.has(i)){assert(e.byteStride===12&&e.mode==='ATTRIBUTES'&&(!f||f==='NONE'),'unexpected normal input');const d=new Uint8Array(e.count*12);D.decodeGltfBuffer(d,e.count,12,b,e.mode,'NONE');let floats=new Float32Array(d.buffer),q=E.encodeFilterExp(floats,e.count,12,bits,'SharedComponent'),enc=Buffer.from(E.encodeGltfBuffer(q,e.count,12,'ATTRIBUTES'));let dec=new Uint8Array(d.length);D.decodeGltfBuffer(dec,e.count,12,enc,'ATTRIBUTES','EXPONENTIAL');const vals=new Float32Array(dec.buffer);let err=0;for(let k=0;k<vals.length;k++)err=Math.max(err,Math.abs(vals[k]-floats[k]));assert(err<=.001,'normal error limit '+err);
    if(enc.length<b.length){saved+=b.length-enc.length;errorMax=Math.max(errorMax,err);b=enc;f='EXPONENTIAL';quantized++;}
   }
   dst.extensions.EXT_meshopt_compression={...e,byteOffset:add(b),byteLength:b.length,filter:f};
  }else{const b=raw.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);dst.byteOffset=add(b);}
 }
 j.buffers[0].byteLength=len;const result=Buffer.concat(chunks);fs.writeFileSync(out+'/'+j.buffers[0].uri,result);fs.writeFileSync(out+'/'+file,JSON.stringify(j));
 rec.push({name,normalViews:quantized,saved,oldBytes:raw.length,newBytes:len,maxNormalDelta:errorMax});console.log(rec.at(-1));
}
fs.writeFileSync(out+'/receipt.json',JSON.stringify({bits,rec},null,2));
