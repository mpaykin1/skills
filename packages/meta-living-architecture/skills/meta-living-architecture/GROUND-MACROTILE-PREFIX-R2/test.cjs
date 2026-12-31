'use strict';
const T=require(process.env.THREE_MODULE||'three'),assert=require('node:assert/strict'),fs=require('fs'),{createMacrotiles}=require('./macrotiles.cjs');
assert.equal(T.REVISION,'160');
const g=new T.BoxGeometry(.2,.4,.16),mat=new T.MeshStandardMaterial({color:0xffffff}),parent=new T.Group(),baseline=new T.Group();
const children=[],old=[],tmp=new T.Object3D(),col=new T.Color();let roots=0;const width=7,height=5,spacing=8;
for(let cy=0;cy<height;cy++)for(let cx=0;cx<width;cx++){
 if((cx+2*cy)%11===0)continue;
 const count=4+(cx*3+cy*5)%9,m=new T.InstancedMesh(g,mat,count);
 for(let i=0;i<count;i++){tmp.position.set(cx*spacing+(i%3)*.42,cy*.15,-cy*spacing-(i/3|0)*.42);tmp.rotation.set(0,i*.23,0);tmp.scale.setScalar(.6+i*.04);tmp.updateMatrix();m.setMatrixAt(i,tmp.matrix);col.setHSL((i+cx)*.07,.7,.4);m.setColorAt(i,col);}
 m.computeBoundingSphere();m.boundingSphere.radius+=.09;baseline.add(m);m.userData={cx,cy};old.push(m);children.push({cx,cy,matrices:m.instanceMatrix.array,colors:m.instanceColor.array,boundingSphere:m.boundingSphere});roots+=count;
}
function chooseCount(c,cam){let p=new T.Vector3(c.cx*spacing,0,-c.cy*spacing).applyMatrix4(parent.matrixWorld),d=p.distanceTo(cam.position);return d<15?c.capacity:d<27?Math.max(1,Math.floor(c.capacity*.5)):d<45?Math.max(1,Math.floor(c.capacity*.2)):0;}
const a=createMacrotiles(T,{parent,geometry:g,material:mat,children,chooseCount,instanceIdIndependent:true});assert.equal(a.capacity,roots);assert(a.meshes.length<old.length);
const cam=new T.PerspectiveCamera(60,1,.05,150),F=new T.Frustum(),M=new T.Matrix4(),counts={near:0,mid:0,far:0},rows=[];
function records(ms){const out=[];for(let m of ms)for(let i=0;i<m.count;i++){const b=Buffer.from(m.instanceMatrix.array.buffer,m.instanceMatrix.array.byteOffset+i*64,64);const c=Buffer.from(m.instanceColor.array.buffer,m.instanceColor.array.byteOffset+i*12,12);out.push(Buffer.concat([b,c]).toString('hex'));}return out}
for(let orient of [1.8,.46])for(let shift of [0,1])for(let i=0;i<48;i++){
 const t=i*.19;cam.aspect=orient;cam.updateProjectionMatrix();cam.position.set(12+i*.71,2+(i%6)*.25,8-i*.82);cam.lookAt(15+Math.sin(t)*18,1,-20+Math.cos(t)*12);cam.updateMatrixWorld();
 for(let p of [parent,baseline]){p.position.set(shift*1.7,0,-shift*.4);p.rotation.y=shift*.04;p.scale.setScalar(1+shift*.03);p.updateMatrixWorld(true);}
 F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));const enabled=i%11!==0,allow=i%17!==0;
 for(let m of old){let c={...m.userData,capacity:m.instanceMatrix.count};m.count=chooseCount(c,cam);m.visible=enabled&&allow&&m.count>0;}
 const result=a.update(cam,{enabled,allow}),o=old.filter(m=>m.visible&&F.intersectsObject(m)),n=a.meshes.filter(m=>m.visible),x=records(o),y=records(n);
 assert.equal(x.length,new Set(x).size);assert.equal(y.length,new Set(y).size);assert.deepEqual(x.sort(),y.sort());assert.equal(result.submittedChildren,o.length);assert.equal(result.submittedInstances,y.length);assert(n.length<=o.length);
 for(let m of n){const [cx,cy]=m.name.slice(6).split(':').map(Number),s=o.filter(m=>m.userData.cx>>1===cx&&m.userData.cy>>1===cy);assert.deepEqual(records([m]),records(s));}
 for(let m of o){const p=new T.Vector3(m.userData.cx*spacing,0,-m.userData.cy*spacing).applyMatrix4(parent.matrixWorld),d=p.distanceTo(cam.position);counts[d<15?'near':d<27?'mid':'far']+=m.count;}
 let ver=a.meshes.map(m=>[m.instanceMatrix.version,m.instanceColor.version]);assert.equal(a.update(cam,{enabled,allow}).dirtyPrefixBytes,0);assert.deepEqual(a.meshes.map(m=>[m.instanceMatrix.version,m.instanceColor.version]),ver);
 rows.push({old:o.length,new:n.length,instances:y.length});
}
assert(counts.near&&counts.mid&&counts.far);assert.throws(()=>createMacrotiles(T,{parent,geometry:g,material:new T.MeshBasicMaterial({transparent:true}),children,chooseCount,instanceIdIndependent:true}));assert.throws(()=>createMacrotiles(T,{parent,geometry:g,material:mat,children,chooseCount}));assert.throws(()=>a.update(null));
const r={revision:T.REVISION,frames:rows.length,roots,children:old.length,macros:a.meshes.length,oldDraws:rows.reduce((s,x)=>s+x.old,0),newDraws:rows.reduce((s,x)=>s+x.new,0),triangleParity:true,exactTuplesAndOrder:true,noDuplicate:true,allTiers:counts,stationaryNoWrites:true,scope:'synthetic real Three CPU only, no WebGL or hardware performance claim'};a.dispose();assert.equal(parent.children.length,0);fs.writeFileSync('synthetic-receipt.json',JSON.stringify(r,null,2));console.log(r)
