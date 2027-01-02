'use strict';
const assert=require('node:assert/strict'),THREE=require(process.argv[2]||'three'),A=require('./arrival.js');
const e={type:'lift',id:'synthetic-lift',a:'a',b:'b',rise:4.68,length:6},T={equal:(a,b)=>a===b,hubPorts:t=>[{x:0,z:0,edge:e}]},S={params:()=>({half:1.1}),basisHub:()=>new THREE.Matrix4(),basisConnector:(THREE,T,e,t)=>t===e.a?new THREE.Matrix4():new THREE.Matrix4().set(-1,0,0,0,0,1,0,e.rise,0,0,-1,e.length,0,0,0,1)};
const shared=new THREE.MeshStandardMaterial({color:0x888877}),custom=shared.clone();custom.name='Flush masonry facing';let disposed=0;
function source(){const group=new THREE.Group();for(const [p,d,m]of [[[0,-.12,-3],[5,.24,6],shared],[[2,1.4,-2],[.2,2.8,4],custom],[[0,2.7,-.15],[2.2,.25,.6],shared],[[0,1.2,.7],[.2,2.4,.4],shared]]){let q=new THREE.Mesh(new THREE.BoxGeometry(...d),m);q.position.fromArray(p);group.add(q)}
 const light=new THREE.PointLight(0xffae73,7,4,2);light.position.set(0,2.2,-1);group.add(light);
 return {group,lights:[light],dispose(){group.traverse(o=>o.geometry?.dispose());disposed++}}}
const base={group:new THREE.Group()};const z=A.addArrivalVistas(THREE,T,S,e,base,'synthetic',source);assert.equal(disposed,2);assert.equal(z.cells.length,2);
for(const c of z.cells){assert(c.stats.clippedTriangles>0&&c.stats.discardedTriangles>0&&c.stats.maxPortalZ<=0&&c.stats.maxInterpolationError<=1e-8&&c.stats.textureAdditions===0&&c.stats.ownedMaterials===1);for(const m of c.root.children.filter(o=>o.isMesh))assert(m.material===shared||m.material!==custom&&m.material.name===custom.name);}
let cam=new THREE.PerspectiveCamera(70,1,.05,150),checks=0;
for(const asp of [480/270,390/844])for(const zz of [.01,.5,3,5.5,5.99])for(const y of [0,2.34,4.68])for(const yaw of [0,Math.PI/4,Math.PI/2,Math.PI*3/4,Math.PI])for(const pitch of [-.5,0,.5]){
 cam.aspect=asp;cam.updateProjectionMatrix();cam.position.set(.4,y+1.65,zz);cam.lookAt(cam.position.x+Math.sin(yaw)*Math.cos(pitch),cam.position.y+Math.sin(pitch),cam.position.z+Math.cos(yaw)*Math.cos(pitch));cam.updateMatrixWorld(true);z.updateView(cam);
 for(const id of [0,1])for(const x of [-1.1,0,1.1])for(const yy of [0,1.29,2.58]){let p=new THREE.Vector3(x,(id?e.rise:0)+yy,id?e.length:0).project(cam);if(Math.abs(p.x)<=1&&Math.abs(p.y)<=1&&p.z>=-1&&p.z<=1)assert(z.visibleCells.includes(id));checks++}
}
for(const id of [0,1]){cam.position.set(0,(id?e.rise:0)+1.65,id?e.length-.01:.01);cam.lookAt(0,cam.position.y,id?e.length+1:-1);cam.updateMatrixWorld(true);z.updateView(cam);assert(z.visibleCells.includes(id));checks++}
z.setEnabled(false);assert(z.cells.every(v=>!v.root.visible));z.setEnabled(true);assert(z.cells.some(v=>v.root.visible));z.dispose();assert.equal(base.group.children.length,0);
console.log(JSON.stringify({checks,disposed,scope:'synthetic source meshes/portal projection, not owner native renderer'}));
