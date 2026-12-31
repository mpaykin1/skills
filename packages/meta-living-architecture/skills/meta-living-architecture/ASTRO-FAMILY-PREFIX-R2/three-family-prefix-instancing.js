/* Generic three-family, source-prefix-preserving instancing.
   No geometry/material assets, spatial positions, scene hooks or density policy bundled. */
(function(g){
'use strict';
const TIERS=Object.freeze([.08,.5,1]),FIELDS=['position','normal','uv'],PATCH='three-family-prefix-r1';
function size(n,q){return n===0?0:Math.max(1,Math.round(n*q));}
function tierOrder(families){
 if(!Array.isArray(families)||families.length!==3||families.some(a=>!Array.isArray(a)))throw Error('exactly three ordered family arrays required');
 const order=[],counts={},familyCounts={};let prior=[0,0,0];
 for(const q of TIERS){const next=families.map(a=>size(a.length,q));for(let f=0;f<3;f++)for(let j=prior[f];j<next[f];j++)order.push({family:f,index:j,entry:families[f][j]});
  counts[q]=order.length;familyCounts[q]=Object.freeze(next.slice());prior=next;}
 return {order,counts:Object.freeze(counts),familyCounts:Object.freeze(familyCounts)};
}
const finite=a=>Array.from(a).every(Number.isFinite);
function equalBytes(a,b){
 if(!a||!b||a.constructor!==b.constructor||a.byteLength!==b.byteLength)return false;
 const x=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),y=new Uint8Array(b.buffer,b.byteOffset,b.byteLength);
 for(let i=0;i<x.length;i++)if(x[i]!==y[i])return false;return true;
}
function attrEqual(a,b){return a.itemSize===b.itemSize&&a.count===b.count&&a.normalized===b.normalized&&equalBytes(a.array,b.array);}
function validate(geometries){
 if(!Array.isArray(geometries)||geometries.length!==3)throw Error('three geometries required');
 const a=geometries[0];
 for(const geo of geometries){
  if(!geo?.isBufferGeometry||geo.isInstancedBufferGeometry||!geo.index||geo.index.itemSize!==1||geo.index.normalized||!['Uint16Array','Uint32Array','Uint8Array'].includes(geo.index.array.constructor.name)||Object.keys(geo.morphAttributes).length||geo.groups.length||geo.drawRange.start!==0||geo.drawRange.count!==Infinity)throw Error('unsupported indexed geometry/topology');
  if(Object.keys(geo.attributes).sort().join(',')!==FIELDS.slice().sort().join(','))throw Error('unsupported family attribute schema');
  for(const k of FIELDS){const t=geo.getAttribute(k),n=k==='uv'?2:3;
   if(!t?.isBufferAttribute||t.isInterleavedBufferAttribute||t.isInstancedBufferAttribute||t.array.constructor.name!=='Float32Array'||t.normalized||t.itemSize!==n||!finite(t.array)||t.count!==geo.getAttribute('position').count)throw Error('invalid family attribute '+k);}
  const n=geo.getAttribute('position').count;if(n!==a.getAttribute('position').count||geo.index.count<3||geo.index.count%3!==0||Array.from(geo.index.array).some(i=>i<0||i>=n)||!attrEqual(geo.index,a.index)||!attrEqual(geo.getAttribute('uv'),a.getAttribute('uv')))throw Error('family index/UV topology mismatch');
  const norm=geo.getAttribute('normal');for(let i=0;i<norm.count;i++)if(Math.hypot(norm.getX(i),norm.getY(i),norm.getZ(i))<1e-8)throw Error('degenerate family normal');
  const p=geo.getAttribute('position'),ix=geo.index.array;
  for(let i=0;i<ix.length;i+=3){const j=ix[i],k=ix[i+1],m=ix[i+2],ax=p.getX(k)-p.getX(j),ay=p.getY(k)-p.getY(j),az=p.getZ(k)-p.getZ(j),bx=p.getX(m)-p.getX(j),by=p.getY(m)-p.getY(j),bz=p.getZ(m)-p.getZ(j);
   if(Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx)<1e-12)throw Error('degenerate family triangle');}
 }
 return Object.freeze({vertices:a.attributes.position.count,triangles:a.index.count/3,indexBytes:a.index.array.byteLength,uvBytes:a.attributes.uv.array.byteLength});
}
function uniqueHook(src,token){if(typeof src!=='string'||src.split(token).length!==2)throw Error('required unique shader hook missing/duplicated: '+token);}
function patchFamilyShader(shader,colors){
 const normal='#include <beginnormal_vertex>',vertex='#include <begin_vertex>',color='#include <color_fragment>';
 if(!shader?.uniforms)throw Error('shader uniforms absent');
 for(const [src,token] of [[shader.vertexShader,normal],[shader.vertexShader,vertex],[shader.fragmentShader,color]])uniqueHook(src,token);
 if(/\bmetaFamily(?:V|Color1|Color2)?\b|\bmetaPos[12]\b|\bmetaNormal[12]\b/.test(shader.vertexShader+'\n'+shader.fragmentShader)||'metaFamilyColor1' in shader.uniforms||'metaFamilyColor2' in shader.uniforms)throw Error('family shader namespace conflict');
 shader.uniforms.metaFamilyColor1={value:colors[1]};shader.uniforms.metaFamilyColor2={value:colors[2]};
 shader.vertexShader='attribute float metaFamily;attribute vec3 metaPos1,metaPos2,metaNormal1,metaNormal2;varying float metaFamilyV;\n'+shader.vertexShader;
 shader.vertexShader=shader.vertexShader.replace(normal,normal+'\nobjectNormal=metaFamily<.5?normal:metaFamily<1.5?metaNormal1:metaNormal2;');
 shader.vertexShader=shader.vertexShader.replace(vertex,vertex+'\nmetaFamilyV=metaFamily;transformed=metaFamily<.5?position:metaFamily<1.5?metaPos1:metaPos2;');
 shader.fragmentShader='uniform vec3 metaFamilyColor1,metaFamilyColor2;varying float metaFamilyV;\n'+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace(color,'diffuseColor.rgb=metaFamilyV<.5?diffuseColor.rgb:metaFamilyV<1.5?metaFamilyColor1:metaFamilyColor2;\n'+color);
 return shader;
}
function rgb(T,x){
 const v=x?.isColor?[x.r,x.g,x.b]:Array.isArray(x)||ArrayBuffer.isView(x)?Array.from(x):[];
 if(v.length!==3||!finite(v)||v.some(z=>z<0))throw Error('explicit finite linear RGB required');return new T.Color(...v);
}
function matrix(T,x){
 const a=x?.isMatrix4?x.elements:Array.isArray(x)||ArrayBuffer.isView(x)?x:null;
 if(!a||a.length!==16||!finite(a)||a[3]!==0||a[7]!==0||a[11]!==0||a[15]!==1)throw Error('finite affine matrix required');
 const f=new Float32Array(a);if(!finite(f))throw Error('matrix overflows instance buffer');
 const m=new T.Matrix4().fromArray(f);if(!(m.determinant()>0))throw Error('nonpositive instance determinant unsupported');return m;
}
function envelope(T,e){
 const a=Array.isArray(e)||ArrayBuffer.isView(e)?Array.from(e):[];
 if(a.length!==3||!finite(a)||a.some(x=>x<0))throw Error('explicit finite maximum local axis displacement required');
 return new T.Vector3(...a);
}
function create(T,{families,geometries,baseMaterial,familyColors,maxLocalDisplacement,renderer=null}={}){
 if(!['160','185'].includes(T?.REVISION))throw Error('only verified Three r160/r185 source hooks supported');
 const topology=validate(geometries),sorted=tierOrder(families),total=sorted.order.length;
 if(!total)throw Error('empty batch: caller should skip allocation');
 if(!baseMaterial?.isMeshStandardMaterial||baseMaterial.transparent||!baseMaterial.depthWrite||!baseMaterial.depthTest||baseMaterial.vertexColors||baseMaterial.alphaHash||baseMaterial.blending!==T.NormalBlending||baseMaterial.displacementMap)throw Error('single opaque compatible PBR source material required');
 if(!Array.isArray(familyColors)||familyColors.length!==3)throw Error('three explicit linear family colors required');
 const colors=familyColors.map(c=>rgb(T,c)),disp=envelope(T,maxLocalDisplacement),entries=sorted.order.map(({family,index,entry})=>{
  if(!entry||typeof entry!=='object'||!('identity' in entry))throw Error('stable opaque entry identity required');
  return {family,index,identity:entry.identity,matrix:matrix(T,entry.matrix),color:rgb(T,entry.color)};
 });
 // Source material itself remains unchanged. Preflight both the existing chain and required hooks
 // against actual Three standard shader source before allocating live mesh/buffers.
 const material=baseMaterial.clone();material.color.copy(colors[0]);
 const prior=baseMaterial.onBeforeCompile,priorKey=baseMaterial.customProgramCacheKey;
 function chain(s,r){prior.call(material,s,r);return patchFamilyShader(s,colors);}
 try{
  const probe={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:T.UniformsUtils.clone(T.ShaderLib.standard.uniforms)};
  chain(probe,renderer);
 }catch(e){material.dispose();throw e;}
 material.onBeforeCompile=function(shader,r){chain(shader,r);};
 material.customProgramCacheKey=function(){return String(priorKey.call(baseMaterial))+'|'+PATCH;};
 const geo=geometries[0].clone();
 for(let f=1;f<3;f++){
  geo.setAttribute('metaPos'+f,geometries[f].getAttribute('position').clone());
  geo.setAttribute('metaNormal'+f,geometries[f].getAttribute('normal').clone());
 }
 const familyAttr=new Float32Array(total);entries.forEach((q,i)=>familyAttr[i]=q.family);
 geo.setAttribute('metaFamily',new T.InstancedBufferAttribute(familyAttr,1));
 const mesh=new T.InstancedMesh(geo,material,total);
 entries.forEach((q,i)=>{mesh.setMatrixAt(i,q.matrix);mesh.setColorAt(i,q.color);});mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
 // Exact local static union and exact prefix selected-vertex static world-local extrema.
 // The supplied shader-displacement box is propagated by the absolute linear transform.
 // Conservative sphere is derived from the full expanded AABB, not claimed minimal.
 const v=new T.Vector3(),d=new T.Vector3(),mn=new T.Vector3(),mx=new T.Vector3();
 const localStatic=new T.Box3(),staticBox=new T.Box3(),deformedBox=new T.Box3(),prefixBounds={};
 for(const shape of geometries){const p=shape.attributes.position;for(let i=0;i<p.count;i++)localStatic.expandByPoint(v.fromBufferAttribute(p,i));}
 geo.boundingBox=localStatic.clone().expandByVector(disp);geo.boundingSphere=geo.boundingBox.getBoundingSphere(new T.Sphere());
 let ti=0;for(let i=0;i<entries.length;i++){
  const q=entries[i],m=q.matrix,e=m.elements,p=geometries[q.family].attributes.position;
  d.set(Math.abs(e[0])*disp.x+Math.abs(e[4])*disp.y+Math.abs(e[8])*disp.z,Math.abs(e[1])*disp.x+Math.abs(e[5])*disp.y+Math.abs(e[9])*disp.z,Math.abs(e[2])*disp.x+Math.abs(e[6])*disp.y+Math.abs(e[10])*disp.z);
  for(let j=0;j<p.count;j++){v.fromBufferAttribute(p,j).applyMatrix4(m);staticBox.expandByPoint(v);mn.copy(v).sub(d);mx.copy(v).add(d);deformedBox.expandByPoint(mn);deformedBox.expandByPoint(mx);}
  while(ti<TIERS.length&&sorted.counts[TIERS[ti]]===i+1){const tier=TIERS[ti++];prefixBounds[tier]={static:staticBox.clone(),expanded:deformedBox.clone()};}
 }
 mesh.boundingBox=deformedBox.clone();mesh.boundingSphere=deformedBox.getBoundingSphere(new T.Sphere());
 // Full union remains stable for all prefixes: no culling envelope shrink or hidden density reduction.
 let disposed=false,current=1;
 function setLOD(q){if(disposed||!TIERS.includes(q))throw Error('explicit supported prefix LOD required');current=q;mesh.count=sorted.counts[q];return mesh.count;}
 function getSelection(q=current){if(disposed||!TIERS.includes(q))throw Error('explicit supported prefix LOD required');return entries.slice(0,sorted.counts[q]).map(x=>({family:x.family,index:x.index,identity:x.identity}));}
 const summary=Object.freeze({families:families.map(a=>a.length),counts:sorted.counts,familyCounts:sorted.familyCounts,trianglesPerInstance:topology.triangles,sourceTopology:topology,instanceBytes:mesh.instanceMatrix.array.byteLength+mesh.instanceColor.array.byteLength+familyAttr.byteLength,shapeAttributeBytes:[1,2].reduce((n,f)=>n+geo.attributes['metaPos'+f].array.byteLength+geo.attributes['metaNormal'+f].array.byteLength,0)});
 return {mesh,summary,setLOD,getSelection,bounds:{localStatic:localStatic.clone(),fullStatic:staticBox.clone(),fullExpanded:deformedBox.clone(),prefix:prefixBounds},
  dispose(){if(!disposed){disposed=true;mesh.removeFromParent();mesh.dispose();geo.dispose();material.dispose();}}};
}
const api=Object.freeze({TIERS,tierOrder,validate,patchFamilyShader,create});
if(typeof module!=='undefined'&&module.exports)module.exports=api;else g.META_THREE_FAMILY_PREFIX=api;
})(globalThis);
