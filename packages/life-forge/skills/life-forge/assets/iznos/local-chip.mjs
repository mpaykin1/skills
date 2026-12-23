// Closed triangular wedge cut from one corner of rectangular stock.
// Both pieces share the same cut; convex hulls are exact for these shapes.
export function cornerChip(THREE,{width=1,height=1,depth=1,a=.25,b=.3}={}){
 if(![width,height,depth,a,b].every(Number.isFinite)||width<=0||height<=0||depth<=0||a<=0||a>=1||b<=0||b>=1)throw Error('Invalid chip dimensions');
 const x=width/2,z=depth/2,A=[x-width*a,z],B=[x,z-depth*b];
 const polygons=[[[-x,-z],[x,-z],B,A,[-x,z]],[B,[x,z],A]];
 return polygons.map(poly=>{const shape=new THREE.Shape();poly.forEach(([u,v],i)=>i?shape.lineTo(u,v):shape.moveTo(u,v));shape.closePath();const g=new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false,steps:1});g.translate(0,0,-height/2);g.rotateX(Math.PI/2);g.computeBoundingBox();g.computeBoundingSphere();return g;});
}
// Parent replacement is caller-owned; create both fragments before removing it.
export function spawnChip(THREE,RAPIER,world,scene,material,options={}){
 const geometries=cornerChip(THREE,options),pieces=[];const pos=options.position??[0,0,0],q=new THREE.Quaternion(...(options.rotation??[0,0,0,1])).normalize();
 try{for(let i=0;i<2;i++){const g=geometries[i],center=g.boundingBox.getCenter(new THREE.Vector3());g.translate(-center.x,-center.y,-center.z);const p=center.applyQuaternion(q).add(new THREE.Vector3(...pos));const desc=(i===0&&!options.dynamicBase?RAPIER.RigidBodyDesc.fixed():RAPIER.RigidBodyDesc.dynamic()).setTranslation(p.x,p.y,p.z).setRotation(q);const body=world.createRigidBody(desc);const mesh=new THREE.Mesh(g,material);pieces.push({body,mesh});const collider=RAPIER.ColliderDesc.convexHull(new Float32Array(g.attributes.position.array));if(!collider)throw Error('Invalid convex hull');world.createCollider(collider.setFriction(.8).setRestitution(.12),body);mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);}
 const sync=()=>{for(const {body,mesh} of pieces){mesh.position.copy(body.translation());mesh.quaternion.copy(body.rotation());}};sync();return {pieces,sync,dispose(){for(const {body,mesh} of pieces){world.removeRigidBody(body);scene.remove(mesh);mesh.geometry.dispose();}}};
 }catch(e){for(const {body,mesh} of pieces){world.removeRigidBody(body);scene.remove(mesh);}for(const g of geometries)g.dispose();throw e;}
}
