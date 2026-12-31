import fs from 'node:fs';import assert from 'node:assert/strict';import crypto from 'node:crypto';
import * as THREE from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {resolveClipContract,makeClipPlayer} from './clip-contract.mjs';
import {makeInterruptPlayer} from './clip-interrupt-r3.mjs';
const bytes=fs.readFileSync(process.argv[2]||'diagnostic-no-textures.glb'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
async function load(){
 const g=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const root=g.scene,clips=g.animations;assert.equal(clips.length,2);
 const index={schemaVersion:1,characters:{hand:{id:'hand',skeleton:{url:'/assets/hand.glb'},animationSource:{url:'/assets/hand.glb'},animations:clips.map((c,i)=>({id:i?'b':'a',sourceClipName:c.name,durationSec:c.duration,loop:i?'once':'repeat'})),defaults:{defaultAnimationId:'a',crossFadeSec:.15}}}};
 return {root,clips,index,contract:resolveClipContract(index,'hand',root,clips)};
}
function clipSHA(clips){
 const h=crypto.createHash('sha256');for(const c of clips){h.update(JSON.stringify([c.name,c.duration,c.blendMode]));for(const t of c.tracks){h.update(JSON.stringify([t.name,t.ValueTypeName,t.getInterpolation(),t.getValueSize()]));for(const v of [t.times,t.values])h.update(new Uint8Array(v.buffer,v.byteOffset,v.byteLength))}}return h.digest('hex');
}
function capture(root,skin=true){
 root.updateMatrixWorld(true);const bones=[],verts=[],matrices=[],quats=[],V=new THREE.Vector3();let nb=0,nm=0;
 root.traverse(n=>{if(n.isBone){nb++;bones.push(...n.position.toArray(),...n.quaternion.toArray(),...n.scale.toArray());quats.push(Math.abs(n.quaternion.length()-1));matrices.push(...n.matrixWorld.elements)}if(skin&&n.isSkinnedMesh){nm++;n.skeleton.update();let count=n.geometry.attributes.position.count,step=1;for(let i=0;i<count;i+=step){n.getVertexPosition(i,V);n.localToWorld(V);verts.push(...V.toArray());}}});
 return {bones,verts,matrices,maxQuatError:Math.max(...quats),nb,nm};
}
const maxDiff=(a,b)=>{assert.equal(a.length,b.length);let m=0;for(let i=0;i<a.length;i++)m=Math.max(m,Math.abs(a[i]-b[i]));return m};
const delta=(a,b)=>({bones:maxDiff(a.bones,b.bones),world:maxDiff(a.matrices,b.matrices),skinM:maxDiff(a.verts,b.verts)});
const max=()=>({bones:0,world:0,skinM:0});
const merge=(a,b)=>{for(const k in a)a[k]=Math.max(a[k],b[k]);return a;};
let checks=0;const ck=(x,msg)=>{assert(x,msg);checks++};
function assertFinite(p){ck(p.bones.every(Number.isFinite)&&p.matrices.every(Number.isFinite)&&p.verts.every(Number.isFinite),'nonfinite actual transform');ck(p.maxQuatError<2e-5,'unnormalized actual bone rotation')}
function weights(i){return i.slots.reduce((s,q)=>s+q.effectiveWeight,0)}
function checkMix(p,root){
 const i=p.inspect(),q=capture(root);assertFinite(q);ck(i.slots.length>0&&i.slots.length<=8,'slot bound');ck(Math.abs(weights(i)-1)<1e-12,'effective weight sum');ck(i.slots.every(x=>x.weight>=0&&x.weight<=1&&Math.abs(x.effectiveWeight-x.weight)<1e-12&&x.time>=-1e-12&&x.time<=x.duration+1e-12&&x.tracksShared&&x.sourceTrackCount===78),'source slots/binding/time');return {i,q};
}
// Exact full actual source mesh comparison (45k skinned bind-relative vertices).
const R2=await load(),R3=await load(),a=makeClipPlayer(R2.contract,R2.root),b=makeInterruptPlayer(R3.contract,R3.root);
for(const p of [a,b]){p.update(.23);p.play('b');p.update(.03)}
const o=capture(R2.root),n=capture(R3.root);assert.equal(o.verts.length/3,45377);assert.equal(n.verts.length/3,45377);
a.play('a');a.update(0);b.play('a');b.update(0);
const A=delta(o,capture(R2.root)),B=delta(n,capture(R3.root));assert(A.skinM>.001);assert.equal(B.skinM,0);assert.equal(B.bones,0);assert.equal(B.world,0);
let peak=max(),seed=6141,events=0,verts=0;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
for(let i=0;i<64;i++){
 const before=capture(R3.root);if(i%5===0)b.reverse();else b.play(rand()<.5?'a':'b',{retrigger:i%3===0,direction:rand()<.5?1:-1});b.update(0);const after=capture(R3.root);merge(peak,delta(before,after));verts+=before.verts.length/3;events++;b.update(.035+rand()*.04);if(i%5===4)b.update(.17)
}
assert.equal(peak.skinM,0);assert.equal(peak.bones,0);assert.equal(peak.world,0);
a.dispose();b.dispose();
// Independently compare actual event timeline under coarse vs fine deltas.
// No retiming of source clips. Frame subdivisions differ, events identical.
const C=await load(),F=await load(),c=makeInterruptPlayer(C.contract,C.root),f=makeInterruptPlayer(F.contract,F.root);
const durations=[.23,.03,.047,.012,.2,.17,.07,.04,.12,.6,.05,.15];
const eventsList=[['b',{}],['a',{}],['b',{retrigger:true}],['rev'],['a',{}],['b',{direction:-1,retrigger:true}],['rev'],['a',{}],['b',{}],['b',{}],['rev'],['a',{}]];
let parity=max();
for(let i=0;i<durations.length;i++){
 const d=durations[i];c.update(d);for(let j=0;j<7;j++)f.update(d/7);
 const e=eventsList[i];if(e[0]==='rev'){c.reverse();f.reverse()}else{c.play(...e);f.play(...e)}
 c.update(0);f.update(0);merge(parity,delta(capture(C.root),capture(F.root)));
}
assert(parity.skinM<1e-9&&parity.bones<1e-9&&parity.world<1e-9,'time partition parity');c.dispose();f.dispose();
console.log(JSON.stringify({fullActualSkinnedVerticesPerPose:45377,meshes:o.nm,bones:o.nb,baselineR2FullZeroDtMaxComponentDelta:A,R3FullZeroDtMaxComponentDelta:B,fullMeshRapidEvents:events,fullMeshVertexComparisons:verts,fullMeshMaxZeroDtDelta:peak,coarseVsFineEventBoundaryPairs:durations.length,coarseVsFineMaxDelta:parity,scope:'CPU full actual mesh at event boundaries; not collision or aesthetics'},null,2));
