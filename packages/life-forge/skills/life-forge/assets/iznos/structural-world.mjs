import {branchedMesh} from './branch-crack.mjs';
import {persistentRubble} from './persistent-physics.mjs';
// Root scene must have identity transform; Rapier world uses the same world coordinates.
export function structuralWorld(THREE,RAPIER,world,scene,materials,options={}){
 const pieces=new Map(), rubble=persistentRubble(RAPIER,world,options);
 function add(id,{kind='road',position=[0,0,0],rotation=null,...shape}={}){
  if(pieces.has(id))throw Error('Duplicate structure ID');
  const {group}=branchedMesh(THREE,shape,materials.concrete,materials.steel);
  group.position.set(...position); if(rotation)group.quaternion.set(...rotation).normalize(); else if(kind==='wall')group.rotation.x=Math.PI/2;
  group.updateMatrixWorld(true);
  const body=world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  try { group.traverse(m=>{if(!m.isMesh)return;const g=m.geometry,a=g.attributes.position,v=new Float32Array(a.count*3),p=new THREE.Vector3();for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld);p.toArray(v,i*3);}const ix=g.index?Uint32Array.from(g.index.array):Uint32Array.from({length:a.count},(_,i)=>i);world.createCollider(RAPIER.ColliderDesc.trimesh(v,ix).setFriction(.85),body);});scene.add(group);pieces.set(id,{group,body});return group; }
  catch(e){world.removeRigidBody(body);group.traverse(m=>{if(m.isMesh)m.geometry.dispose();});throw e;}
 }
 function remove(id){const p=pieces.get(id);if(!p)return;world.removeRigidBody(p.body);scene.remove(p.group);p.group.traverse(m=>{if(m.isMesh)m.geometry.dispose();});pieces.delete(id);}
 return {add,remove,rubble,dispose(){for(const id of [...pieces.keys()])remove(id);rubble.dispose();}};
}
