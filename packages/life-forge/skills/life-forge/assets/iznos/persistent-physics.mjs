// Rapier owns collision response, sleeping and wake-up. Pass initialized Rapier and world.
export function persistentRubble(RAPIER,world,{storage=null,key='organic-rubble-v1'}={}){
 const bodies=new Map(),saved=new Map(); let acc=0;
 function restore(){if(!storage)return;try{const data=JSON.parse(storage.getItem(key)||'[]');for(const [id,s] of data)if(s&&[...s.p,...s.q,...s.v,...s.w].every(Number.isFinite))saved.set(id,s);}catch{}}
 restore();
 function add(id,mesh,{radius=.1,mass=.2,vertices=null}={}){if(bodies.has(id))return bodies.get(id).body;const s=saved.get(id),p=s?.p||mesh.position.toArray(),q=s?.q||mesh.quaternion.toArray();const body=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(...p).setRotation({x:q[0],y:q[1],z:q[2],w:q[3]}).setCanSleep(true).setCcdEnabled(true));let desc=vertices?RAPIER.ColliderDesc.convexHull(new Float32Array(vertices)):null;desc=desc||RAPIER.ColliderDesc.ball(radius);world.createCollider(desc.setMass(mass).setFriction(.85).setRestitution(.12),body);if(s){body.setLinvel({x:s.v[0],y:s.v[1],z:s.v[2]},true);body.setAngvel({x:s.w[0],y:s.w[1],z:s.w[2]},true);if(s.sleep)body.sleep();}bodies.set(id,{body,mesh});return body;}
 function capture(id){const {body}=bodies.get(id),p=body.translation(),q=body.rotation(),v=body.linvel(),w=body.angvel();saved.set(id,{p:[p.x,p.y,p.z],q:[q.x,q.y,q.z,q.w],v:[v.x,v.y,v.z],w:[w.x,w.y,w.z],sleep:body.isSleeping()});}
 function remove(id){if(!bodies.has(id))return;capture(id);world.removeRigidBody(bodies.get(id).body);bodies.delete(id);}
 function save(){for(const id of bodies.keys())capture(id);if(storage)storage.setItem(key,JSON.stringify([...saved]));}
 function sync(){for(const {body,mesh} of bodies.values()){const p=body.translation(),q=body.rotation();mesh.position.set(p.x,p.y,p.z);mesh.quaternion.set(q.x,q.y,q.z,q.w);}}
 function update(dt){acc+=Math.max(0,Math.min(.1,dt));world.timestep=1/60;while(acc>=1/60){world.step();acc-=1/60;}sync();}
 return {add,remove,save,sync,update,dispose(){for(const id of [...bodies.keys()])remove(id);save();}};
}
