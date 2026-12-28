import fs from 'node:fs';import crypto from 'node:crypto';import * as T from 'three';import {enableFullSkin} from './influences.mjs';
import assert from 'node:assert/strict';
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
function load(path) {
 const b=fs.readFileSync(path),n=b.readUInt32LE(0),nj=b.readUInt32LE(4);
 const j=Uint16Array.from({length:8*n},(_,i)=>b.readUInt16LE(8+2*i)),w=Float32Array.from({length:8*n},(_,i)=>b.readFloatLE(8+16*n+4*i)),bind=Float32Array.from({length:3*nj},(_,i)=>b.readFloatLE(8+48*n+4*i));
 return {n,nj,j,w,bind,sha:sha(b)};
}
function take(a,n,k){return a.constructor.from({length:n*4},(_,i)=>a[Math.floor(i/4)*8+k*4+i%4]);}
const eps=5e-7;
function make(d,tail,ids=Array.from({length:d.n},(_,i)=>i)){
 const n=ids.length,geom=new T.BufferGeometry(),pos=new Float32Array(n*3),j=new Uint16Array(n*8),weights=new Float32Array(n*8);
 for(let k=0;k<n;k++) {
  const i=ids[k];j.set(d.j.subarray(i*8,i*8+8),k*8);weights.set(d.w.subarray(i*8,i*8+8),k*8);
  for(let a=0;a<8;a++)for(let c=0;c<3;c++) pos[k*3+c]+=d.w[i*8+a]*d.bind[d.j[i*8+a]*3+c];
 }
 geom.setAttribute('position',new T.BufferAttribute(pos,3));geom.setAttribute('skinIndex',new T.BufferAttribute(take(j,n,0),4));geom.setAttribute('skinWeight',new T.BufferAttribute(take(weights,n,0),4));
 if(tail){geom.setAttribute('joints_1',new T.BufferAttribute(take(j,n,1),4));geom.setAttribute('weights_1',new T.BufferAttribute(take(weights,n,1),4));}
 const mesh=new T.SkinnedMesh(geom,new T.MeshStandardMaterial());mesh.normalizeSkinWeights();
 const bones=[],inverse=[],delta=[];
 // Deliberately controlled diagnostic translations, NOT a character animation or reconstructed GNM helper pose.
 for(let i=0;i<d.nj;i++){
  const [x,y,z]=d.bind.subarray(i*3,i*3+3),v=[.025*Math.sin(i*.61),.018*Math.cos(i*.43),.022*Math.sin(i*.37+.21)],b=new T.Bone();
  b.matrixWorld.makeTranslation(x+v[0],y+v[1],z+v[2]);bones.push(b);inverse.push(new T.Matrix4().makeTranslation(-x,-y,-z));delta.push(v);
 }
 mesh.skeleton=new T.Skeleton(bones,inverse);mesh.bindMatrix.identity();mesh.bindMatrixInverse.identity();
 const scene=new T.Scene();scene.add(mesh);return {mesh,scene,geom,pos,delta,weights,j};
}
const d=load(process.argv[2]), head=load(process.argv[3]),m=make(d,true);const expectedTail=m.geom.attributes.weights_1.array.slice(),expectedJ0=m.geom.attributes.skinIndex.array.slice(),expectedJ1=m.geom.attributes.joints_1.array.slice();
const origFirst=m.geom.attributes.skinWeight.array.slice();let maxOldFirstError=0,tailVertices=0,tailMass=0,originalSumError=0, droppedByFirstFour=0;
for(let i=0;i<d.n;i++){
 let total=0,tail=0;for(let k=0;k<8;k++){total+=d.w[8*i+k];if(k<4)maxOldFirstError=Math.max(maxOldFirstError,Math.abs(origFirst[i*4+k]-d.w[8*i+k]));else {tail+=d.w[8*i+k];if(d.w[8*i+k]>0)droppedByFirstFour++;}}
 originalSumError=Math.max(originalSumError,Math.abs(total-1));if(tail>0)tailVertices++;tailMass=Math.max(tailMass,tail);
}
assert.equal(enableFullSkin(m.scene),1);assert.deepEqual(m.geom.attributes.weights_1.array,expectedTail);assert.deepEqual(m.geom.attributes.skinIndex.array,expectedJ0);assert.deepEqual(m.geom.attributes.joints_1.array,expectedJ1);
const actual=m.geom.attributes.skinWeight.array,restored=actual.slice();let exact=0,neq=0,maxWeightError=0,maxSumError=0,maxDiagError=0,maxTruncError=0,nonzeroWeights=0;
const diag=new T.Vector3();
for(let i=0;i<d.n;i++){
 let sum=0,srcsum=0,s0=0;const truth=[0,0,0],naive=[0,0,0];
 for(let k=0;k<8;k++){
  const w=d.w[i*8+k],v=k<4?actual[i*4+k]:expectedTail[i*4+k-4],j=d.j[i*8+k];sum+=v;srcsum+=w;if(k<4)s0+=w;
  if(w>0)nonzeroWeights++; if(v===w)exact++;else neq++;
  maxWeightError=Math.max(maxWeightError,Math.abs(v-w));
  for(let c=0;c<3;c++)truth[c]+=w*(m.pos[i*3+c]+m.delta[j][c]);
 }
 for(let k=0;k<4;k++)for(let c=0;c<3;c++)naive[c]+=d.w[i*8+k]/s0*(m.pos[i*3+c]+m.delta[d.j[i*8+k]][c]);
 maxSumError=Math.max(maxSumError,Math.abs(sum-1));
 m.mesh.applyBoneTransform(i,diag.fromArray(m.pos,i*3));maxDiagError=Math.max(maxDiagError,Math.hypot(diag.x-truth[0],diag.y-truth[1],diag.z-truth[2]));
 maxTruncError=Math.max(maxTruncError,Math.hypot(naive[0]-truth[0],naive[1]-truth[1],naive[2]-truth[2]));
}
assert(maxWeightError<eps&&maxSumError<eps&&maxDiagError<1e-6);assert(tailVertices===544&&droppedByFirstFour===550&&maxTruncError>maxDiagError*100);assert.equal(enableFullSkin(m.scene),0);assert.deepEqual(actual,restored);
const shaderChecks=[];
for(const [name,mat] of [['surface',m.mesh.material],['depth',m.mesh.customDepthMaterial],['distance',m.mesh.customDistanceMaterial]]) {
 const shader={vertexShader:'#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <skinning_vertex>'};mat.onBeforeCompile(shader,{});
 assert(shader.vertexShader.includes('weights_1')&&shader.vertexShader.includes('joinedSkin')&&shader.vertexShader.includes('objectNormal')&&shader.vertexShader.includes('transformed'));
 shaderChecks.push(name);
}
const h=make(head,false);const hBefore=h.geom.attributes.skinWeight.array.slice(),hm=h.mesh.material;assert.equal(enableFullSkin(h.scene),0);assert.deepEqual(h.geom.attributes.skinWeight.array,hBefore);assert.equal(h.mesh.material,hm);
const sample=Array.from({length:d.n},(_,i)=>i).find(i=>d.w[i*8+4]>0), negatives=[];
for(const [name,mutate] of [['excess tail',m=>m.geom.attributes.weights_1.array[0]=1.01],['nonfinite',m=>m.geom.attributes.weights_1.array[0]=NaN],['negative',m=>m.geom.attributes.weights_1.array[0]=-.1],['empty first set',m=>m.geom.attributes.skinWeight.array.fill(0)]]){
 const bad=make(d,true,[sample]);mutate(bad);assert.throws(()=>enableFullSkin(bad.scene),/Invalid/);negatives.push(name);
}
const report={status:'CPU_SCOPED_NON_BIT_EXACT_FIRST_WEIGHT_RENORMALIZATION',upstream:{commit:'b802c2a8429c640fa871c23e3491e76a5778f9f4',sourceBlob:'3b7bbe86ab691d120c3b3e403589487d8c527a41',sourceSHA256:sha(fs.readFileSync(new URL('./influences.mjs',import.meta.url))),threeRevision:T.REVISION},gnmBody:{vertices:d.n,deformationJoints:d.nj,originalNonzeroWeights:nonzeroWeights,overFourVertices:tailVertices,tailNonzeroWeights:droppedByFirstFour,maxTailMass:tailMass,sourceRecipeDiagnosticSHA256:d.sha,originalSumError,tailAndAllJointArraysBitExact:true,fullWeightSlots:d.w.length,fullWeightSlotsBitExact:exact,fullWeightSlotsNotBitExact:neq,maxWeightError,maxSumError,maxOldFirstWeightError:maxOldFirstError,repeatInstallNoMutation:true,diagnosticAnchorTranslationMaxErrorM:maxDiagError,firstFourTruncationMaxErrorM:maxTruncError},gnmHead:{vertices:head.n,deformationJoints:head.nj,sourceRecipeDiagnosticSHA256:head.sha,unchangedNoAdapter:true},shaderStringInjection:shaderChecks,negatives,limitations:['Actual GNM authorized source weights and control-joint bind anchors; not body surface geometry','Controlled diagnostic bone translations only; not GNM helper rig animation or authored game motion','First-four weights not bit-exact, no geometry deformation or rendered parity claim','Three r187 locally available, not previously pinned r181.2','No browser shader compilation, GLTF import/export, hardware or stylized/four-arm compatibility verified']};
console.log(JSON.stringify(report,null,2));
