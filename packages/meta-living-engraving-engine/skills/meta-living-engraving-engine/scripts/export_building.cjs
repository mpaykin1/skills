#!/usr/bin/env node
// Portable original generator -> standard binary glTF 2.0, no TRELLIS or imported 3D assets.
// Usage node export_building.cjs <authorized-three.min.js> <family> <seed> <low|high> <output.glb>
const fs=require('fs'),vm=require('vm'),path=require('path'),crypto=require('crypto'),assert=require('assert');
const [vendor,family,seedStr,quality,out]=process.argv.slice(2);if(!vendor||!family||!out||!['low','high'].includes(quality)||!Number.isInteger(Number(seedStr)))throw Error('usage: vendor family seed low|high output.glb');
const c={console};c.globalThis=c;vm.createContext(c);vm.runInContext(fs.readFileSync(vendor,'utf8'),c);vm.runInContext(fs.readFileSync(path.join(__dirname,'../runtime/building-forge.js'),'utf8'),c);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../runtime/architecture-expansion.js'),'utf8'),c);
const T=c.THREE,F=c.METAArchitectureForge,m=F.build(T,family,Number(seedStr),{high:quality==='high'});
const colors={stoneWarm:0xb5a98f,stonePale:0xc2b8a1,stoneCool:0xa7afaa,stoneDark:0x9b9285,mortar:0x5c5b58,roofSlate:0x617e90,roofRust:0x876759,roofLichen:0x64796d,roofPale:0x8192a0,wood:0x9b6a43,iron:0x42454b,brass:0xb49b62,moss:0x687b42};
let buffers=[],views=[],accessors=[],materials=[],primitives=[],offset=0;
const srgb=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4,align=()=>{let n=(4-offset%4)%4;if(n){buffers.push(Buffer.alloc(n));offset+=n;}};
function add(a,type,component,count,target,extra={}){align();const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength);let i=views.length;views.push({buffer:0,byteOffset:offset,byteLength:b.length,target});buffers.push(b);offset+=b.length;let j=accessors.length;accessors.push({bufferView:i,componentType:component,count,type,...extra});return j;}
for(let [name,g] of Object.entries(m.geometry)){let a=g.attributes.position.array,n=g.attributes.normal.array,u=g.attributes.uv.array,idx=g.index.array,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity],color=new Float32Array(a.length);
 for(let i=0;i<a.length;i+=3){for(let k=0;k<3;k++){assert(Number.isFinite(a[i+k]));lo[k]=Math.min(lo[k],a[i+k]);hi[k]=Math.max(hi[k],a[i+k]);}let f=.87+.08*Math.sin(a[i]*13.7+a[i+1]*9.6)*Math.cos(a[i+2]*18.1+a[i+1]*12.3)+.05*Math.sin(a[i]*3.2+a[i+2]*5.1);for(let k=0;k<3;k++)color[i+k]=Math.max(.65,Math.min(1,f));}
 const col=colors[name],metal=name==='iron'?.72:name==='brass'?.64:0,rough=name==='iron'?.47:name==='brass'?.50:name.startsWith('roof')?.74:.89;
 let mi=materials.length;materials.push({name,pbrMetallicRoughness:{baseColorFactor:[srgb((col>>16&255)/255),srgb((col>>8&255)/255),srgb((col&255)/255),1],metallicFactor:metal,roughnessFactor:rough},doubleSided:false});
 let count=a.length/3;primitives.push({attributes:{POSITION:add(a,'VEC3',5126,count,34962,{min:lo,max:hi}),NORMAL:add(n,'VEC3',5126,count,34962),TEXCOORD_0:add(u,'VEC2',5126,count,34962),COLOR_0:add(color,'VEC3',5126,count,34962)},indices:add(idx,'SCALAR',idx instanceof Uint32Array||Object.prototype.toString.call(idx)==='[object Uint32Array]'?5125:5123,idx.length,34963),material:mi,mode:4});
}
align();const bin=Buffer.concat(buffers),j={asset:{version:'2.0',generator:'META original procedural building forge 0.1.6'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:family+'_'+seedStr+'_'+quality,mesh:0}],meshes:[{name:family,primitives}],materials,buffers:[{byteLength:bin.length}],bufferViews:views,accessors,extras:{plan:m.plan,statistics:m.stats,source:'original procedural mesh; no external asset or texture'}};
let json=Buffer.from(JSON.stringify(j)),pad=(4-json.length%4)%4;json=Buffer.concat([json,Buffer.alloc(pad,32)]);let head=Buffer.alloc(12);head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(12+8+json.length+8+bin.length,8);let J=Buffer.alloc(8),B=Buffer.alloc(8);J.writeUInt32LE(json.length);J.write('JSON',4);B.writeUInt32LE(bin.length);B.write('BIN\0',4);
const result=Buffer.concat([head,J,json,B,bin]);fs.writeFileSync(out,result);console.log(JSON.stringify({family,seed:Number(seedStr),quality,triangles:m.stats.triangles,bytes:result.length,sha256:crypto.createHash('sha256').update(result).digest('hex'),plan:m.plan}));
