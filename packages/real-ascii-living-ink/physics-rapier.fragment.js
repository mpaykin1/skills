
// One physics world, driven by the existing fixed-step FrameLoop.
const physicsWorld=new R.World({x:0,y:-9.81,z:0});
physicsWorld.timestep=1/60;
scene.updateMatrixWorld(true);
const staticBody=physicsWorld.createRigidBody(R.RigidBodyDesc.fixed());
let fixedMeshes=0;
function staticMesh(mesh){
 const g=mesh.geometry,p=g.attributes.position,points=new Float32Array(p.count*3),v=new T.Vector3();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);points.set([v.x,v.y,v.z],i*3);}
 const idx=g.index?Uint32Array.from(g.index.array):Uint32Array.from({length:p.count},(_,i)=>i);
 physicsWorld.createCollider(R.ColliderDesc.trimesh(points,idx).setFriction(.85),staticBody);fixedMeshes++;
}
for(const o of scene.children){if(o.isMesh&&o.geometry===geom)staticMesh(o);}
tree.traverse(o=>{if(o.isMesh)staticMesh(o)});
shrine.traverse(o=>{if(o.isMesh)staticMesh(o)});
const anchor=new T.Vector3(0,3.16,0).applyMatrix4(shrine.matrixWorld);
const mount=physicsWorld.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(anchor.x,anchor.y,anchor.z));
const length=1.17,tilt=new T.Quaternion().setFromAxisAngle(new T.Vector3(.88,0,.47).normalize(),.64),offset=new T.Vector3(0,length,0).applyQuaternion(tilt);
const initial=anchor.clone().sub(offset);
const bellBody=physicsWorld.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(initial.x,initial.y,initial.z).setRotation(tilt).setLinearDamping(.065).setAngularDamping(.1).setCcdEnabled(true));
physicsWorld.createImpulseJoint(R.JointData.spherical({x:0,y:0,z:0},{x:0,y:length,z:0}),mount,bellBody,true);
const bell=new T.Group();bell.name='Carved pendulum reliquary';scene.add(bell);
// Profiled, fluted stone weight; physics hull derives from its actual geometry.
const profile=[[0,-.38],[.12,-.38],[.22,-.32],[.31,-.21],[.34,-.13],[.30,-.06],[.20,.05],[.18,.15],[.18,.25],[.11,.32],[.08,.37],[0,.37]].map(([x,y])=>new T.Vector2(x,y));
const bellGeo=new T.LatheGeometry(profile,24);
const bp=bellGeo.attributes.position;
for(let i=0;i<bp.count;i++){let x=bp.getX(i),y=bp.getY(i),z=bp.getZ(i),a=Math.atan2(z,x),f=1+.085*Math.cos(a*8)+.018*Math.sin(a*13+y*19);bp.setXYZ(i,x*f,y,z*f);}
bellGeo.computeVertexNormals();
const bellMesh=new T.Mesh(bellGeo,new T.MeshStandardMaterial({color:0xc2c0b7,roughness:.83,metalness:.07}));bellMesh.userData.asciiMaterial='stone';bell.add(bellMesh);
const hull=R.ColliderDesc.convexHull(Float32Array.from(bp.array));if(!hull)throw Error('Bell hull failed');physicsWorld.createCollider(hull.setDensity(2.4).setRestitution(.15).setFriction(.68),bellBody);
const lineGeo=new T.BufferGeometry();lineGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(6),3));const rope=new T.Line(lineGeo,new T.LineBasicMaterial({color:0xb5b3aa}));rope.frustumCulled=false;scene.add(rope);
const top=new T.Vector3(),end=new T.Vector3();
let physicsSteps=0,maximumJointError=0,windClock=0;
function physicsStep(dt){windClock+=dt;bellBody.resetForces(false);bellBody.addForce({x:.10*Math.sin(windClock*.71),y:0,z:.19*Math.sin(windClock*1.13)},true);physicsWorld.step();physicsSteps++;}
function syncPhysics(){const p=bellBody.translation(),r=bellBody.rotation();bell.position.set(p.x,p.y,p.z);bell.quaternion.set(r.x,r.y,r.z,r.w);top.set(0,.37,0).applyQuaternion(bell.quaternion).add(bell.position);const a=lineGeo.attributes.position;a.setXYZ(0,anchor.x,anchor.y,anchor.z);a.setXYZ(1,top.x,top.y,top.z);a.needsUpdate=true;end.set(0,length,0).applyQuaternion(bell.quaternion).add(bell.position);maximumJointError=Math.max(maximumJointError,end.distanceTo(anchor));}
syncPhysics();
const ray=new T.Raycaster(),ndc=new T.Vector2();let tapStart=null;
canvas.addEventListener('pointerdown',e=>{tapStart=[e.clientX,e.clientY]});
canvas.addEventListener('pointerup',e=>{if(!tapStart||Math.hypot(e.clientX-tapStart[0],e.clientY-tapStart[1])>8)return;const rect=canvas.getBoundingClientRect();ndc.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);ray.setFromCamera(ndc,camera);if(ray.intersectObject(bellMesh,false).length){const d=ray.ray.direction;bellBody.applyImpulse({x:d.x*.85,y:0,z:d.z*.85},true);}});
