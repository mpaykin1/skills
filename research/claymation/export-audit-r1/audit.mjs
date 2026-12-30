import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { sampleMotion, toGLB } from './clayexport.mjs';
import { strict as A } from 'node:assert';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const scene=new T.Scene(), root=new T.Group();root.name='clay_actor'; scene.add(root);
function mesh(name){const m=new T.Mesh(new T.BoxGeometry(.26,.4,.3),new T.MeshStandardMaterial({color:0xb98150}));m.name=name;root.add(m);return m}
const feet=mesh('feet'), body=mesh('body'), tail=mesh('tail'), bend=mesh('bend');
const rest=bend.geometry.attributes.position.array.slice(); const bendAttr=bend.geometry.attributes.position;
function pose(t){const f=Math.round(t*12)%24;root.position.x=f*.025; body.rotation.z=Math.sin(f*Math.PI/12)*.16; feet.position.y=.2+.04*Math.sin(f*Math.PI/6);tail.visible=f%6<3;for(let j=0;j<bendAttr.count;j++)bendAttr.setX(j,rest[j*3]+.08*Math.sin(f*Math.PI/12)*rest[j*3+1]);bendAttr.needsUpdate=true;}
const clip=sampleMotion([root,feet,body,tail,bend],pose,{seconds:2,fps:12,loop:true});
A.equal(clip.tracks.length,4);A.equal(clip.duration,2);
const sampleTrack=clip.tracks.find(t=>t.name.endsWith('.position')&&t.name.startsWith(root.uuid));
A.ok(sampleTrack); A.equal(sampleTrack.getInterpolation(),T.InterpolateDiscrete);
for(let f=0;f<24;f++)A.ok(Math.abs(sampleTrack.values[f*3]-f*.025)<1e-6);
const stage={pose,meta:{seconds:2,fps:12,loop:true,still:0}};
const glb=await toGLB(scene,{stage,camera:null,name:'audit'});
const bytes=Buffer.from(glb), gltfjson=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
const parsed=await new GLTFLoader().parseAsync(glb,'');
A.equal(parsed.animations.length,1);A.equal(parsed.animations[0].tracks.length,4);
A.equal(gltfjson.animations[0].samplers.length,4);A.ok(gltfjson.animations[0].samplers.every(s=>s.interpolation==='STEP'));
A.equal(scene.children[0],root);const root2=parsed.scene.getObjectByName('clay_actor'),feet2=parsed.scene.getObjectByName('feet'),body2=parsed.scene.getObjectByName('body'),tail2=parsed.scene.getObjectByName('tail'),bend2=parsed.scene.getObjectByName('bend');
const mixer=new T.AnimationMixer(parsed.scene),action=mixer.clipAction(parsed.animations[0]);action.play();
let comparisons=0,max=0,checks=0;for(let f=0;f<24;f++){const t=f/12+.012;pose(f/12);mixer.setTime(t);for(const [x,y] of [[root.position.x,root2.position.x],[feet.position.y,feet2.position.y],[body.quaternion.z,body2.quaternion.z],[tail.visible?1:0,tail2.scale.x]]){max=Math.max(max,Math.abs(x-y));A.ok(Math.abs(x-y)<1e-6);comparisons++}checks++}
pose(.5);mixer.setTime(.5+.012);let differing=0;for(let j=0;j<bendAttr.count;j++)if(Math.abs(bendAttr.getX(j)-bend2.geometry.attributes.position.getX(j))>1e-7)differing++;
// at .5 sin(pi/2)=1, real vertex changes exist, GLB is unchanged.
A.ok(differing>0);A.equal(gltfjson.animations[0].channels.some(c=>c.target.path==='weights'),false);
mixer.setTime(0);const start=root2.position.x;mixer.setTime(2);A.equal(root2.position.x,start);
writeFileSync('diagnostic.glb',bytes);
const result={upstream:'426f589ec2548d68249477cab53ce7ce62e4114b',source_blob:'9802fc0f8050a71693611ecf4c58b7df8eea770f',three:T.REVISION,gate:'PASS_SCOPED_TRANSFORM_ROUNDTRIP; HOLD_VERTEX_DEFORMATION',glb_bytes:bytes.length,sha256:hash(bytes),sampled_frames:checks,transform_checks:comparisons,max_error:max,step_samplers:gltfjson.animations[0].samplers.length,loop_exact:true,vertex_positions_lost:differing,vertex_count:bendAttr.count,weight_channels:0,note:'CPU independent original exporter test. Synthetic geometry; no real game motion, shader parity, official validator, visual or mobile claim.'};
writeFileSync('receipt.json',JSON.stringify(result,null,2)+'\n');console.log(result);
