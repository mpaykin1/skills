import assert from 'node:assert/strict';
import * as T from 'three';
import {WebGLRenderLists} from 'three/src/renderers/webgl/WebGLRenderLists.js';
import {stageOpaqueMaterials} from './opaque-material-rank.mjs';
const g=new T.BoxGeometry(1,1,1),a=new T.Group(),b=new T.Group(),source=[],target=[];
const create=(i)=>new T.MeshPhysicalMaterial({color:new T.Color().setHSL(i/8,.5,.5),roughness:.7,metalness:.2});
for(let i=0;i<8;i++)source.push(new T.Mesh(g,create(i)));
const permutation=[6,2,4,0,7,1,5,3];for(const i of permutation){a.add(source[i]);source[i].position.set((i%4)-1.5,Math.floor(i/4)-.5,0);let o=new T.Mesh(g,create(i));o.position.copy(source[i].position);b.add(o);target[i]=o}
a.updateMatrixWorld(true);b.updateMatrixWorld(true);
const idsA=new Map(source.map((x,i)=>[x,i])),idsB=new Map(target.map((x,i)=>[x,i]));
function renderedOrder(root,cam,ids){let l=WebGLRenderLists().get(root,0);l.init();let p=new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),f=new T.Frustum().setFromProjectionMatrix(p);root.traverse(o=>{if(o.isMesh&&f.intersectsObject(o)){let z=new T.Vector4().copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld).applyMatrix4(p).z;l.push(o,o.geometry,o.material,0,z,null)}});l.sort();return l.opaque.map(x=>ids.get(x.object))}
g.computeBoundingSphere();
const pairs=permutation.map(i=>({source:source[i],target:target[i]}));
const views=[];for(let i=0;i<20;i++){let cam=new T.PerspectiveCamera(40,i%2?9/16:16/9,.1,100);let t=i*.17;cam.position.set(Math.sin(t)*5,1.8,Math.cos(t)*5);cam.lookAt(0,0,0);cam.updateMatrixWorld(true);views.push(cam)}
let pre=views.map(cam=>[renderedOrder(a,cam,idsA),renderedOrder(b,cam,idsB)]);
const oldGeo=target.map(x=>x.geometry),oldPose=target.map(x=>x.matrixWorld.toArray()),oldSourceM=source.map(x=>x.material);
const valid=(s,t,m)=>m.color.equals(s.material.color)&&m.roughness===s.material.roughness&&m.metalness===s.material.metalness;
const staged=stageOpaqueMaterials(T,pairs,s=>s.material.clone(),valid);assert.equal(staged.length,8);for(const x of staged)x.target.material=x.next;
let post=views.map(cam=>[renderedOrder(a,cam,idsA),renderedOrder(b,cam,idsB)]);
for(const [aa,bb] of post)assert.deepEqual(aa,bb);assert(pre.some(([aa,bb])=>JSON.stringify(aa)!==JSON.stringify(bb)));assert(target.every((t,i)=>t.geometry===oldGeo[i]));assert(target.every((t,i)=>JSON.stringify(t.matrixWorld.toArray())===JSON.stringify(oldPose[i])));assert(source.every((t,i)=>t.material===oldSourceM[i]));
const neg=[];const reject=(n,fn)=>{assert.throws(fn);neg.push(n)};
reject('wrong renderer',()=>stageOpaqueMaterials({REVISION:160},pairs,s=>s.material.clone(),valid));
const old=source[0].material;source[0].material=source[1].material;reject('shared source material',()=>stageOpaqueMaterials(T,pairs,s=>s.material.clone(),valid));source[0].material=old;
old.transparent=true;reject('transparent',()=>stageOpaqueMaterials(T,pairs,s=>s.material.clone(),valid));old.transparent=false;
old.transmission=.1;reject('transmissive',()=>stageOpaqueMaterials(T,pairs,s=>s.material.clone(),valid));old.transmission=0;
old.depthWrite=false;reject('no depth write',()=>stageOpaqueMaterials(T,pairs,s=>s.material.clone(),valid));old.depthWrite=true;
reject('source material reused',()=>stageOpaqueMaterials(T,pairs,s=>s.material,valid));
reject('validator false',()=>stageOpaqueMaterials(T,pairs,s=>s.material.clone(),()=>false));
console.log(JSON.stringify({status:'GENERIC_SYNTHETIC_CPU_PASS',renderer:T.REVISION,views:views.length,sourceRank:8,preExact:pre.filter(([aa,bb])=>JSON.stringify(aa)===JSON.stringify(bb)).length,postExact:post.length,geometryPointersExact:true,worldPoseExact:true,sourceMaterialsExact:true,negativeRejected:neg},null,2));
