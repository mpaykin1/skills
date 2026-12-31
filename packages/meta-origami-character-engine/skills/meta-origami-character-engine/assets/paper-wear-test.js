import assert from 'node:assert/strict';
import * as THREE from 'three';
import {metaWearGeometry,metaWearMaterial,amplifyPaperMarks} from './paper-wear.js';
const make=p=>{let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,0,1,1,0,1,1,0,1],2));g.computeVertexNormals();return g};
const flat=make([0,0,0,1,0,0,0,1,0,1,0,0,1,1,0,0,1,0]);
const fold=make([0,0,0,1,0,0,0,1,0,1,0,0,0,0,1,0,1,0]);
for(let g of [flat,fold]){let before=Object.fromEntries(Object.entries(g.attributes).map(([k,a])=>[k,Array.from(a.array)]));metaWearGeometry(g);for(let [k,v] of Object.entries(before))assert.deepEqual(Array.from(g.attributes[k].array),v);assert.equal(g.attributes._origamiWear.count,6);}
const a=flat.attributes._origamiWear.array,b=fold.attributes._origamiWear.array;
assert.deepEqual([a[0],a[3],a[6]],[2,2,2]);assert(b[0]>.69&&b[0]<.72);assert.deepEqual([b[3],b[6]],[0,0]);
const base=new THREE.MeshStandardMaterial(),m=metaWearMaterial(base);assert.notEqual(m,base);assert.equal(metaWearMaterial(base),m);assert.equal(m.map,base.map);assert.equal(m.normalMap,base.normalMap);
const shader={vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment>'};m.onBeforeCompile(shader);assert(shader.vertexShader.includes('vOwDist=_origamiWear'));assert(shader.fragmentShader.includes('owRidge'));
const clean=new Uint8ClampedArray([230,230,230,255,230,230,230,255]),painted=new Uint8ClampedArray([230,230,230,255,180,210,250,255]);amplifyPaperMarks(clean,painted);assert.deepEqual([...painted],[230,230,230,255,155,200,255,255]);assert.throws(()=>amplifyPaperMarks(clean,painted,2));
console.log('Origami paper wear CPU: actual crease, coplanar exclusion, original attrs, material pointers, contrast exact');
