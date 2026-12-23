import {hash} from './irregularity.mjs';
// Call after world.step, not inside a Rapier event callback. One physics step owner.
export function impactFracture(THREE,RAPIER,world,scene,structures,material,{maxFragments=96}={}){
 const panels=new Map(), fragments=new Map();
 function register(id,shape,threshold=12){if(panels.has(id))throw Error('Duplicate panel'); const group=structures.add(id,shape);panels.set(id,{group,shape,threshold,damage:0});return group;}
 function hit(id,impulse,point){const p=panels.get(id);if(!p||!Number.isFinite(impulse)||impulse<=0)return false;p.damage+=impulse;if(p.damage<p.threshold)return false;
 const {width=2,depth=2,height=.22,seed=1}=p.shape;const n=3,m=3;if(fragments.size+n*m>maxFragments)return false;
 const staged=[];const rand=k=>hash(`${id}:${seed}:${k}`);p.group.updateMatrixWorld(true);
 try{for(let z=0;z<m;z++)for(let x=0;x<n;x++){
 const k=z*n+x,w=width/n,d=depth/m;const corners=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([a,b],i)=>[(a*.84+(rand(`${k}:${i}:x`)-.5)*.13)*w,(b*.84+(rand(`${k}:${i}:z`)-.5)*.13)*d]);
 const verts=[];for(let j=0;j<2;j++)for(let i=0;i<4;i++)verts.push(corners[i][0],(j-.5)*height*(.85+.15*rand(`${k}:${i}:y`)),corners[i][1]);
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex([0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0]);geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,material);mesh.castShadow=mesh.receiveShadow=true;
 mesh.position.set((x+.5)*w-width/2,height/2,(z+.5)*d-depth/2).applyMatrix4(p.group.matrixWorld);p.group.getWorldQuaternion(mesh.quaternion);
 const desc=RAPIER.ColliderDesc.convexHull(new Float32Array(verts));if(!desc){geo.dispose();throw Error('Invalid hull');}let body;try{body=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(...mesh.position.toArray()).setRotation(mesh.quaternion).setCcdEnabled(true));world.createCollider(desc.setDensity(2.3).setFriction(.85).setRestitution(.1),body);}catch(e){if(body)world.removeRigidBody(body);geo.dispose();throw e;}staged.push({body,mesh});
 }}catch(e){for(const f of staged){world.removeRigidBody(f.body);f.mesh.geometry.dispose();}throw e;}
 structures.remove(id);panels.delete(id);staged.forEach((f,k)=>{scene.add(f.mesh);fragments.set(`${id}:${k}`,f);const v=f.mesh.position.clone().sub(new THREE.Vector3(point.x,point.y,point.z));if(v.lengthSq()<1e-8)v.set(0,1,0);v.normalize().multiplyScalar(Math.min(impulse,30)*.025);f.body.applyImpulse(v,true);});return true;
 }
 function sync(){for(const {body,mesh} of fragments.values()){const p=body.translation(),q=body.rotation();mesh.position.set(p.x,p.y,p.z);mesh.quaternion.set(q.x,q.y,q.z,q.w);}}
 return {register,hit,sync,dispose(){for(const id of panels.keys())structures.remove(id);panels.clear();for(const {body,mesh} of fragments.values()){world.removeRigidBody(body);scene.remove(mesh);mesh.geometry.dispose();}fragments.clear();}};
}
