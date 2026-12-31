'use strict';
// Original source-only adapter, independently usable with Three.js r160.
// Each child is an immutable, source-ordered local-space instance prefix.
// The caller must retain original conservative child spheres and original LOD policy.
// Only one camera/frustum per preparation: call again before rendering any distinct camera.
function createMacrotiles(T,{parent,geometry,material,children,tileSize=2,chooseCount,instanceIdIndependent=false}) {
  if(String(T.REVISION)!=='160') throw Error('revalidate Three revision before use');
  if(!parent?.isObject3D||!geometry?.isBufferGeometry||!material?.isMaterial||material.transparent||material.opacity!==1||!material.depthTest||!material.depthWrite||(material.transmission||0)!==0||!instanceIdIndependent||material.blending!==T.NormalBlending||!Number.isInteger(tileSize)||tileSize!==2||typeof chooseCount!=='function'||!Array.isArray(children))throw Error('opaque source-only contract');
  const batches=[],cells=new Set(),map=new Map(),F=new T.Frustum(),worldProjection=new T.Matrix4(),sphere=new T.Sphere();
  // Require row-major child order to preserve source ordering inside every macro.
  let last=[-Infinity,-Infinity];
  for(const c of children) {
    const {cx,cy,matrices,colors,boundingSphere}=c;
    if(!Number.isInteger(cx)||!Number.isInteger(cy)||cx<0||cy<0||cy<last[1]||cy===last[1]&&cx<=last[0]||!(matrices instanceof Float32Array)||!(colors instanceof Float32Array)||matrices.length%16||colors.length!==matrices.length/16*3||!boundingSphere?.isSphere||!(boundingSphere.radius>=0)||!matrices.every(Number.isFinite)||!colors.every(Number.isFinite))throw Error('invalid child source prefix');
    last=[cx,cy];const key=cx+':'+cy;if(cells.has(key))throw Error('duplicate child cell');cells.add(key);
    const count=matrices.length/16;if(!count)continue;
    const k=Math.floor(cx/tileSize)+':'+Math.floor(cy/tileSize);
    if(!map.has(k))map.set(k,[]);
    map.get(k).push({...c,matrices:matrices.slice(),colors:colors.slice(),boundingSphere:boundingSphere.clone(),capacity:count,selected:0,visible:false});
  }
  for(const [key,list] of map) {
    const capacity=list.reduce((a,b)=>a+b.capacity,0),m=new T.InstancedMesh(geometry,material,capacity);
    m.name='macro-'+key;m.visible=false;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.setColorAt(0,new T.Color(1,1,1));m.instanceColor.setUsage(T.DynamicDrawUsage);parent.add(m);
    batches.push({key,list,capacity,m,signature:''});
  }
  let active=false;
  function update(camera,{enabled=true,allow=true,context=null}={}) {
    if(!camera?.isCamera)throw Error('camera required');active=!!enabled&&!!allow;
    camera.updateWorldMatrix(true,false);parent.updateWorldMatrix(true,false);
    F.setFromProjectionMatrix(worldProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    // Validate input count policies before mutating renderer state, even when disabled.
    const plan=batches.map(q=>q.list.map(c=>{
      const k=chooseCount(c,camera,context);
      if(!Number.isInteger(k)||k<0||k>c.capacity)throw Error('invalid tier count');
      return {k,visible:active&&k>0&&F.intersectsSphere(sphere.copy(c.boundingSphere).applyMatrix4(parent.matrixWorld))};
    }));
    let uploads=0,submittedChildren=0,submittedInstances=0,submittedMacros=0;
    for(let i=0;i<batches.length;i++) {
      const q=batches[i],counts=plan[i].map((r,j)=>{const c=q.list[j];c.selected=r.k;c.visible=r.visible;return r.visible?r.k:0;});
      const n=counts.reduce((a,b)=>a+b,0),s=counts.join(',');
      q.m.count=n;q.m.visible=n>0;submittedInstances+=n;submittedMacros+=n>0?1:0;submittedChildren+=counts.filter(k=>k>0).length;
      if(s===q.signature)continue;
      q.signature=s;let off=0;
      for(let j=0;j<counts.length;j++) {const k=counts[j],c=q.list[j];if(!k)continue;
        q.m.instanceMatrix.array.set(c.matrices.subarray(0,k*16),off*16);q.m.instanceColor.array.set(c.colors.subarray(0,k*3),off*3);off+=k;
      }
      if(n) {
        const {instanceMatrix:ma,instanceColor:co}=q.m;ma.clearUpdateRanges();co.clearUpdateRanges();ma.addUpdateRange(0,n*16);co.addUpdateRange(0,n*3);ma.needsUpdate=true;co.needsUpdate=true;uploads+=n*76;
      }
    }
    return {submittedChildren,submittedInstances,submittedMacros,dirtyPrefixBytes:uploads,active};
  }
  function dispose() {for(const q of batches){parent.remove(q.m);q.m.dispose();}batches.length=0;}
  return {update,dispose,meshes:batches.map(q=>q.m),capacity:batches.reduce((a,q)=>a+q.capacity,0)};
}
module.exports={createMacrotiles};
