import {frustumPlanes,cpuVisible} from './meta-gpu-visibility.mjs';
// Static opaque Three.js instance compaction; opt-in semantic tag required.
export function createThreeVisibility(THREE,{enabled=true}={}){
  const batches=[], vp=new THREE.Matrix4(), world=new THREE.Matrix4(), local=new THREE.Matrix4(), c=new THREE.Vector3();
  function eligible(mesh){
    const mat=mesh.material,g=mesh.geometry;
    return mesh.isInstancedMesh&&mesh.userData?.metaVisibilitySafe===true&&!mesh.castShadow&&!Array.isArray(mat)&&!mat.transparent&&mat.opacity===1&&!mesh.morphTexture&&!Object.keys(g.morphAttributes||{}).length&&!Object.values(g.attributes).some(a=>a.isInstancedBufferAttribute)&&mesh.instanceMatrix.itemSize===16&&(!mesh.instanceColor||mesh.instanceColor.itemSize===3);
  }
  function add(mesh){
    if(!eligible(mesh)||batches.some(b=>b.mesh===mesh))return false;
    mesh.geometry.computeBoundingSphere();
    const sphere=mesh.geometry.boundingSphere;
    if(!sphere||!Number.isFinite(sphere.radius)||sphere.radius<0)return false;
    const count=mesh.count,mat=mesh.instanceMatrix,colors=mesh.instanceColor,fullM=mat.clone(),fullC=colors?.clone()||null;
    const b={mesh,count,mat,colors,fullM,fullC,bounds:new Float32Array(count*4),ids:new Uint32Array(count),last:new Uint32Array(count),lastN:count,prevWorld:null,originalRaycast:mesh.raycast};
    for(let i=0;i<count;i++)b.last[i]=i;
    mesh.raycast=function(raycaster,hits){const n=this.count,m=this.instanceMatrix,k=this.instanceColor;this.count=count;this.instanceMatrix=fullM;this.instanceColor=fullC;
      try{return b.originalRaycast.call(this,raycaster,hits)}finally{this.count=n;this.instanceMatrix=m;this.instanceColor=k}};
    batches.push(b);return true;
  }
  function refresh(b){
    const m=b.mesh;m.updateWorldMatrix(true,false);const e=m.matrixWorld.elements;
    if(b.prevWorld&&e.every((v,i)=>v===b.prevWorld[i]))return;
    if(!e.every(Number.isFinite))throw Error('invalid world transform');
    const s=m.geometry.boundingSphere;
    for(let i=0;i<b.count;i++){
      local.fromArray(b.fullM.array,i*16);world.multiplyMatrices(m.matrixWorld,local);const a=world.elements;
      if(!a.every(Number.isFinite))throw Error('invalid instance transform');
      // Gershgorin upper bound of max singular value, including shear.
      const x=[a[0],a[1],a[2]],y=[a[4],a[5],a[6]],z=[a[8],a[9],a[10]],dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
      const xy=Math.abs(dot(x,y)),xz=Math.abs(dot(x,z)),yz=Math.abs(dot(y,z)),scale=Math.sqrt(Math.max(dot(x,x)+xy+xz,dot(y,y)+xy+yz,dot(z,z)+xz+yz));
      c.copy(s.center).applyMatrix4(world);b.bounds.set([c.x,c.y,c.z,s.radius*scale],i*4);
    }b.prevWorld=e.slice();
  }
  function apply(b,ids,n){
    if(n===b.lastN&&ids.subarray(0,n).every((id,i)=>id===b.last[i]))return;
    for(let j=0;j<n;j++){const i=ids[j];b.mat.array.set(b.fullM.array.subarray(i*16,i*16+16),j*16);if(b.colors)b.colors.array.set(b.fullC.array.subarray(i*3,i*3+3),j*3);}
    b.mesh.count=n;b.mat.needsUpdate=true;if(b.colors)b.colors.needsUpdate=true;b.last.set(ids.subarray(0,n));b.lastN=n;
  }
  function restore(b){for(let i=0;i<b.count;i++)b.ids[i]=i;apply(b,b.ids,b.count);}
  function setEnabled(v){enabled=!!v;if(!enabled)for(const b of batches)restore(b);}
  function update(camera){
    if(!enabled)return stats();
    try{camera.updateMatrixWorld(true);vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);const p=frustumPlanes(vp.elements);
      for(const b of batches){if(!b.mesh.visible)continue;refresh(b);const ids=cpuVisible(b.bounds,p,{out:b.ids});apply(b,ids,ids.length);}
    }catch(e){setEnabled(false);return {...stats(),error:String(e)}}
    return stats();
  }
  function stats(){return {enabled,batches:batches.length,original:batches.reduce((s,b)=>s+b.count,0),submitted:batches.reduce((s,b)=>s+b.mesh.count,0),originalTriangles:batches.reduce((s,b)=>s+b.count*(b.mesh.geometry.index?.count||b.mesh.geometry.attributes.position.count)/3,0),submittedTriangles:batches.reduce((s,b)=>s+b.mesh.count*(b.mesh.geometry.index?.count||b.mesh.geometry.attributes.position.count)/3,0),snapshotBytes:batches.reduce((s,b)=>s+b.fullM.array.byteLength+(b.fullC?.array.byteLength||0)+b.bounds.byteLength+b.ids.byteLength+b.last.byteLength,0)};}
  function dispose(){setEnabled(false);for(const b of batches)b.mesh.raycast=b.originalRaycast;batches.length=0;}
  return {add,update,setEnabled,stats,dispose};
}
