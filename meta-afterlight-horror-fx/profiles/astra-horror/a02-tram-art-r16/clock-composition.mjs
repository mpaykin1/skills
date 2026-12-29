// Original exact source clock composition transforms only. No scale, material, texture,
// replacement geometry, camera/exposure or light intensity modification.
import {groundClock,rectFootprint} from './clock-world-support.mjs';
import {trueClockBounds,clockProjectedMin} from './clock-module.mjs';
export const CLOCK_PLACEMENT={position:[-2.25,0,4.66],rotation:[-1.24,.65,.8]};
export function createClockComposition(T,root,clock,{deck,obstacles,colliders,referenceCamera,kiosk}={}){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),Q=new T.Quaternion();
 root.updateMatrixWorld(true);const base={position:clock.position.toArray(),rotation:clock.rotation.toArray().slice(0,3),scale:clock.scale.toArray()},inverse=clock.matrixWorld.clone().invert();
 const isChild=(o,p)=>{for(let x=o;x;x=x.parent)if(x===p)return true;return false};
 function parts(obj){const arr=[];obj.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes.position)return;arr.push({o,b:new T.Box3().setFromObject(o,true)})});return arr}
 const obstacleParts=[];for(let [name,o]of Object.entries(obstacles)){for(let q of parts(o))if(q.b.max.x>-5.7&&q.b.min.x<.1&&q.b.max.z>2&&q.b.min.z<7.7)obstacleParts.push({...q,owner:name})}
 for(let o of colliders){if(!o.isMesh||isChild(o,clock)||obstacleParts.some(q=>q.o===o))continue;const b=new T.Box3().setFromObject(o,true);if(b.max.x>-5.7&&b.min.x<.1&&b.max.z>2&&b.min.z<7.7)obstacleParts.push({o,b,owner:'existing world collider'})}
 const samples=[],full=[];let allMeshes=0;
 clock.traverse(o=>{if(!o.isMesh)return;allMeshes++;const attr=o.geometry.attributes.position,mat=inverse.clone().multiply(o.matrixWorld);let stride=Math.max(1,Math.floor(attr.count/18));for(let i=0;i<attr.count;i++){const a=V().fromBufferAttribute(attr,i).applyMatrix4(mat);full.push(a);if(i%stride===0||i===attr.count-1)samples.push(a)}});
 const ref=[.014,.48,.35,.91],referenceApproxKiosk=[.14,.25,.34,.68],refAspect=.72;
 const cam=referenceCamera;cam.updateMatrixWorld(true);const px=(q)=>{const v=q.clone().project(cam);return [(v.x+1)*.5,(1-v.y)*.5,v.z]};
 function projectPose(x,y,z,rot,points=samples){let q=new T.Quaternion().setFromEuler(new T.Euler(...rot)),scale=base.scale[0],min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],bb=[Infinity,Infinity,-Infinity,-Infinity],tmp=V(),proj=V(),offset=V(x,y,z);for(let p of points){tmp.copy(p).multiplyScalar(scale).applyQuaternion(q).add(offset);min[0]=Math.min(min[0],tmp.x);min[1]=Math.min(min[1],tmp.y);min[2]=Math.min(min[2],tmp.z);max[0]=Math.max(max[0],tmp.x);max[1]=Math.max(max[1],tmp.y);max[2]=Math.max(max[2],tmp.z);let a=proj.copy(tmp).project(cam),u=(a.x+1)*.5,v=(1-a.y)*.5;bb[0]=Math.min(bb[0],u);bb[1]=Math.min(bb[1],v);bb[2]=Math.max(bb[2],u);bb[3]=Math.max(bb[3],v);}
 const dial=[],ctr=px(V(0,0,.21).multiplyScalar(scale).applyQuaternion(q).add(V(x,y,z))),crown=px(V(-.105,1.18,.02).multiplyScalar(scale).applyQuaternion(q).add(V(x,y,z)));
 for(let i=0;i<64;i++){let a=i*Math.PI*2/64,p=V(.77*Math.cos(a),.77*Math.sin(a),.21).multiplyScalar(scale).applyQuaternion(q).add(V(x,y,z));let v=px(p);dial.push([v[0]*844,v[1]*490])}
 const mx=dial.reduce((a,p)=>a+p[0],0)/dial.length,my=dial.reduce((a,p)=>a+p[1],0)/dial.length,xx=dial.reduce((a,p)=>a+(p[0]-mx)**2,0)/dial.length,yy=dial.reduce((a,p)=>a+(p[1]-my)**2,0)/dial.length,xy=dial.reduce((a,p)=>a+(p[0]-mx)*(p[1]-my),0)/dial.length,disc=Math.hypot(xx-yy,2*xy),l1=(xx+yy+disc)/2,l2=(xx+yy-disc)/2,aspect=Math.sqrt(Math.max(0,l2/l1)),angle=Math.atan2(2*xy,xx-yy)*.5*180/Math.PI;
 return{bbox:bb,min,max,dialAspect:aspect,dialAngle:angle,crown:[crown[0]-ctr[0],crown[1]-ctr[1]],dialCenter:ctr.slice(0,2)};
 }
 const area=(b)=>Math.max(0,b[2]-b[0])*Math.max(0,b[3]-b[1]);const overlap=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
 function score(p){const b=p.bbox,delta=b.map((v,i)=>v-ref[i]),targetAngle=35;let s=delta.reduce((n,v)=>n+v*v,0)*18+Math.abs(p.dialAspect-refAspect)*.36+Math.abs(p.dialAngle-targetAngle)/180*.32;
  s+=Math.max(0,.015-b[0])*5+Math.max(0,b[3]-.95)*3+Math.max(0,.47-b[1])*2; s+=Math.max(0,overlap(b,referenceApproxKiosk)/area(referenceApproxKiosk)-.43)*.32;
  s+=Math.max(0,p.crown[0]+.012)*1.5+Math.max(0,p.crown[1]+.04)*1.2;return s
 }
 function setPose(p){clock.position.fromArray(p.position);clock.rotation.set(...p.rotation);clock.updateMatrixWorld(true);}
 function overlaps(a,b,t=.003){return Math.min(a.max.x,b.max.x)-Math.max(a.min.x,b.min.x)>t&&Math.min(a.max.y,b.max.y)-Math.max(a.min.y,b.min.y)>t&&Math.min(a.max.z,b.max.z)-Math.max(a.min.z,b.min.z)>t;}
 // Actual local triangle grid (not a long curved rail's whole AABB). Test both triangle edge
 // directions against each actual obstacle face. Broadphase entries retained as descriptive only.
 const cell=.24,grid=new Map(),obstacleTris=[],boundsLimit=new T.Box3(V(-4.6,-.3,2),V(-.7,2.8,8));
 const triBounds=(a,b,c)=>new T.Box3().setFromPoints([a,b,c]),keys=(b,fn)=>{for(let x=Math.floor(b.min.x/cell);x<=Math.floor(b.max.x/cell);x++)for(let y=Math.floor(b.min.y/cell);y<=Math.floor(b.max.y/cell);y++)for(let z=Math.floor(b.min.z/cell);z<=Math.floor(b.max.z/cell);z++)fn(x+','+y+','+z)};
 function tris(o,fn){const g=o.geometry,p=g.attributes.position,ix=g.index,N=ix?.count??p.count;for(let i=0;i<N;i+=3){const a=V().fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(o.matrixWorld),b=V().fromBufferAttribute(p,ix?ix.getX(i+1):i+1).applyMatrix4(o.matrixWorld),c=V().fromBufferAttribute(p,ix?ix.getX(i+2):i+2).applyMatrix4(o.matrixWorld);fn(a,b,c,i/3)}}
 for(let q of obstacleParts){if(!q.b.intersectsBox(boundsLimit))continue;tris(q.o,(a,b,c,face)=>{let box=triBounds(a,b,c);if(!box.intersectsBox(boundsLimit))return;let i=obstacleTris.length;obstacleTris.push({a,b,c,box,owner:q.owner,name:q.o.name,face});keys(box,k=>{let a=grid.get(k)||[];a.push(i);grid.set(k,a)})})}
 const ray=new T.Ray(),tmp=V(),dir=V(),ee=.000001;
 function edgeHit(a,b,c,d,e){dir.subVectors(b,a);let l=dir.length();if(l<1e-10)return false;ray.set(a,dir.multiplyScalar(1/l));const h=ray.intersectTriangle(c,d,e,false,tmp);return h&&h.distanceTo(a)<=l+ee;}
 function coplanar(a,b,c,o){const n=b.clone().sub(a).cross(c.clone().sub(a)),m=o.b.clone().sub(o.a).cross(o.c.clone().sub(o.a));if(n.lengthSq()<1e-20||m.lengthSq()<1e-20)return false;n.normalize();m.normalize();if(Math.abs(n.dot(m))<.9999999||Math.abs(n.dot(o.a.clone().sub(a)))>1e-7||Math.abs(n.dot(o.b.clone().sub(a)))>1e-7||Math.abs(n.dot(o.c.clone().sub(a)))>1e-7)return false;
  const abs=n.toArray().map(Math.abs),axis=abs.indexOf(Math.max(...abs)),p=x=>axis===0?[x.y,x.z]:axis===1?[x.x,x.z]:[x.x,x.y],A=[a,b,c].map(p),B=[o.a,o.b,o.c].map(p),cross=(u,v,w)=>(v[0]-u[0])*(w[1]-u[1])-(v[1]-u[1])*(w[0]-u[0]),inside=(q,t)=>{let d=[cross(t[0],t[1],q),cross(t[1],t[2],q),cross(t[2],t[0],q)];return d.every(v=>v>=-1e-10)||d.every(v=>v<=1e-10)};
  if(A.some(q=>inside(q,B))||B.some(q=>inside(q,A)))return true;for(let i=0;i<3;i++)for(let j=0;j<3;j++){let p0=A[i],p1=A[(i+1)%3],q0=B[j],q1=B[(j+1)%3],x=cross(p0,p1,q0),y=cross(p0,p1,q1),u=cross(q0,q1,p0),v=cross(q0,q1,p1);if(x*y<0&&u*v<0)return true}return false;}
 function hitTriangle(a,b,c,o){return edgeHit(a,b,o.a,o.b,o.c)||edgeHit(b,c,o.a,o.b,o.c)||edgeHit(c,a,o.a,o.b,o.c)||edgeHit(o.a,o.b,a,b,c)||edgeHit(o.b,o.c,a,b,c)||edgeHit(o.c,o.a,a,b,c)||coplanar(a,b,c,o)}
 const closedCache=new WeakMap();
 function isClosed(o){if(closedCache.has(o.geometry))return closedCache.get(o.geometry);const g=o.geometry,a=g.attributes.position,ix=g.index,N=ix?.count??a.count,E=new Map();const k=i=>[a.getX(i),a.getY(i),a.getZ(i)].map(x=>Math.round(x*1e5)).join(',');for(let i=0;i<N;i+=3){let a0=k(ix?ix.getX(i):i),b=k(ix?ix.getX(i+1):i+1),c=k(ix?ix.getX(i+2):i+2);if(a0===b||b===c||c===a0)continue;for(let [x,y]of[[a0,b],[b,c],[c,a0]]){let q=x<y?x+'|'+y:y+'|'+x;E.set(q,(E.get(q)||0)+1)}}const ok=E.size>0&&[...E.values()].every(n=>n===2);closedCache.set(g,ok);return ok;}
 function representative(o){return V().fromBufferAttribute(o.geometry.attributes.position,0).applyMatrix4(o.matrixWorld)}
 function contained(p,o){const dirs=[V(.77,.41,.49).normalize(),V(-.33,.71,.62).normalize(),V(.52,-.61,.59).normalize()];let votes=0;for(let d of dirs){const r=new T.Ray(p,d),ds=[];tris(o,(a,b,c)=>{let h=r.intersectTriangle(a,b,c,false,V());if(h){let dist=h.distanceTo(p);if(dist>1e-7)ds.push(dist)}});ds.sort((a,b)=>a-b);let n=ds.filter((v,i)=>i===0||v-ds[i-1]>1e-6).length;if(n%2)votes++;}return votes===3;}

 function actualCollision(){const c=parts(clock),b=trueClockBounds(T,clock),near=obstacleParts.filter(o=>o.b.intersectsBox(b)),over=[];let pairs=0,broad=0,clockTriangles=0,candidatePairs=0,testedPairs=0,containerChecks=0,containedParts=[];
  for(let q of c)for(let o of near){pairs++;if(overlaps(q.b,o.b))broad++;}
  for(let q of c){if(!q.b.intersectsBox(boundsLimit))continue;tris(q.o,(a,z,c0,face)=>{if(over.length>=12)return;clockTriangles++;let box=triBounds(a,z,c0),ids=new Set();keys(box,k=>{for(let i of grid.get(k)||[])ids.add(i)});candidatePairs+=ids.size;for(let i of ids){let o=obstacleTris[i];if(!box.intersectsBox(o.box))continue;testedPairs++;if(hitTriangle(a,z,c0,o)){over.push({clock:q.o.name,clockFace:face,owner:o.owner,obstacle:o.name,obstacleFace:o.face});if(over.length>=12)break;}}});if(over.length>=12)break;}
  if(!over.length)for(let q of c)for(let o of near){if(!overlaps(q.b,o.b,0))continue;let a=representative(q.o),b=representative(o.o);if(o.b.containsPoint(a)&&isClosed(o.o)){containerChecks++;if(contained(a,o.o))containedParts.push({clock:q.o.name,owner:o.owner,obstacle:o.o.name,kind:'clock representative inside obstacle'});}if(q.b.containsPoint(b)&&isClosed(q.o)){containerChecks++;if(contained(b,q.o))containedParts.push({clock:q.o.name,owner:o.owner,obstacle:o.o.name,kind:'obstacle representative inside clock'});}}
  return {pairs,broadPartOverlaps:broad,overlaps:over,containerChecks,containedParts,clockTriangles,candidatePairs,testedPairs,obstacleTriangles:obstacleTris.length,scope:'actual bidirectional edge/triangle plus coplanar intersections, representative-point containment against topologically closed parts; not full dynamic physics. Exact projected floor separation separate.',clockParts:c.length,obstacleParts:obstacleParts.length,nearParts:near.length,bounds:{min:b.min.toArray(),max:b.max.toArray()}};
 }
 function validate(p){setPose({position:[p.position[0],0,p.position[2]],rotation:p.rotation});let b=trueClockBounds(T,clock);clock.position.y=.06-b.min.y;clock.updateMatrixWorld(true);let terrain=groundClock(T,clock,deck,.0015),verify=groundClock(T,clock,deck,.0015,false),c=actualCollision();
  const pose={position:clock.position.toArray(),rotation:clock.rotation.toArray().slice(0,3),scale:clock.scale.toArray()},proj=projectPose(...pose.position,pose.rotation,full),gap=verify.minimumGapAfter,routeSafe=c.bounds.max[0]<-.95;
  return{pose,projection:proj,score:score(proj),terrain,verify,collision:c,routeSafe,valid:c.overlaps.length===0&&!c.containedParts.length&&Math.abs(gap-.0015)<1e-7&&routeSafe};
 }
 function search(){const candidates=[],baseProjection=projectPose(...base.position,base.rotation,full),baseCollision=actualCollision();let tried=0;
  for(let rx of [-.72,-.90,-1.08,-1.24,-1.40])for(let ry of [.05,.25,.45,.65,.85,1.02])for(let rz of [.30,.55,.80,1.05])for(let x of [-1.95,-2.05,-2.15,-2.25,-2.35,-2.50])for(let z of [3.92,4.18,4.42,4.66,4.86]){
    let rot=[rx,ry,rz],p0=projectPose(x,0,z,rot),y=.06-p0.min[1],p=projectPose(x,y,z,rot);tried++;if(p.max[0]>-.92||p.min[0]<-3.45||p.bbox[0]<-.06||p.bbox[3]>1.08||p.dialAspect<.40||p.dialAspect>.93)continue;candidates.push({position:[x,y,z],rotation:rot,projection:p,score:score(p)});
  }
  candidates.sort((a,b)=>a.score-b.score);let tested=[],selected=[];
  // Diverse shortlist rather than near-identical top candidates; actual terrain/obstacle exact checks.
  for(let p of candidates){if(tested.length>=60||selected.length>=12)break;if(tested.some(q=>Math.abs(q.pose.position[0]-p.position[0])<.14&&Math.abs(q.pose.position[2]-p.position[2])<.2&&Math.abs(q.pose.rotation[0]-p.rotation[0])<.13&&Math.abs(q.pose.rotation[1]-p.rotation[1])<.18&&Math.abs(q.pose.rotation[2]-p.rotation[2])<.22))continue;
   let q=validate(p);tested.push(q);if(q.valid)selected.push(q);
  }
  setPose(base);return{base,baseProjection,baseCollision,baseScore:score(baseProjection),tried,coarseCandidates:candidates.length,tested,selected,sourcePointCount:full.length,sampledPointCount:samples.length,actualMeshes:allMeshes,scope:'actual source clock mesh projection, actual terrain projected triangle seat and conservative mesh-part collision. Frozen reference camera; no artwork pixels used as geometry.'};
 }
 function apply(p){let a=validate(p);if(!a.valid){setPose(base);throw Error('clock composed pose failed actual contact/collision '+JSON.stringify(a.collision.overlaps.slice(0,2)));}return a}
 return{base,search,apply,setPose,validate,projectPose,baseProjection:()=>projectPose(...base.position,base.rotation,full),obstacleParts:obstacleParts.length,points:full.length,dispose(){samples.length=full.length=obstacleTris.length=obstacleParts.length=0;grid.clear()}};
}

export function clockLocalIdentity(clock){let h=2166136261,meshes=0,verts=0,tris=0,parts=0,materials=new Set();function feed(a){for(let v of a)h=Math.imul(h^v,16777619)}function txt(s){feed(new TextEncoder().encode(s))}function bytes(a){if(a)feed(new Uint8Array(a.buffer,a.byteOffset,a.byteLength))}
 clock.traverse(o=>{if(o===clock)return;parts++;txt(o.name);bytes(new Float64Array(o.position.toArray().concat(o.quaternion.toArray(),o.scale.toArray())));if(!o.isMesh)return;meshes++;const g=o.geometry;verts+=g.attributes.position.count;tris+=(g.index?.count??g.attributes.position.count)/3;for(let k of Object.keys(g.attributes).sort()){txt(k);bytes(g.attributes[k].array);}bytes(g.index?.array);for(let m of Array.isArray(o.material)?o.material:[o.material]){materials.add(m.name);txt(m.name)}});return{hash:h>>>0,meshes,verts,tris,parts,materials:[...materials].sort()}}
