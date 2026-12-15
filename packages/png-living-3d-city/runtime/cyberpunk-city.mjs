// Original META adapter, not a copy of CityGen or N8AO.
// Pass the pinned Three.js and CityGen modules from the host bundler.
export function createCyberpunkDistrict({THREE,citygen,seed=7,width=560,depth=460}){
 if(!THREE?.InstancedMesh||!citygen?.generateCity||!citygen?.buildRoadMeshes) throw Error("CityGen and Three.js runtime required");
 const city=citygen.generateCity({seed,character:"city",width,depth});
 const root=new THREE.Group(),roads=citygen.buildRoadMeshes(city,{palette:{asphalt:"#17202a"},shadows:false});
 root.add(roads);
 const hash=(n)=>{let a=Math.imul(n|0,1597334677);a=Math.imul(a^(a>>>16),2246822519);return ((a^(a>>>13))>>>0)/4294967296};
 const towers=city.buildings.map((b,i)=>({...b,h:Math.max(b.height,22+hash(seed+i*7)**2*105),s:hash(seed+i*19)}));
 const geometry=new THREE.BoxGeometry(1,1,1);
 const material=new THREE.MeshStandardMaterial({color:0x263746,roughness:.48,metalness:.36});
 const roofMat=new THREE.MeshStandardMaterial({color:0x364651,roughness:.7});
 const facadeMat=new THREE.MeshBasicMaterial({color:0xffffff});
 const floors=[],roofs=[],windows=[];
 for(const b of towers){
  const w=b.width,d=b.depth,h=b.h,y=b.y||0,rot=b.yaw||0,co=Math.cos(rot),si=Math.sin(rot);
  if(![w,d,h,b.x,b.z,rot].every(Number.isFinite)||w<1||d<1)continue;
  const put=(arr,x,z,yy,sx,sy,sz,col=0xffffff)=>arr.push({x:b.x+x*co+z*si,z:b.z-x*si+z*co,y:y+yy,w:sx,h:sy,d:sz,rot,col});
  put(floors,0,0,h*.37,w,h*.74,d);put(floors,0,0,h*.87,w*.78,h*.26,d*.79);
  put(roofs,0,0,h+1.5,w*.46,3,d*.47);put(roofs,w*.15,d*.15,h+6,1,12,1);
  const palette=[0x79c5ff,0xffa94e,0xd96aba],col=palette[Math.floor(b.s*3)];
  for(const [bottom,tierHeight,tw,td] of [[0,h*.74,w,d],[h*.74,h*.26,w*.78,d*.79]]){
   for(let fy=2;fy<tierHeight-1;fy+=4){
    for(let xx=-tw/2+1.5;xx<tw/2-1;xx+=3)for(const side of [-1,1])if(hash(seed+Math.floor((xx+fy*17+b.x*43+side)*100))>.58)put(windows,xx,side*(td/2+.018),bottom+fy,1.2,1.5,.035,col);
    for(let zz=-td/2+1.5;zz<td/2-1;zz+=3)for(const side of [-1,1])if(hash(seed+Math.floor((zz+fy*19+b.z*47+side)*100))>.58)put(windows,side*(tw/2+.018),zz,bottom+fy,.035,1.5,1.2,col);
   }
  }
 }
 const dummy=new THREE.Object3D();
 function batch(items,mat,tint=false){const mesh=new THREE.InstancedMesh(geometry,mat,items.length);items.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.rot,0);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);if(tint)mesh.setColorAt(i,new THREE.Color(p.col));});mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();root.add(mesh);return mesh;}
 batch(floors,material);batch(roofs,roofMat);batch(windows,facadeMat,true);
 return {root,city,dispose(){root.removeFromParent();const gs=new Set(),ms=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of [].concat(o.material))ms.add(m)});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());}};
}
export function configureCyberpunkView({THREE,scene,camera,width=560,depth=460}){
 scene.background=new THREE.Color(0x080e19);scene.fog=new THREE.FogExp2(0x18283b,.003);
 const fill=new THREE.HemisphereLight(0x88bbff,0x171323,1.25);scene.add(fill);
 const key=new THREE.DirectionalLight(0x779bdb,1.7);key.position.set(-70,140,40);scene.add(key);
 camera.position.set(width*.04,175,depth*.04);camera.lookAt(0,0,0);return {fill,key};
}
