'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const T=require(process.env.META_THREE_MODULE||'three'),A=require('./three-family-prefix-instancing.js');
assert(['160','185'].includes(T.REVISION));
const B=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength),sha=a=>crypto.createHash('sha256').update(a).digest('hex');
const V=(...a)=>new T.Vector3(...a);
function shapes(){
 return [.52,.78,1.05].map((w,i)=>{
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-w,.37,.12+i*.03,0,.58,.18+i*.05,w,.43,.05,0,1.07,.02],3));
  g.setAttribute('uv',new T.Float32BufferAttribute([.5,0,0,.37,.5,.58,1,.43,.5,1],2));g.setIndex([0,2,1,0,3,2,1,2,4,2,3,4]);g.computeVertexNormals();return g;
 });
}
function families(ns){
 return ns.map((n,f)=>Array.from({length:n},(_,j)=>{
  const q=new T.Quaternion().setFromEuler(new T.Euler(.02*j,.12*f+.03*j,.017*j));
  const m=new T.Matrix4().compose(V(j*.43-f*3,Math.sin(j*.2)*1.3+f,-j*.29),q,V(.3+(j%5)*.07,.5+(j%4)*.08,.10+(j%3)*.03));
  return {identity:'fixture/'+f+'/'+j,matrix:m,color:new T.Color(.4+(j%5)*.09,.6+(f%3)*.1,.35+(j%4)*.08)};
 }));
}
const base=new T.MeshStandardMaterial({color:0x97ac82,roughness:.87,metalness:0,side:T.DoubleSide});
base.customProgramCacheKey=()=> 'fixture-existing-wind';
base.onBeforeCompile=s=>{s.uniforms.fixtureWind={value:0};s.vertexShader='uniform float fixtureWind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.z+=.03*uv.y*sin(fixtureWind);');s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=.91;');};
const familyColors=[[.26,.40,.15],[.39,.55,.23],[.56,.62,.27]],disp=[0,0,.03],oldColor=base.color.clone(),oldHook=base.onBeforeCompile;
function make(fam,geo=shapes(),options={}){return A.create(T,{families:fam,geometries:geo,baseMaterial:base,familyColors,maxLocalDisplacement:disp,...options});}
const tests=[[0,0,1],[1,2,3],[7,13,26],[0,25,99],[128,57,12],[0,1,0],[1,1,1]];
let identityChecks=0,matrixChecks=0,colorChecks=0,attributeChecks=0,boundsVertices=0,cornerChecks=0,prefixBounds=0,shaderChecks=0,totalInstances=0,lodTransitions=0,negativeChecks=0,maxExpandedError=0;
const fixture=[];
for(const sizes of tests){
 const fam=families(sizes),geo=shapes(),oldAttrs=geo.map(g=>Object.keys(g.attributes).join(',')),batch=make(fam,geo),m=batch.mesh;
 const independent=fam.map((arr,f)=>{const mesh=new T.InstancedMesh(geo[f],base,arr.length);arr.forEach((q,i)=>{mesh.setMatrixAt(i,q.matrix);mesh.setColorAt(i,q.color);});return mesh;});
 const exactOrder=[];for(const q of [.08,.5,1])for(const f of [0,1,2]){
  const count=fam[f].length===0?0:Math.max(1,Math.round(fam[f].length*q));for(let j=0;j<count;j++)if(!exactOrder.some(x=>x.f===f&&x.j===j))exactOrder.push({f,j});}
 assert.equal(exactOrder.length,sizes.reduce((a,b)=>a+b));
 for(let i=0;i<exactOrder.length;i++){const {f,j}=exactOrder[i],sel=batch.getSelection()[i];assert.deepEqual(sel,{family:f,index:j,identity:fam[f][j].identity});identityChecks++;
  assert(B(m.instanceMatrix.array.subarray(i*16,i*16+16)).equals(B(independent[f].instanceMatrix.array.subarray(j*16,j*16+16))));matrixChecks++;
  assert(B(m.instanceColor.array.subarray(i*3,i*3+3)).equals(B(independent[f].instanceColor.array.subarray(j*3,j*3+3))));colorChecks++;assert.equal(m.geometry.attributes.metaFamily.getX(i),f);}
 for(let f=1;f<3;f++)for(const [a,k] of [['metaPos','position'],['metaNormal','normal']]){assert(B(m.geometry.attributes[a+f].array).equals(B(geo[f].attributes[k].array)));attributeChecks++;}
 assert(B(m.geometry.attributes.uv.array).equals(B(geo[0].attributes.uv.array)));assert(B(m.geometry.index.array).equals(B(geo[0].index.array)));attributeChecks+=2;
 const fullBox=m.boundingBox.clone(),fullSphere=m.boundingSphere.clone(),versions=[m.instanceMatrix.version,m.instanceColor.version,m.geometry.attributes.metaFamily.version],prefixResults={};
 for(const q of [.08,.5,1,.5,.08,1]){
  const expected=fam.map(arr=>arr.length?Math.max(1,Math.round(arr.length*q)):0),count=batch.setLOD(q);assert.equal(count,expected.reduce((a,b)=>a+b));assert.equal(m.count,count);assert.deepEqual(batch.summary.familyCounts[q],expected);
  const sel=batch.getSelection(q);for(let f=0;f<3;f++)assert.deepEqual(sel.filter(x=>x.family===f).map(x=>x.index),Array.from({length:expected[f]},(_,i)=>i));
  assert.deepEqual([m.instanceMatrix.version,m.instanceColor.version,m.geometry.attributes.metaFamily.version],versions);assert(m.boundingBox.equals(fullBox));assert(m.boundingSphere.equals(fullSphere));lodTransitions++;
  if(prefixResults[q])continue;
  const staticBox=new T.Box3(),cornerBox=new T.Box3(),M=new T.Matrix4(),p=V(),corner=V();
  for(let i=0;i<count;i++){const {family}=sel[i];m.getMatrixAt(i,M);const pos=geo[family].attributes.position;for(let j=0;j<pos.count;j++){p.fromBufferAttribute(pos,j);staticBox.expandByPoint(p.clone().applyMatrix4(M));boundsVertices++;
   for(const sx of [-1,1])for(const sy of [-1,1])for(const sz of [-1,1]){corner.copy(p).add(V(sx*disp[0],sy*disp[1],sz*disp[2])).applyMatrix4(M);cornerBox.expandByPoint(corner);assert(fullBox.clone().expandByScalar(1e-9).containsPoint(corner));assert(corner.distanceTo(fullSphere.center)<=fullSphere.radius+1e-9);cornerChecks++;}}}
  const proof=batch.bounds.prefix[q];assert(staticBox.equals(proof.static));
  const err=Math.max(...cornerBox.min.toArray().map((x,i)=>Math.abs(x-proof.expanded.min.toArray()[i])),...cornerBox.max.toArray().map((x,i)=>Math.abs(x-proof.expanded.max.toArray()[i])));maxExpandedError=Math.max(maxExpandedError,err);assert(err<1e-10);prefixBounds++;
  if(q===1){assert(staticBox.equals(batch.bounds.fullStatic));assert(proof.expanded.equals(batch.bounds.fullExpanded));}
  prefixResults[q]={count,triangles:count*batch.summary.trianglesPerInstance};
 }
 const shader={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:T.UniformsUtils.clone(T.ShaderLib.standard.uniforms)};
 m.material.onBeforeCompile(shader,null);assert(shader.vertexShader.includes('objectNormal=metaFamily<.5?normal:metaFamily<1.5?metaNormal1:metaNormal2;'));
 assert(shader.vertexShader.indexOf('transformed=metaFamily')<shader.vertexShader.indexOf('transformed.z+=.03'));assert(shader.fragmentShader.indexOf('diffuseColor.rgb=metaFamilyV')<shader.fragmentShader.indexOf('#include <color_fragment>'));assert(shader.fragmentShader.indexOf('diffuseColor.rgb*=.91')>shader.fragmentShader.indexOf('#include <color_fragment>'));
 assert.deepEqual(shader.uniforms.metaFamilyColor1.value.toArray(),familyColors[1]);assert.deepEqual(shader.uniforms.metaFamilyColor2.value.toArray(),familyColors[2]);assert.deepEqual(m.material.color.toArray(),familyColors[0]);assert(m.material.customProgramCacheKey().startsWith('fixture-existing-wind|'));assert.equal(shader.uniforms.fixtureWind.value,0);shaderChecks++;
 assert(base.color.equals(oldColor)&&base.onBeforeCompile===oldHook&&base.customProgramCacheKey()==='fixture-existing-wind');assert.deepEqual(geo.map(g=>Object.keys(g.attributes).join(',')),oldAttrs);
 fixture.push({sizes,prefixResults,trianglesPerInstance:batch.summary.trianglesPerInstance,instanceBytes:batch.summary.instanceBytes,shapeAttributeBytes:batch.summary.shapeAttributeBytes,combinedMatrixSHA256:sha(B(m.instanceMatrix.array)),combinedColorSHA256:sha(B(m.instanceColor.array))});
 totalInstances+=exactOrder.length;let disposed=0;m.addEventListener('dispose',()=>disposed++);m.geometry.addEventListener('dispose',()=>disposed++);m.material.addEventListener('dispose',()=>disposed++);batch.dispose();batch.dispose();assert.equal(disposed,3);assert.throws(()=>batch.setLOD(.5));independent.forEach(x=>x.dispose());geo.forEach(g=>g.dispose());
}
function reject(fn){assert.throws(fn);negativeChecks++;}
reject(()=>A.tierOrder([[]]));reject(()=>make([[],[],[]]));
for(const op of [
 g=>g[1].index.setX(0,1),g=>g[1].attributes.uv.setX(0,.49),g=>g[2].attributes.normal.setXYZ(0,0,0,0),
 g=>g[0].attributes.position.setX(0,NaN),g=>g[1].setAttribute('extra',new T.Float32BufferAttribute([0,0,0,0,0],1)),
 g=>g[1].setAttribute('position',new T.Float32BufferAttribute([0,0,0],3)),g=>g[1].setDrawRange(0,3),g=>g[1].addGroup(0,3,0)
]){const g=shapes();op(g);reject(()=>make(families([1,1,1]),g));g.forEach(x=>x.dispose());}
for(const op of [f=>delete f[0][0].identity,f=>f[1][0].matrix.makeScale(-1,1,1),f=>f[1][0].matrix.elements[3]=.3,f=>f[2][0].color.r=NaN]){const f=families([1,1,1]);op(f);reject(()=>make(f));}
for(const op of [
 m=>m.transparent=true,m=>m.depthWrite=false,m=>m.vertexColors=true,
 m=>m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','');},
 m=>m.onBeforeCompile=s=>{s.vertexShader+='\n#include <beginnormal_vertex>';},
 m=>m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','');},
 m=>m.onBeforeCompile=s=>{s.vertexShader='attribute float metaFamily;\n'+s.vertexShader;},
]){const mat=base.clone();op(mat);reject(()=>make(families([1,1,1]),shapes(),{baseMaterial:mat}));mat.dispose();}
reject(()=>make(families([1,1,1]),shapes(),{maxLocalDisplacement:undefined}));reject(()=>make(families([1,1,1]),shapes(),{maxLocalDisplacement:[-1,0,0]}));
const x=make(families([2,1,0]));reject(()=>x.setLOD(.4));x.dispose();
const receipt={threeRevision:T.REVISION,fixtures:tests.length,totalInstances,identityChecks,matrixChecks,colorChecks,attributeChecks,boundsVertices,cornerChecks,prefixBounds,lodTransitions,shaderChecks,negativeChecks,maxExpandedError,fixture,scope:'actual Three generic CPU geometry/attributes/shader source hooks; independent native private-project proof only; no generic native/phone FPS claim'};
fs.writeFileSync(path.join(__dirname,'cpu-r'+T.REVISION+'-receipt.json'),JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify({...receipt,fixture:undefined},null,2));base.dispose();
