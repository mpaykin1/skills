import {ResourcePool} from './resource-pool.mjs';
import {updateVisibility} from './visibility.mjs';
// Three.js injected by caller; no renderer-specific global state.
export class PrimalBridge {
 constructor(THREE){this.T=THREE;this.pool=new ResourcePool();this.entries=new Map();this.frustum=new THREE.Frustum();this.matrix=new THREE.Matrix4();this.size=new THREE.Vector2();}
 add(id,{group,meshes,bounds,thresholds,handles=[]}){
  if(this.entries.has(id)||!meshes.length||thresholds.length!==meshes.length-1||thresholds.some((n,i)=>!Number.isFinite(n)||n<=0||(i>0&&n>=thresholds[i-1])))throw Error('Invalid LOD entry');
  const e={group,meshes,thresholds,handles,localSphere:bounds.clone(),worldSphere:bounds.clone(),level:0};
  this.entries.set(id,e);return e;
 }
 remove(id){const e=this.entries.get(id);if(!e)return false;e.group.removeFromParent();this.entries.delete(id);for(const h of e.handles)h.release();return true;}
 frame(camera,renderer){
  camera.updateWorldMatrix(true,false);
  this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  this.frustum.setFromProjectionMatrix(this.matrix);
  renderer.getDrawingBufferSize(this.size);
  for(const e of this.entries.values()){e.group.updateWorldMatrix(true,false);e.worldSphere.copy(e.localSphere).applyMatrix4(e.group.matrixWorld);}
  updateVisibility(this.entries.values(),camera,this.frustum,this.size.y);
 }
 collect(completion){return this.pool.collect(completion);}
}
