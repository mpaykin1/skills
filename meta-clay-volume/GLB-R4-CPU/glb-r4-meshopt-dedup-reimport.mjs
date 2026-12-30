// Export only the owner's previously approved volume model from actual source.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {buildKnight,THREE as T,kit} from './model-r3.mjs';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from '../neon-city-r14-fracture/meshopt_decoder.mjs';
globalThis.self=globalThis;globalThis.FileReader=class{readAsArrayBuffer(blob){blob.arrayBuffer().then(x=>{this.result=x;this.onloadend?.();})}};globalThis.ProgressEvent??=class{constructor(type,init){this.type=type;Object.assign(this,init)}};
const sha=x=>createHash('sha256').update(x).digest('hex'),arrSHA=a=>sha(Buffer.from(a.buffer,a.byteOffset,a.byteLength));
const sourceSHA=sha(fs.readFileSync(new URL('./model-r3.mjs',import.meta.url)));assert.equal(sourceSHA,'6ab7e38d81dde22299dafc959d435eb408f2847c3dae0fe7339c2cc5f826c071');
const g=buildKnight();g.pose(0,'idle');g.root.updateMatrixWorld(true);
const nodes=[],base=[];let parts=0,triangles=0;
g.root.traverse(o=>{
 const id=nodes.length;nodes.push(o);o.userData.metaId=id;o.userData.metaParent=o.parent?nodes.indexOf(o.parent):-1;
 base.push([o.position.toArray(),o.quaternion.toArray(),o.scale.toArray()]);
 if(o.isMesh){
  parts++;triangles+=o.geometry.index.count/3;
  const m=o.material,sh={vertexShader:T.ShaderLib.physical.vertexShader,fragmentShader:T.ShaderLib.physical.fragmentShader,uniforms:T.UniformsUtils.clone(T.ShaderLib.physical.uniforms)};
  m.onBeforeCompile(sh,{});
  const uniforms=Object.fromEntries(Object.entries(sh.uniforms).filter(([k])=>/^u(MP|Clay)/.test(k)).map(([k,v])=>[k,typeof v.value==='number'?v.value:v.value?.toArray?.()??v.value]));
  m.userData.metaSurface={route:'source-clay-physical-fingerprint-v2',runtimeShaderRequired:true,uniforms,vertexSHA:sha(sh.vertexShader),fragmentSHA:sha(sh.fragmentShader)};
 }
});
assert.equal(parts,99);assert.equal(triangles,396684);assert.equal(nodes.length,135);
const states=['idle','walk','guard','salute'],F=48,dt=1/12,times=Array.from({length:49},(_,i)=>i*dt),props=['position','quaternion','scale'],types=[T.VectorKeyframeTrack,T.QuaternionKeyframeTrack,T.VectorKeyframeTrack];
const clips=[];
for(const act of states){
 const values=nodes.map(()=>[[],[],[]]);for(let f=0;f<=F;f++){g.pose(Math.min(f,F-1)*dt,act);nodes.forEach((o,i)=>props.forEach((p,k)=>values[i][k].push(...o[p].toArray())));}
 const tracks=[];
 for(let i=0;i<nodes.length;i++)for(let k=0;k<3;k++){
  const a=values[i][k],b=base[i][k],changed=a.some((v,j)=>v!==b[j%b.length]);if(changed)tracks.push(new types[k](nodes[i].uuid+'.'+props[k],times,a,T.InterpolateDiscrete));
 }
 const c=new T.AnimationClip(act,4,tracks);c.userData={sourceCadenceHz:12,sourceFrames:48,heldEndFrame:true,seamlessLoop:false,shaderBoilNotBaked:true};clips.push(c);
}
g.pose(0,'idle');g.root.updateMatrixWorld(true);g.root.userData.metaExport={source:'ClayVolume3 original',loopPolicy:'48 exact source STEP frames plus hold at 4s; nonseamless source window',shaderParity:'HOLD shader geometry boil & fingerprints; extras retained',parts:99,sourceTriangles:g.triangles};
const raw=fs.readFileSync('glb-r4/ClayVolume3-Meshopt-Dedup.glb'),buffer=raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);assert.equal(sha(raw),'bbcf46c47cc96d42dd242c83caa4364d01415d7ed81b39b8ca5120c3e042d49a');
const dv=new DataView(buffer),jsonLength=dv.getUint32(12,true),J=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,jsonLength)));
assert.equal(dv.getUint32(0,true),0x46546c67);assert.equal(dv.getUint32(8,true),raw.length);
await MeshoptDecoder.ready;const loaded=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(buffer,'');const cloned=[];
loaded.scene.traverse(n=>{if(n.userData.metaId!==undefined)cloned[n.userData.metaId]=n});
assert.equal(cloned.length,nodes.length);
let arrayChecks=0,parentChecks=0,materialChecks=0;
for(let i=0;i<nodes.length;i++){
 const o=nodes[i],n=cloned[i];assert(n);assert.equal(n.userData.metaParent,o.userData.metaParent);
 if(i!==0)assert.equal(n.parent.userData.metaId,o.userData.metaParent);parentChecks++;
 if(o.isMesh){
  assert.equal(arrSHA(o.geometry.index.array),arrSHA(n.geometry.index.array));arrayChecks++;
  for(const name of ['position','normal','color']){assert.equal(arrSHA(o.geometry.attributes[name].array),arrSHA(n.geometry.attributes[name].array));arrayChecks++}
  const j=J.nodes.find(x=>x.extras?.metaId===i),m=J.materials[J.meshes[j.mesh].primitives[0].material];assert.deepEqual(m.extras.metaSurface,JSON.parse(JSON.stringify(o.material.userData.metaSurface)));materialChecks++;
 }
}
const v1=new T.Vector3(),v2=new T.Vector3();let matrixCount=0,vertexCount=0,maxMatrix=0,maxWorld=0;const clipReceipt=[];
for(let ci=0;ci<states.length;ci++){
 const act=states[ci],c=loaded.animations.find(c=>c.name===act),j=J.animations.find(a=>a.name===act);
 assert(c&&j&&j.samplers.every(s=>s.interpolation==='STEP'));assert(j.samplers.every(s=>J.accessors[s.input].count===49));
 for(let i=0;i<cloned.length;i++){cloned[i].position.fromArray(base[i][0]);cloned[i].quaternion.fromArray(base[i][1]);cloned[i].scale.fromArray(base[i][2]);}
 const mixer=new T.AnimationMixer(loaded.scene),action=mixer.clipAction(c);action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();
 let nstate=0;
 for(let f=0;f<48;f++){
  mixer.setTime(f*dt+.02);g.pose(f*dt,act);g.root.updateMatrixWorld(true);loaded.scene.updateMatrixWorld(true);
  for(let i=0;i<nodes.length;i++){
   const a=nodes[i],b=cloned[i],x=a.matrixWorld.elements,y=b.matrixWorld.elements;
   for(let z=0;z<16;z++){maxMatrix=Math.max(maxMatrix,Math.abs(x[z]-y[z]));matrixCount++;}
   if(a.isMesh){const pos=a.geometry.attributes.position;for(let z=0;z<pos.count;z++){v1.fromBufferAttribute(pos,z).applyMatrix4(a.matrixWorld);v2.fromBufferAttribute(pos,z).applyMatrix4(b.matrixWorld);maxWorld=Math.max(maxWorld,v1.distanceTo(v2));vertexCount++;}}
  }
  nstate++;
 }
 mixer.stopAllAction();mixer.uncacheRoot(loaded.scene);clipReceipt.push({name:act,channels:j.channels.length,keys:49,sourceStates:nstate,interpolation:'STEP',duration:c.duration});
}
assert(maxMatrix<1e-6&&maxWorld<1e-6);
assert.equal(sha(fs.readFileSync(new URL('./model-r3.mjs',import.meta.url))),sourceSHA);
const receipt={scope:'CPU native Three GLTFExporter+Loader exact base geometry and source pose replay; shader/pixel parity HOLD',sourceSHA,glbSHA:sha(raw),bytes:raw.length,three:T.REVISION,nodes:nodes.length,parts,triangles,arrayChecks,parentChecks,materialChecks,clips:clipReceipt,matrixCount,vertexCount,maxMatrix,maxWorld,extensions:J.extensionsUsed,shaderParity:'HOLD: runtime shader extras retained; custom onBeforeCompile not baked',sourceUnchanged:true};
fs.writeFileSync('glb-r4/meshopt-dedup-reimport-receipt.json',JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify(receipt,null,2));
