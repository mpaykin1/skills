import assert from 'node:assert/strict';
import * as T from '../abyss-recovery/triage/deps/node_modules/three/build/three.module.js';
import {mergeGeometries} from '../abyss-recovery/triage/deps/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
import {buildWaterContact} from './sol-water-contact.mjs';
import {makeWaterReflectionSources} from './sol-water-reflection.mjs';
const lev=.225,mat=new T.MeshStandardMaterial(),V=(...a)=>new T.Vector3(...a),report={case:'real Three geometry, not renderer; expose contact parity and mixed reflection span controls',checks:{}};
function record(name,ok,detail){report.checks[name]={pass:!!ok,detail};}
function meshField(name,geo,queries){const root=new T.Group();const m=new T.Mesh(geo,mat);m.name=name;root.add(m);const f=buildWaterContact(T,root,lev);return {queries:queries.map(([x,z])=>({x,z,d:f.sample(x,z)})),openRows:f.receipt.slices.map(s=>s.openRows),occupied:f.receipt.slices.map(s=>s.occupied)};}
const sideA=new T.PlaneGeometry(1,1,2,2).rotateY(Math.PI/2).translate(-.5,lev,0),sideB=new T.PlaneGeometry(1,1,2,2).rotateY(-Math.PI/2).translate(.5,lev,0);
const sheet=meshField('two separate open sheets, no enclosing volume',mergeGeometries([sideA,sideB]),[[0,0],[0,.3],[.85,0]]);
record('disconnected open sheets do not create volume',sheet.queries.every(q=>q.d.every(v=>v>0)),sheet);
const boxA=new T.BoxGeometry(1,1,1).translate(-.24,lev,0),boxB=new T.BoxGeometry(1,1,1).translate(.24,lev,0);
const union=meshField('overlapping closed bodies in same geometry',mergeGeometries([boxA,boxB]),[[0,0],[-.54,0],[.54,0],[.9,0]]);
record('same-owner overlapping solids union, not XOR',union.queries.slice(0,3).every(q=>q.d.every(v=>v<0))&&union.queries[3].d.every(v=>v>0),union);
const tube=new T.LatheGeometry([new T.Vector2(.58,-.5),new T.Vector2(.98,-.5),new T.Vector2(.98,.5),new T.Vector2(.58,.5),new T.Vector2(.58,-.5)],48).translate(0,lev,0);
const hole=meshField('closed pipe cross-section with hollow bore',tube,[[0,0],[.76,0],[1.2,0]]);
record('nested genuine hole remains open',hole.queries[0].d.every(v=>v>0)&&hole.queries[1].d.every(v=>v<0)&&hole.queries[2].d.every(v=>v>0),hole);
const root=new T.Group(),tram=new T.Group(),arch=new T.Group(),city=new T.Group();tram.name='original damaged tram body';arch.name='arcade pier 2';city.name='terraced city house';root.add(tram,arch,city);const batch=new T.Mesh(mergeGeometries([new T.BoxGeometry(1,1,1),new T.BoxGeometry(1,1,1).translate(2,0,0),new T.BoxGeometry(1,1,1).translate(4,0,0)]),mat);root.add(batch);
const old=batch.geometry.index,meta=new WeakMap([[batch,[{start:0,end:12,owner:arch},{start:12,end:24,owner:city},{start:24,end:36,owner:tram}]]]);const lamp=new T.PointLight(),glass=new T.MeshStandardMaterial({emissive:0xffffff,emissiveIntensity:.14}),emit=new T.Mesh(new T.BoxGeometry(),glass);root.add(lamp,emit);
const controls=makeWaterReflectionSources(T,root,meta,{tram,lamp,emitters:[emit],glass:new Set([glass])});
controls.prepare();controls.hideSource('tram',false);let restore=controls.apply(false),tramOff=batch.geometry.index.count;restore();
record('mixed batch tram isolation and exact restoration',tramOff===72&&batch.geometry.index===old,{original:108,expectedOff:72,actualOff:tramOff,restored:batch.geometry.index===old});
controls.hideSource('city',false);restore=controls.apply(true);let twoOff=batch.geometry.index.count;const boosted=glass.emissiveIntensity;restore();
record('two source combination in mixed batch and glass intensity restored',twoOff===36&&batch.geometry.index===old&&Math.abs(glass.emissiveIntensity-.14)<1e-9&&boosted===.14*12,{expectedOff:36,actualOff:twoOff,boosted,restoredIntensity:glass.emissiveIntensity,restoredIndex:batch.geometry.index===old});
controls.hideSource('tram',true);restore=controls.apply(false);const cityOnly=batch.geometry.index.count;restore();record('cache key includes reenabled tram independently of city',cityOnly===72&&batch.geometry.index===old,{expected:72,actual:cityOnly,restored:batch.geometry.index===old});controls.hideSource('city',true);controls.hideSource('lamp',false);restore=controls.apply(true);const disabled=!lamp.visible&&!emit.visible&&glass.emissiveIntensity===0;restore();record('lamp and glazing state exact restore',disabled&&lamp.visible&&emit.visible&&glass.emissiveIntensity===.14,{disabled,visible:[lamp.visible,emit.visible],restoredIntensity:glass.emissiveIntensity});
// Reprepare after replacing a batch's true index must not reuse the previous filter cache.
const replacement=new T.BufferAttribute(new Uint16Array([...old.array].reverse()),1);batch.geometry.setIndex(replacement);
controls.prepare();controls.hideSource('tram',false);restore=controls.apply(false);const selected=Array.from(batch.geometry.index.array),expected=Array.from(replacement.array).slice(0,72);restore();
record('reprepare uses actual replacement indices',JSON.stringify(selected)===JSON.stringify(expected)&&batch.geometry.index===replacement,{currentIndex:batch.geometry.index===replacement,selected: selected.length});
controls.hideSource('tram',true);
const nonIndexed=new T.Mesh(mergeGeometries([new T.BoxGeometry().toNonIndexed(),new T.BoxGeometry().toNonIndexed()]),mat);root.add(nonIndexed);
meta.set(nonIndexed,[{start:0,end:12,owner:arch},{start:12,end:24,owner:city}]);
controls.prepare();controls.hideSource('arches',false);restore=controls.apply(false);const nidx=nonIndexed.geometry.index&&Array.from(nonIndexed.geometry.index.array);restore();record('non-indexed mixed batch restore stays null',nidx?.length===36&&nidx[0]===36&&nonIndexed.geometry.index===null,{offIndexCount:nidx?.length,first:nidx?.[0],restoredNull:nonIndexed.geometry.index===null});controls.hideSource('arches',true);
console.log(JSON.stringify(report,null,2));if(Object.values(report.checks).some(x=>!x.pass))process.exitCode=2;
