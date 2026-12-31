import * as T from 'three';
import assert from 'node:assert/strict';
import {collectLongitudinalCharts,prepareActualBatches,patchLongitudinalBatch} from './grain-uv.mjs';
const material={seat:new T.MeshStandardMaterial(),wood:new T.MeshStandardMaterial()};
const group=new T.Group(),tram=new T.Group();tram.add(group);
function fixture(name,role,x){
 const poly=new T.Shape();poly.moveTo(x-.12,.7);poly.lineTo(x+.12,.7);poly.lineTo(x+.12,.9);poly.lineTo(x-.12,.9);poly.closePath();
 const geometry=new T.ExtrudeGeometry(poly,{depth:.7,bevelEnabled:false});
 const p=geometry.attributes.position,n=geometry.attributes.normal,u=geometry.attributes.uv;
 geometry.setAttribute('sourceMetres',p.clone());
 for(let i=0;i<p.count;i++){
  const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));
  if(ax>=ay&&ax>=az)u.setXY(i,Math.fround(p.getZ(i)/1.42),Math.fround(p.getY(i)/1.42));
  else if(ay>=az)u.setXY(i,Math.fround(p.getX(i)/1.42),Math.fround(p.getZ(i)/1.42));
 }
 const mesh=new T.Mesh(geometry,material[role]);mesh.name=name;group.add(mesh);return mesh;
}
const seat=fixture('curved worn timber bench seat','seat',.75),wood=fixture('raked cracked seat back','wood',-.75);
const source=collectLongitudinalCharts(T,tram,group,material);
assert.equal(source.records.length,2);assert.equal(source.maps.seat.size,4);assert.equal(source.maps.wood.size,4);
for(const q of source.records){assert.equal(q.maxBefore,0);assert(q.minAfter>.99999);assert.equal(q.alreadyAlignedFaces,4);assert.equal(q.otherFacesUnchanged,4);}
const before=[seat.geometry,wood.geometry];const batch=prepareActualBatches(T,group,material,source);
assert.equal(batch.probe().enabled,false);assert.equal(batch.probe().currentCorrect,true);assert.deepEqual(batch.probe().selected,{seat:4,wood:4});
batch.set(true);assert.equal(batch.probe().enabled,true);assert(batch.probe().roles.every(q=>q.uvSeamDuplicates===0&&q.changedUVCorners===12&&q.protectedUVCorners===24));assert.notEqual(seat.geometry,before[0]);
batch.set(false);assert.equal(seat.geometry,before[0]);assert.equal(wood.geometry,before[1]);batch.set(true);assert.equal(batch.probe().currentCorrect,true);batch.set(false);
// Shared indexed corners at a true chart seam must split only the conflicting vertex;
// all geometric and arbitrary normalized attributes remain exact at source corners.
const indexed=new T.BufferGeometry();indexed.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0,1,1,0],3));indexed.setAttribute('normal',new T.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1],3));indexed.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1],2));indexed.setAttribute('sourceMetres',indexed.attributes.position.clone());indexed.setAttribute('custom',new T.BufferAttribute(new Uint8Array([4,5,6,7]),1,true));indexed.setIndex([0,1,2,1,3,2]);
const seam=patchLongitudinalBatch(T,indexed,new Map([[1,[.75,.25]]]));assert.equal(seam.receipt.uvSeamDuplicates,1);assert.equal(seam.receipt.newVertices,5);assert.equal(seam.receipt.verifiedNonUVScalars,60);assert.equal(seam.receipt.changedUVCorners,1);assert.equal(seam.receipt.protectedUVCorners,5);assert.equal(seam.on.attributes.custom.normalized,true);assert.equal(seam.off,indexed);assert.deepEqual(Array.from(indexed.index.array),[0,1,2,1,3,2]);
let negatives=0;function rejects(fn){assert.throws(fn);negatives++;}
const u=seat.geometry.attributes.uv;const selected=[...source.maps.seat.values()][0];const i=selected.face*3;let ox=u.getX(i),oy=u.getY(i);u.setXY(i,ox+.01,oy);rejects(()=>collectLongitudinalCharts(T,tram,group,material));u.setXY(i,ox,oy);
seat.material=new T.MeshStandardMaterial();rejects(()=>collectLongitudinalCharts(T,tram,group,material));seat.material=material.seat;
const clone=seat.clone();group.add(clone);rejects(()=>prepareActualBatches(T,group,material,source));group.remove(clone);
group.remove(wood);rejects(()=>prepareActualBatches(T,group,material,source));group.add(wood);
console.log(JSON.stringify({fixture:'synthetic positive and malformed source charts; not owner art or native asset',three:T.REVISION,sourceRecords:source.records.map(q=>({role:q.role,selected:q.selected,alreadyAlignedFaces:q.alreadyAlignedFaces,otherFacesUnchanged:q.otherFacesUnchanged,before:q.maxBefore,after:q.minAfter})),rollback:true,sharedSeam:seam.receipt,negativeCasesRejected:negatives},null,2));
