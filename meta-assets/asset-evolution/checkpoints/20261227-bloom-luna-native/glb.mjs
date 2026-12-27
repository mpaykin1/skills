import fs from 'node:fs';import {Document,NodeIO} from '@gltf-transform/core';
import {EXTMeshoptCompression} from '@gltf-transform/extensions';
import {MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer';
const doc=new Document();const scene=doc.createScene('Luna (MIT source)'),buf=doc.createBuffer(),root=doc.createNode('Luna source pivots');scene.addChild(root);
const mats=[0,1].map(x=>doc.createMaterial(x?'Original fleece ribbons':'Original quilted panels').setBaseColorFactor([1,1,1,1]).setRoughnessFactor(x?1:.96).setMetallicFactor(0).setDoubleSided(true));
const parts=JSON.parse(fs.readFileSync('exact/parts.json'));const nodes=new Map();
const raw=fs.readFileSync('source/Work/Luna.raw');let off=8;
for(let [i,p] of parts.entries()){
 let nv=p.vertices,nt=p.triangles;
 const b=fs.readFileSync('exact/'+i+'.v'),v=new Float32Array(b.buffer,b.byteOffset,b.length/4),pos=new Float32Array(nv*3),norm=new Float32Array(nv*3),col=new Float32Array(nv*3),uv=new Float32Array(nv*2);
 let view=new DataView(raw.buffer,raw.byteOffset+off+72,nv*72);
 for(let k=0;k<nv;k++){for(let j=0;j<3;j++){pos[k*3+j]=v[k*9+j];norm[k*3+j]=v[k*9+3+j];col[k*3+j]=v[k*9+6+j];}uv[k*2]=view.getFloat32(k*72+24,true);uv[k*2+1]=view.getFloat32(k*72+28,true);}
 off+=72+nv*72+nt*12;
 const ib=fs.readFileSync('exact/'+i+'.i'),idx=new Uint32Array(ib.buffer,ib.byteOffset,ib.length/4);const acc=(name,type,array)=>doc.createAccessor(name).setType(type).setArray(array).setBuffer(buf);
 const primitive=doc.createPrimitive().setAttribute('POSITION',acc('position','VEC3',pos)).setAttribute('NORMAL',acc('normal','VEC3',norm)).setAttribute('COLOR_0',acc('dye','VEC3',col)).setAttribute('TEXCOORD_0',acc('original UV','VEC2',uv)).setIndices(acc('source triangles','SCALAR',idx.slice())).setMaterial(mats[p.layer]);
 const mesh=doc.createMesh(p.name+'_'+p.layer).addPrimitive(primitive);let node=nodes.get(p.name);if(!node){node=doc.createNode(p.name).setTranslation(p.pivot);root.addChild(node);nodes.set(p.name,node)}
 const child=doc.createNode('cloth layer '+p.layer).setMesh(mesh);node.addChild(child);
}
if(off!==raw.length)throw Error('raw byte extent mismatch');
const rows=fs.readFileSync('native_motion.tsv','utf8').trim().split('\n').map(l=>l.split(' ').map(Number));
for(const [name,subset] of [['NativeHover_4s',rows.slice(4148)],['NativeNeutralWingFlight_34s',rows.slice(0,4148)]]){
 const a=doc.createAnimation(name),t=Float32Array.from(subset,r=>r[0]); const ta=doc.createAccessor(name+' time').setBuffer(buf).setType('SCALAR').setArray(t);
 for(const [j,k] of ['ForeL','HindL','ForeR','HindR'].entries()){
  const q=new Float32Array(t.length*4);for(let i=0;i<t.length;i++){const theta=subset[i][2+j];q[i*4+2]=Math.sin(theta/2);q[i*4+3]=Math.cos(theta/2)}
  const output=doc.createAccessor(k+' original rotation').setBuffer(buf).setType('VEC4').setArray(q);
  const s=doc.createAnimationSampler().setInput(ta).setOutput(output).setInterpolation('LINEAR');a.addSampler(s).addChannel(doc.createAnimationChannel().setSampler(s).setTargetNode(nodes.get(k)).setTargetPath('rotation'));
 }
}
doc.getRoot().setExtras({provenance:'Pallav Agarwal Bloom MIT be6d376e87b141282d7ee442d70b2b8987cfa9a0',scope:'Original articulated local wing motion. Full Unreal world travel/material not included. Static source axes preserved; no new authored movement.',license:'MIT; Copyright (c) 2026 Pallav Agarwal'});
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready]);
const io=new NodeIO().registerExtensions([EXTMeshoptCompression]).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const plain=await io.writeBinary(doc);fs.writeFileSync('Luna-Native-Local-Wings.glb',plain);
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
const packed=await io.writeBinary(doc);fs.writeFileSync('Luna-Meshopt-Local-Wings.glb',packed);
const loaded=await io.readBinary(packed),base=await io.readBinary(plain);
const pairs=[];
for(const m of base.getRoot().listMeshes()){const n=loaded.getRoot().listMeshes().find(x=>x.getName()===m.getName());const a=m.listPrimitives()[0],b=n.listPrimitives()[0];for(let k of a.listSemantics())pairs.push([m.getName()+'/'+k,a.getAttribute(k),b.getAttribute(k)]);pairs.push([m.getName()+'/indices',a.getIndices(),b.getIndices()])}
for(const a of base.getRoot().listAnimations()){const b=loaded.getRoot().listAnimations().find(x=>x.getName()===a.getName());for(const c of a.listChannels()){const d=b.listChannels().find(x=>x.getTargetNode().getName()===c.getTargetNode().getName());for(const k of ['getInput','getOutput'])pairs.push([a.getName()+'/'+c.getTargetNode().getName()+'/'+k,c.getSampler()[k](),d.getSampler()[k]()])}}
let exact=0,cyclic=0,fail=[];for(const [name,a,b] of pairs){const x=a.getArray(),y=b.getArray(),same=Buffer.from(x.buffer,x.byteOffset,x.byteLength).equals(Buffer.from(y.buffer,y.byteOffset,y.byteLength));if(same){exact++;continue}if(name.endsWith('/indices')){let ok=x.length===y.length;for(let j=0;j<x.length;j+=3){const a=x[j],b=x[j+1],c=x[j+2];ok&&=(a===y[j]&&b===y[j+1]&&c===y[j+2])||(b===y[j]&&c===y[j+1]&&a===y[j+2])||(c===y[j]&&a===y[j+1]&&b===y[j+2]);}if(ok){cyclic++;continue}}fail.push(name);}
const eq=!fail.length,oa=pairs;if(!eq)throw Error('standard GLB accessor decode differs '+JSON.stringify(fail));
fs.writeFileSync('glb-proof.json',JSON.stringify({plainBytes:plain.length,meshoptBytes:packed.length,accessors:oa.length,decodedGeometryEquivalent:eq,byteExactAccessors:exact,cyclicTriangleAccessors:cyclic,clips:base.getRoot().listAnimations().map(a=>({name:a.getName(),channels:a.listChannels().length})),parts:parts.length},null,2));
console.log(plain.length,packed.length,oa.length,eq)
