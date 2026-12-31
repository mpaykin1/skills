// Actual source R3 CPU event observations. Requires authorized private source,
// exact R3 code and Three.js; outputs trace privately, never publish binary.
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {pathToFileURL} from 'node:url';import assert from 'node:assert/strict';
const r3=path.resolve(process.env.R3_DIR||'../../chongdashu-clip-r3'),imp=p=>import(pathToFileURL(path.join(r3,p)).href),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const source=fs.readFileSync(path.join(r3,'chronoweave-rebuild/Chronoweave-R2.glb')),bytes=fs.readFileSync(path.join(r3,'diagnostic-no-textures.glb'));
assert.equal(sha(source),'cc249eaac8bd364bfb22fc341fe8c15e6ae78b498a851e2ca15429c4d87a0a13');assert.equal(sha(bytes),'bfccaf5248c037f0a0818f0996adaf80044cf3fa0fd5feda33ec5d16ac6e8f13');
const code='source-layout/chongdashu-capacitor-r3/clip-interrupt-r3.mjs';assert.equal(sha(fs.readFileSync(path.join(r3,code))),'ab2de578dbc114f590274742644ca0bc99276c335a456ec83312da0c3fbccf39');
const THREE=await imp('node_modules/three/build/three.module.js');assert.equal(THREE.REVISION,'185');const {GLTFLoader}=await imp('node_modules/three/examples/jsm/loaders/GLTFLoader.js');
const {makeInterruptPlayer,resolveClipContract}=await imp(code),{makeClipPlayer}=await imp('source-layout/chongdashu-capacitor-r2/clip-contract.mjs');
async function load(){const g=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');const root=g.scene,clips=g.animations;assert.equal(clips.length,2);const idx={schemaVersion:1,characters:{hand:{id:'hand',skeleton:{url:'/assets/hand.glb'},animationSource:{url:'/assets/hand.glb'},animations:clips.map((c,i)=>({id:i?'b':'a',sourceClipName:c.name,durationSec:c.duration,loop:i?'once':'repeat'})),defaults:{defaultAnimationId:'a',crossFadeSec:.15}}}};return {root,clips,contract:resolveClipContract(idx,'hand',root,clips)}}
function clipSHA(clips){const h=crypto.createHash('sha256');for(const c of clips){h.update(JSON.stringify([c.name,c.duration,c.blendMode]));for(const t of c.tracks){h.update(JSON.stringify([t.name,t.ValueTypeName,t.getInterpolation(),t.getValueSize()]));for(const v of [t.times,t.values])h.update(new Uint8Array(v.buffer,v.byteOffset,v.byteLength))}}return h.digest('hex')}
const V=new THREE.Vector3();let poseCount=0,vertexCount=0,maxRawErr=0;
function digest(root){root.updateMatrixWorld(true);let values=[],bones=0,verts=0;root.traverse(n=>{if(n.isBone){bones++;values.push(...n.position.toArray(),...n.quaternion.toArray(),...n.scale.toArray(),...n.matrixWorld.elements)}if(n.isSkinnedMesh){n.skeleton.update();let c=n.geometry.attributes.position.count,step=Math.max(1,Math.floor(c/24));for(let i=0;i<c;i+=step){n.getVertexPosition(i,V);n.localToWorld(V);values.push(...V.toArray());verts++}}});assert.equal(bones,26);assert.equal(verts,272);assert(values.every(Number.isFinite));const b=Buffer.alloc(values.length*8);for(let i=0;i<values.length;i++)b.writeDoubleLE(values[i]===0?0:values[i],i*8);poseCount++;vertexCount+=verts;const h=crypto.createHash('sha256').update(b).digest();return Array.from({length:8},(_,i)=>h.readUInt32LE(i*4))}
const Q=x=>Math.round(x*1e9),id=x=>x==='a'?1:2,dir=x=>x===1?1:2;
function snapshot(player,root){const s=player.inspect(),pose=digest(root);maxRawErr=Math.max(maxRawErr,Math.abs(s.slots.reduce((n,q)=>n+q.effectiveWeight,0)-1));assert(Math.abs(s.slots.reduce((n,q)=>n+q.effectiveWeight,0)-1)<1e-12);return {head:[id(s.targetId),s.targetSerial,Q(s.fade?.elapsed??0),Q(s.fade?.duration??0),s.slots.length],pose,slots:s.slots.map(q=>[q.serial,id(q.id),dir(q.direction),Q(q.weight),Q(q.effectiveWeight),Q(q.time),Q(q.duration),(q.paused?1:0)|(q.running?2:0)|(q.tracksShared?4:0),q.sourceTrackCount])}}
const old=await load(),op=makeClipPlayer(old.contract,old.root);op.update(.23);op.play('b');op.update(.03);const oldBefore=digest(old.root);op.play('a');op.update(0);const oldSnap=digest(old.root);assert.notDeepEqual(oldBefore,oldSnap);op.dispose();
const sourceR3=await load(),p=makeInterruptPlayer(sourceR3.contract,sourceR3.root),initialSHA=clipSHA(sourceR3.clips);assert.equal(initialSHA,'28716dcc4c26c2a22aa972f484a575880843347fe2fe7404e21b9cb2f02558b7');
p.update(.23);p.play('b');p.update(.03);
let rows=[],counts={accepted:0,noop:0,rejected:0,reverse:0,retrigger:0},maxSlots=0;
function event(op,action,d,dt){
 const before=snapshot(p,sourceR3.root);let ret;
 try{if(op===3)ret=p.reverse();else ret=p.play(action,{direction:d,retrigger:op===2});ret=ret?1:0}catch(e){if(!String(e).includes('slot capacity'))throw e;ret=2}
 p.update(0);const after=snapshot(p,sourceR3.root);assert.deepEqual(before.pose,after.pose);if(ret===2)assert.deepEqual(before,after);
 p.update(dt);const advance=snapshot(p,sourceR3.root);const request=op===3?before.head[0]:id(action),direction=op===3?(before.slots.find(s=>s[0]===before.head[1])[2]===1?2:1):dir(d);
 if(ret===1)counts.accepted++;else if(ret===0)counts.noop++;else counts.rejected++;if(op===3)counts.reverse++;if(op===2)counts.retrigger++;
 maxSlots=Math.max(maxSlots,before.slots.length,after.slots.length,advance.slots.length);
 if(rows.length)assert.deepEqual(rows.at(-1).advance,before,'actual contiguous previous pose/state');
 rows.push({seq:rows.length,op,request,direction,verdict:ret,dt:Q(dt),before,after,advance});
}
event(1,'a',1,.031);
let seed=0x193d81;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
for(let i=0;i<2400;i++){const a=rnd()<.5?'a':'b',choose=rnd();let op=choose<.14?3:choose<.45?2:1,d=op===3?1:rnd()<.5?-1:1;let dt=.004+rnd()*.047;if(i%31===0)dt=.2;event(op,a,d,dt)}
assert.equal(clipSHA(sourceR3.clips),initialSHA);p.dispose();assert.equal(p.mixer.stats.actions.total,0);
const words=[];const snap=s=>{words.push(...s.head,...s.pose);for(let i=0;i<8;i++)words.push(...(s.slots[i]??Array(9).fill(0)))};
for(const r of rows){words.push(r.seq,r.op,r.request,r.direction,r.verdict,r.dt);snap(r.before);snap(r.after);snap(r.advance)}
const stride=(6+3*(5+8+8*9))*4;assert.equal(words.length*4,stride*rows.length);const out=Buffer.alloc(16+words.length*4);out.write('BIR3',0,'ascii');out.writeUInt32LE(rows.length,4);out.writeUInt32LE(stride,8);for(let i=0;i<words.length;i++){assert(Number.isInteger(words[i])&&words[i]>=0&&words[i]<=0xffffffff);out.writeUInt32LE(words[i],16+i*4)}fs.writeFileSync('actual-private.bir',out);
const witnesses={firstReentry:0,retrigger:rows.findIndex(r=>r.op===2&&r.verdict===1),rejection:rows.findIndex(r=>r.verdict===2),weightRamp:rows.findIndex(r=>r.after.head[3]>0&&r.advance.head[3]>0&&r.advance.slots.length>=2),reorder:1,oldR2AfterPoseHashWords:oldSnap};
const meta={sourceGLBSHA:sha(source),diagnosticSHA:sha(bytes),sourceClipSHA:initialSHA,r3CodeSHA:sha(fs.readFileSync(path.join(r3,code))),three:THREE.REVISION,events:rows.length,poseCount,vertexCount,maxSlots,maxRawWeightError:maxRawErr,counts,witnesses,traceBytes:out.length,traceSHA:sha(out),scope:'actual CPU R3 pose/state observations, private only; pose hashes canonicalize signed zero, no model positions published'};
fs.writeFileSync('actual-private-meta.json',JSON.stringify(meta,null,2)+'\n');console.log(JSON.stringify(meta,null,2));
