// Independent local wet-face reflected moon illumination; actual two-segment source/receiver geometry audit.
// This is a bounded single-bounce spotlight approximation, not a general global illumination solver.
export function createWetBounce(T,root,scene,camera,moonPosition,sourceIntensity=.60,waterLevel=.225){
 root.updateMatrixWorld(true);camera.updateMatrixWorld(true);const V=(x,y,z)=>new T.Vector3(x,y,z),candidates=[],cam=camera.position.clone();
 const reg=/^(arcade pier [12]|near floodgate right eroded stone pier|fallen station clock|flooded ticket kiosk|original damaged tram body|cast iron canopy column [012])/;
 const eligible=root.children.filter(o=>reg.test(o.name));const v=[V(0,0,0),V(0,0,0),V(0,0,0)],a=V(0,0,0),n=V(0,0,0),tmp=V(0,0,0),lightDir0=moonPosition.clone().sub(V(0,waterLevel,0)).normalize();
 let tested=0;
 for(const owner of eligible)owner.traverse(o=>{
  if(!o.isMesh||!o.visible||o.material?.transparent||o.material?.isMeshBasicMaterial||o.isInstancedMesh||o.userData.flexible)return;const g=o.geometry,p=g.attributes.position,ix=g.index,m=o.matrixWorld,N=ix?.count||p.count;
  for(let i=0;i<N;i+=3){for(let j=0;j<3;j++)v[j].fromBufferAttribute(p,ix?ix.getX(i+j):i+j).applyMatrix4(m);a.copy(v[0]).add(v[1]).add(v[2]).multiplyScalar(1/3);if(a.y<waterLevel+.13||a.y>1.03||a.z<0.1||a.z>6.8||a.x<-5.0||a.x>7.8)continue;
   n.copy(v[1]).sub(v[0]).cross(tmp.copy(v[2]).sub(v[0]));const area=n.length()*.5;if(area<.0014)continue;n.normalize();
   const L=moonPosition.clone().sub(a).normalize(),R=V(-L.x,L.y,-L.z).normalize(),facing=n.dot(R.clone().negate()),viewFacing=n.dot(cam.clone().sub(a).normalize());if(facing<.16||viewFacing<.18||R.y<.05)continue;
   const dist=(a.y-waterLevel)/R.y,patch=a.clone().addScaledVector(R,-dist);if(dist<.23||dist>2.8||patch.x<-5.6||patch.x>5.9||patch.z>12||patch.z<-4)continue;
   const screen=a.clone().project(camera),sx=(screen.x+1)*.5,sy=(1-screen.y)*.5;if(sx<.03||sx>.97||sy<.46||sy>.94)continue;
   // Favor visible nearby lower wet faces, with finite receiver cone projected inside the frozen frame.
   const score=facing*viewFacing*Math.min(.4,area)*(1-.24*dist)+.012*(1-Math.abs(sy-.71));
   candidates.push({owner:owner.name,mesh:o,name:o.name,index:i/3,target:a.clone(),normal:n.clone(),patch,dist,L,R,facing,viewFacing,area,score,screen:[sx,sy]});tested++;
  }
 });
 candidates.sort((a,b)=>b.score-a.score);const ray=new T.Raycaster(),visible=o=>{for(let q=o;q;q=q.parent)if(q.visible===false)return false;return true},opaque=o=>visible(o)&&!o.material?.transparent&&!o.userData.flexible;
 const blockers=root.children.filter(o=>!(/^(terraced city house|hillside terrace|cypress silhouette|hilltop civic dome|distant waterfront masonry colonnade)/.test(o.name)));
 let checked=0,incidentBlocked=0,receiverBlocked=0,selected=null;
 for(const c of candidates.slice(0,140)){
   checked++;const p=c.patch.clone().add(V(0,.010,0));ray.set(p,c.L);ray.near=.018;ray.far=45;const incoming=ray.intersectObjects(blockers,true).find(q=>opaque(q.object));if(incoming){incidentBlocked++;continue;}
   const direction=c.target.clone().sub(p),d=direction.length();ray.set(p,direction.normalize());ray.near=.012;ray.far=d+.018;const hit=ray.intersectObjects(blockers,true).find(q=>opaque(q.object));if(!hit||hit.object!==c.mesh||Math.abs(hit.distance-d)>.025){receiverBlocked++;continue;}
   selected={...c,patch:p,targetHit:hit.point.clone(),rayDistance:hit.distance};break;
 }
 if(!selected)return{light:null,receipt:{status:'no verified local path; no source added',tested,checked,incidentBlocked,receiverBlocked,scope:'actual geometry negative audit'}};
 const c=selected,cos=Math.max(0,c.L.y),f=.02037+.97963*Math.pow(1-cos,5),radius=Math.min(.23,.17+c.dist*.035),angle=Math.atan(radius/c.dist),irradiance=sourceIntensity*f,energy=Math.min(.85,irradiance*c.dist*c.dist/Math.max(.2,c.facing));
 const light=new T.SpotLight(0xa1bed8,energy,c.dist+.24,angle,.68,2);light.name='local reflected moon energy from actual wet patch';light.position.copy(c.patch);light.target.position.copy(c.targetHit);light.castShadow=true;light.shadow.mapSize.set(256,256);light.shadow.camera.near=.025;light.shadow.camera.far=c.dist+.25;light.shadow.bias=-.00005;light.shadow.normalBias=.008;scene.add(light,light.target);
 // Frozen physical support masks calculated geometrically BEFORE the first A/B render; not expanded from pixel differences.
 const p0=c.targetHit.clone().project(camera),virtual=c.targetHit.clone();virtual.y=2*waterLevel-virtual.y;const p1=virtual.project(camera),bbox=(p,r)=>[Math.max(0,(p.x+1)*.5-r),Math.max(0,(1-p.y)*.5-r),Math.min(1,(p.x+1)*.5+r),Math.min(1,(1-p.y)*.5+r)];
 const masks=[bbox(p0,.13),bbox(p1,.15)].filter(q=>q[2]>q[0]&&q[3]>q[1]);
 return{light,receipt:{status:'actual clear incident and receiver rays, bounded local approximation',tested,checked,incidentBlocked,receiverBlocked,owner:c.owner,mesh:c.name,sourceTriangle:c.index,patch:c.patch.toArray(),target:c.targetHit.toArray(),normal:c.normal.toArray(),incident:c.L.toArray(),reflected:c.R.toArray(),rayDistance:c.rayDistance,nominalDistance:c.dist,incidenceCos:cos,fresnel:f,sourceIntensity,irradiance,emissionIntensity:energy,coneAngle:angle,receiverRadius:radius,normalFacing:c.facing,intendedMasks:masks,scope:'actual ray-tested single localized reflected light approximated by a range-limited shadowed cone; not full BRDF integration/GI'}};
}
