import assert from 'node:assert/strict';
import {selectOldSheet,buildSourceStitches,fnvGeometry,appendGeometryExact} from './weld-repair.mjs';
import {geometryTopology,triIntersects} from './collision-check.mjs';
export function verifyFixture(T,mergeGeometries){
 const material=new T.MeshStandardMaterial(),tram=new T.Group(),shell=new T.Mesh(new T.BoxGeometry(.03,.8,1.4),material);shell.name='dented lower steel panel';shell.position.set(1.415,.70,0);tram.add(shell);
 const ring=[[-.34,-.18],[-.16,-.18],[.14,-.18],[.34,-.14],[.34,.14],[.15,.18],[-.16,.18],[-.34,.14]],p=[],ix=[];
 for(const x of [1.435,1.449])for(const [z,y]of ring)p.push(x,.73+y,z);p.push(1.435,.73,0,1.449,.73,0);
 for(let j=0;j<8;j++){const a=(j+1)%8;ix.push(16,a,j,17,j+8,a+8,j,a,a+8,j,a+8,j+8);}
 // Fixture ring winding verified independently; front faces are outward.
 let v=0;const pt=i=>new T.Vector3(...p.slice(i*3,i*3+3));
 for(let i=0;i<ix.length;i+=3)v+=pt(ix[i]).dot(pt(ix[i+1]).cross(pt(ix[i+2])));
 if(v<0)for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();const sheet=new T.Mesh(g,material);sheet.name='worn repair sheet';tram.add(sheet);tram.updateMatrixWorld(true);
 const q=selectOldSheet(T,tram),stitches=buildSourceStitches(T,q);assert.equal(q.plate,sheet);assert.equal(q.panel,shell);assert.equal(stitches.length,3);assert.ok(stitches.every(s=>s.geometry));
 for(const s of stitches){const a=geometryTopology(T,s.geometry);assert.equal(a.boundary,0);assert.equal(a.nonManifold,0);assert.equal(a.orientation,0);assert.equal(a.degenerate,0);assert.equal(a.selfCrossing,0);assert.ok(a.volume>0);assert.ok(s.contacts.every(c=>c.gap>0));}
 const off=stitches[0].geometry.clone(),mesh=new T.Mesh(off,material),swap=appendGeometryExact(T,mergeGeometries,mesh,[stitches[1].geometry]),base=fnvGeometry(off);swap.set(true);const high=fnvGeometry(mesh.geometry);swap.set(false);assert.equal(mesh.geometry,off);assert.equal(fnvGeometry(mesh.geometry),base);swap.set(true);assert.equal(fnvGeometry(mesh.geometry),high);
 const dup=sheet.clone();tram.add(dup);tram.updateMatrixWorld(true);assert.throws(()=>selectOldSheet(T,tram),/uniquely/);dup.removeFromParent();shell.visible=false;assert.throws(()=>selectOldSheet(T,tram),/uniquely/);shell.visible=true;
 const bad=stitches[1].geometry.clone();bad.deleteAttribute('sourceMetres');assert.throws(()=>appendGeometryExact(T,mergeGeometries,mesh,[bad]),/schema/);
 const v3=(...a)=>new T.Vector3(...a);const a=[v3(0,0,0),v3(1,0,0),v3(0,1,0)],b=[v3(.3,.3,-1),v3(.3,.3,1),v3(.5,.1,.1)],c=[v3(2,0,0),v3(3,0,0),v3(2,1,0)];assert.ok(triIntersects(T,a,b));assert.ok(!triIntersects(T,a,c));
 return {fixtureStitches:3,exactAppendRollback:true,threeRejectedInvalidCases:3,triangleSAT:true};
}
