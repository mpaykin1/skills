// C09: restore two integral rear bearing tongues to the actual detached upper cornice
// of bay 4. Same original visible stone object, no spare mesh, no new materials or lights.
export function installCorniceSeat(T,root,{enabled=true}={}){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),a=root.getObjectByName('open stone arcade bay 4'),pieces=a?.children.filter(o=>o.isMesh&&o.name==='weathered ashlar'),wall=a?.children.find(o=>o.isMesh&&o.name==='solid masonry spandrel with true arch opening');
 if(!pieces||pieces.length!==3||!wall)throw Error('C09 original exact cornice/wall missing');
 const o=pieces[2],src=o.geometry,attrs=src.attributes,index=src.index?.array;if(src.type!=='BoxGeometry'||!src.parameters||!index||attrs.position.count!==54||src.groups.length!==6||o.material?.userData?.std08?.role!=='limestone')throw Error('C09 original upper tier topology/material changed');
 root.updateMatrixWorld(true);
 const point=(i)=>V().fromBufferAttribute(attrs.position,i),pLocal=(x)=>x.clone().applyMatrix4(o.matrixWorld),rel=(x)=>x.clone().applyMatrix4(o.matrixWorld).applyMatrix4(a.matrixWorld.clone().invert());
 const proxy=new T.Mesh(wall.geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));proxy.matrixWorld.copy(wall.matrixWorld);proxy.matrixAutoUpdate=false;
 const ray=new T.Raycaster(),wallInv=a.matrixWorld.clone().invert(),oldMesh=new T.Mesh(src,new T.MeshBasicMaterial({side:T.DoubleSide}));oldMesh.matrixWorld.copy(o.matrixWorld);oldMesh.matrixAutoUpdate=false;
 function support(x,z){const u=V(x,10.0,z).applyMatrix4(a.matrixWorld);ray.set(u,V(0,-1,0));ray.near=0;ray.far=2;let hits=ray.intersectObject(proxy,false);if(!hits.length)throw Error('C09 real upper top support not found');const h=hits[0],local=h.point.clone().applyMatrix4(wallInv);return {x,z,y:local.y,face:h.faceIndex,world:h.point.toArray()};}
 const groups=[],arrays={};for(const[k,b]of Object.entries(attrs))arrays[k]=Array.from(b.array);const next=[],newTonguePoints=[],tongueIndexStarts=[],patches=[],kept=[];
 const area=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 function bary(q,x,y){const p=V(x,y,0),den=area(...q),u=area(p,q[1],q[2])/den,v=area(q[0],p,q[2])/den,w=1-u-v;return {p:V(x,y,u*q[0].z+v*q[1].z+w*q[2].z),weights:[u,v,w],min:Math.min(u,v,w)}}
 const rear=src.groups[5],tries=[];for(let i=rear.start;i<rear.start+rear.count;i+=3){let ids=Array.from(index.slice(i,i+3)),pts=ids.map(point);tries.push({k:i,ids,pts});}
 const W=src.parameters.width;
 for(const sign of [-1,1]){
  let choices=[];
  for(const t of tries){for(let step=-10;step<=10;step++)for(let sy=0;sy<9;sy++){
   let x=sign*W*.205+step*.05,y0=.009+sy*.0035,y1=y0+.028,hw=.185,poly=[[x-hw,y0],[x+hw,y0],[x+hw,y1],[x-hw,y1]].map(([x,y])=>bary(t.pts,x,y));
   const min=Math.min(...poly.map(q=>q.min));if(min<.025||poly.some(q=>rel(q.p).y<=9.001))continue;
   choices.push({t,poly,score:min-.13*Math.abs(step*.05)-.2*Math.abs(y0-.023)});
  }}
  choices.sort((u,v)=>v.score-u.score);const f=choices.find(q=>!patches.some(p=>p.t.k===q.t.k));if(!f)throw Error('C09 true rear source facet cannot contain bearing patch');
  let center=f.poly.reduce((p,q)=>p.addScaledVector(q.p,.25),V()),xx=rel(center).x,stations=[.285,.175],seats=[];
  for(let z of stations)for(let dx of [-.185,-.12,0,.12,.185])seats.push(support(xx+dx,z));
  const bed=Math.max(...seats.map(q=>q.y));if(Math.max(...seats.map(q=>Math.abs(q.y-bed)))>1e-6||Math.abs(bed-9)>1e-5)throw Error('C09 measured old support is not actual flat spandrel crown');
  patches.push({...f,bed,stations,seats});
 }
 const used=new Map(patches.map(q=>[q.t.k,q]));
 const p0=point(0),n0=V().fromBufferAttribute(attrs.normal,0).transformDirection(o.matrixWorld),w0=pLocal(p0),extent=o.material.userData.std08.extent;
 function uvProj(w,n){const m=[Math.abs(n.x),Math.abs(n.y),Math.abs(n.z)];return m[0]>=m[1]&&m[0]>=m[2]?[w.z,w.y]:m[1]>=m[2]?[w.x,w.z]:[w.x,w.y]}
 const u0=uvProj(w0,n0),uvOffset=[attrs.uv.getX(0)-u0[0]/extent,attrs.uv.getY(0)-u0[1]/extent];
 function append(v,ids,n=null,metric=false){let i=arrays.position.length/3;for(const[k,b]of Object.entries(attrs)){
  if(k==='position'){arrays[k].push(...v.p.toArray());continue}
  if(k==='legacyRest'){arrays[k].push(...pLocal(v.p).toArray());continue}
  if(k==='normal'&&n){arrays[k].push(...n.toArray());continue}
  if(k==='uv'&&metric){let q=uvProj(pLocal(v.p),n.clone().transformDirection(o.matrixWorld));arrays[k].push(uvOffset[0]+q[0]/extent,uvOffset[1]+q[1]/extent);continue}
  for(let j=0;j<b.itemSize;j++){let x=0;for(let k0=0;k0<3;k0++)x+=v.weights[k0]*b.array[ids[k0]*b.itemSize+j];arrays[k].push(x);}
 }return i;}
 function tri(v,ids,expected,metric){let q=v.slice(),n=q[1].p.clone().sub(q[0].p).cross(q[2].p.clone().sub(q[0].p));if(n.lengthSq()<1e-17)throw Error('C09 bearing degeneracy');if(n.dot(expected)<0){q=[q[0],q[2],q[1]];n.negate()}n.normalize();if(metric)tongueIndexStarts.push(next.length);next.push(...q.map(w=>append(w,ids,metric?n:null,metric)));if(metric)newTonguePoints.push(...q.map(w=>w.p.toArray()));}
 for(const [gi,g] of src.groups.entries()){
  const start=next.length;
  for(let k=g.start;k<g.start+g.count;k+=3){
   const f=used.get(k);if(!f){let ids=Array.from(index.slice(k,k+3));next.push(...ids);kept.push(...ids);continue;}
   const t=f.t,poly=f.poly,ref=t.pts[1].clone().sub(t.pts[0]).cross(t.pts[2].clone().sub(t.pts[0])).normalize();
   const vals=[...t.pts.map((p,j)=>({p:p.clone(),weights:[0,1,2].map(v=>v===j?1:0)})),...poly],pts=vals.map(v=>new T.Vector2(v.p.x,v.p.y));
   const tris=T.ShapeUtils.triangulateShape(pts.slice(0,3),[pts.slice(3)]);
   // Old triangle outside the bearing root patch is original physical facet and attributes.
   for(let ix of tris)tri(ix.map(j=>vals[j]),t.ids,ref,false);
   let rings=[poly];for(const z of f.stations){rings.push(poly.map((q,j)=>({p:V(q.p.x,j<2?f.bed-o.position.y:q.p.y,z-o.position.z),weights:q.weights.slice()})));}
   const normals=[V(0,-1,0),V(1,0,0),V(0,1,0),V(-1,0,0)];
   for(let ri=1;ri<rings.length;ri++){const A=rings[ri-1],B=rings[ri];for(let j=0;j<4;j++){let n=(j+1)%4;tri([A[j],A[n],B[n]],t.ids,normals[j],true);tri([A[j],B[n],B[j]],t.ids,normals[j],true);}}
   let C=rings.at(-1);tri([C[0],C[1],C[2]],t.ids,V(0,0,-1),true);tri([C[0],C[2],C[3]],t.ids,V(0,0,-1),true);
   f.rings=rings.map(r=>r.map(q=>q.p.toArray()));f.title=signLabel(f.poly[0].p.x);
  }groups.push({start,count:next.length-start,materialIndex:g.materialIndex});
 }
 function signLabel(x){return x<0?'left rear integral seat':'right rear integral seat'}
 const dst=new T.BufferGeometry();for(const[k,b]of Object.entries(attrs))dst.setAttribute(k,new T.BufferAttribute(new b.array.constructor(arrays[k]),b.itemSize,b.normalized));dst.setIndex(next);for(const g of groups)dst.addGroup(g.start,g.count,g.materialIndex);
 dst.computeBoundingBox();dst.computeBoundingSphere();
 const record={owner:a.name,name:o.name,ordinal:2,sourcePosition:o.position.toArray(),oldTriangles:index.length/3,newTriangles:next.length/3,retainedOldTriplets:kept,patches:patches.map(q=>({title:q.title,sourceTriangle:q.t.k/3,originalIds:q.t.ids,oldFacet:q.t.pts.map(p=>p.toArray()),seatY:q.bed,actualSeatRays:q.seats,rings:q.rings,measuredBearingAreaM2:.37*(q.stations[0]-q.stations[1])})),newTonguePoints,tongueIndexStarts,materialIdentity:o.material.name,scope:'two finite actual bearing undersides rest on original spandrel top, only two original rear triangles replaced; front/edges/all other source triangles exact'};
 proxy.material.dispose();oldMesh.material.dispose();if(enabled)o.geometry=dst;let active=!!enabled;
 return {o,wall,src,dst,record,mode(v){active=!!v;o.geometry=active?dst:src;return active},probe(){return{enabled:active,...record}}};
}
