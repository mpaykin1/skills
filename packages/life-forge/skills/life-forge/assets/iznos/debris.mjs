import {hash} from './irregularity.mjs';
// Coordinates are local to an upright slab; ground returns world-space height.
export function debrisField(THREE,{seed=1,count=48,width=2,depth=2,height=.22,ground=()=>0}={},material){
 const group=new THREE.Group(),pieces=[],r=k=>hash(`${seed}:debris:${k}`); count=Math.max(0,Math.min(256,Math.floor(count)));
 for(let i=0;i<count;i++){
 const size=.018+Math.pow(r(i+'s'),2)*.12,g=new THREE.IcosahedronGeometry(size,0),p=g.attributes.position;
 for(let j=0;j<p.count;j++){const x=p.getX(j),y=p.getY(j),z=p.getZ(j),k=r(`${i}:${x}:${y}:${z}`);p.setXYZ(j,x*(.7+k*.6),y*.55*(.7+k*.6),z*(.7+k*.6));}g.computeVertexNormals();
 const m=new THREE.Mesh(g,material);m.castShadow=m.receiveShadow=true;const side=r(i+'side')<.5?-1:1; m.position.set(side*(width*.5+.04+r(i+'x')*.35),height+size,(r(i+'z')-.5)*depth);m.rotation.set(r(i+'a')*6,r(i+'b')*6,r(i+'c')*6);group.add(m);pieces.push({m,size,v:new THREE.Vector3(side*r(i+'vx')*.5,r(i+'vy')*.6,(r(i+'vz')-.5)*.5),spin:new THREE.Vector3(r(i+'rx')*4,r(i+'ry')*4,r(i+'rz')*4),sleep:false});}
 return {group,update(dt){dt=Math.min(.05,Math.max(0,dt));for(const q of pieces){if(q.sleep)continue;q.v.y-=9.81*dt;q.m.position.addScaledVector(q.v,dt);q.m.rotation.x+=q.spin.x*dt;q.m.rotation.y+=q.spin.y*dt;q.m.rotation.z+=q.spin.z*dt;const floor=ground(q.m.position.x,q.m.position.z)+q.size*1.3;if(q.m.position.y<floor){q.m.position.y=floor;q.v.y=Math.abs(q.v.y)*.22;q.v.x*=.55;q.v.z*=.55;q.spin.multiplyScalar(.5);if(q.v.length()<.18){q.sleep=true;}}}},dispose(){for(const q of pieces)q.m.geometry.dispose();group.clear();}};
}
// Vertex colors: deterministic mineral variation and localized iron oxidation.
export function weatherGeometry(THREE,geometry,{seed=1,metal=false,age=.7}={}){const p=geometry.attributes.position,c=new Float32Array(p.count*3),base=new THREE.Color(metal?0x66696a:0x77736b),stain=new THREE.Color(metal?0x91431f:0x49483b);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=.5+.5*Math.sin(x*19+Math.sin(z*13+seed)*2+y*7),grain=hash(`${seed}:${x}:${y}:${z}`),t=Math.max(0,Math.min(1,age*(n*.8+grain*.2))),v=base.clone().lerp(stain,t).multiplyScalar(.85+.25*grain);v.toArray(c,i*3);}geometry.setAttribute('color',new THREE.BufferAttribute(c,3));return geometry;}
