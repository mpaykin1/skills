/* Original lift machinery overlay. CPU-tested source only; no visual parity claim.
   Optional additive module for the frozen Transit R1 createMeshes result. */
(function(g){
'use strict';
function addLiftArt(T,e,base,{uvExtent=1.42,boxUV,deduplicate=true}={}){
 if(e.type!=='lift'||!base?.group||!base.materials?.rail||!base.materials?.gate||!base.materials?.deck)throw Error('lift + source three material roles required');
 if(T.REVISION!=='160')throw Error('requires Three r160');
 if(!(uvExtent>0))throw Error('bad UV extent');
 const root=new T.Group();root.name='Lift R2 • counterweighted drive';
 const half=e.width/2,zMid=e.landing+e.run/2,R=.50,zCar=zMid-R,zWeight=zMid+R,pivotY=e.rise+2.6,xc=half+.46,carAnchor=.30,weightAnchor=.30;
 const groups={static:new T.Group(),car:new T.Group(),weight:new T.Group(),sheave:new T.Group()};
 for(const q of Object.values(groups))root.add(q);
 groups.sheave.position.set(0,pivotY,zMid);
 const parts=[],batches=new Map(),owned=[],stats={parts:0,draws:0,triangles:0,bytes:0,materialRoles:[],beforeDedupBytes:0,dedupEliminated:0};
 const matOf=role=>base.materials[role];
 function geometry(type,w,h,d){
  if(type==='box'){let geo=new T.BoxGeometry(w,h,d);if(boxUV)boxUV(geo,w,h,d);else {const uv=geo.attributes.uv,sc=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let j=0;j<6;j++)for(let i=0;i<4;i++){let k=j*4+i;uv.setXY(k,uv.getX(k)*sc[j][0]/uvExtent,uv.getY(k)*sc[j][1]/uvExtent);}}return geo;}
  if(type==='plate'){
   // Eight-sided silhouette + true chamfered edges, not a normal-map fake.
   const c=Math.min(w,h,d)*.14,b=Math.min(w,h,d)*.065, W=w/2-b,H=h/2-b;
   const poly=[[-W+c,-H],[W-c,-H],[W,-H+c],[W,H-c],[W-c,H],[-W+c,H],[-W,H-c],[-W,-H+c]];
   let shape=new T.Shape();shape.moveTo(...poly[0]);for(let i=1;i<poly.length;i++)shape.lineTo(...poly[i]);shape.closePath();
   let geo=new T.ExtrudeGeometry(shape,{depth:d-2*b,steps:1,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:1,curveSegments:1});geo.translate(0,0,-d/2+b);
   let uv=geo.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)/uvExtent,uv.getY(k)/uvExtent);return geo;
  }
  // Cylinder radius w/2, height h, d = radial segments.
  let geo=new T.CylinderGeometry(w/2,w/2,h,d,1,false);let uv=geo.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,uv.getX(k)*Math.PI*w/uvExtent,uv.getY(k)*h/uvExtent);return geo;
 }
 function add(group,role,type,x,y,z,w,h,d,rx=0,ry=0,rz=0,label=''){
  const geo=geometry(type,w,h,d),m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1));geo.applyMatrix4(m);geo.computeBoundingBox();
  parts.push({group,role,label,box:geo.boundingBox.clone()});stats.parts++;
  const key=group+':'+role;if(!batches.has(key))batches.set(key,{group,role,list:[]});batches.get(key).list.push(geo);
 }
 const plate=(q,r,x,y,z,w,h,d,tag)=>add(q,r,'plate',x,y,z,w,h,d,0,0,0,tag);
 const cyl=(q,r,x,y,z,diam,len,n,rz,tag)=>add(q,r,'cylinder',x,y,z,diam,len,n,0,0,rz,tag);
 const box=(q,r,x,y,z,w,h,d,tag)=>add(q,r,'box',x,y,z,w,h,d,0,0,0,tag);
 for(const side of [-1,1]){
  const x=side*xc,jambX=side*(half+.07),guideX=side*(half+.73);
  // Full-height two-line guide frame; base plates are attached to side of existing landings.
  for(const end of [0,1]){
   const z=end?e.landing+e.run:e.landing,y=end?e.rise:0;
   plate('static','gate',jambX,y+1.15,z,.14,2.55,.32,'jamb');
   plate('static','rail',side*(half+.27),y-.12,z+(end?.19:-.19),.66,.24,.60,'jamb foundation');
   for(let j=0;j<5;j++)add('static','rail','cylinder',jambX,y+.20+j*.41,z-.179,.085,.046,6,Math.PI/2,0,0,'jamb bolt');
  }
  for(const z of [zCar-.18,zCar+.18,zWeight-.18,zWeight+.18]){
   box('static','rail',guideX,(pivotY+.42-.72)/2,z,.105,pivotY+1.14,.105,'guide rail');
   // rail mounting brackets are external, never across the walking shaft.
   for(let y=.14;y<pivotY-.15;y+=1.4)plate('static','gate',side*(half+.88),y,z,.40,.20,.23,'guide mount');
  }
  // Continuous external base/head crossmembers join the four guide tracks and anchor the shaft.
  plate('static','gate',guideX,-.74,zMid,.30,.28,e.run+.30,'foundation beam');
  plate('static','gate',guideX,pivotY+.45,zMid,.30,.27,e.run+.12,'head beam');
  // The low landing foundation attaches to the beam via a real vertical footing.
  plate('static','rail',side*(half+.38),-.43,e.landing-.23,.70,.72,.42,'foundation footing');
  // Bearing plate touches full-height guide frame at the head.
  plate('static','gate',side*(half+.72),pivotY,zMid,.42,.83,1.10,'bearing mount');
  cyl('static','rail',side*(half+.72),pivotY,zMid,.28,.45,12,Math.PI/2,'sheave axle');
  // Actual paired guide shoes, car mounting bracket and forged lift point.
  plate('car','gate',side*(half+.16),-.12,zCar,.46,.20,.48,'car attachment');
  plate('car','rail',x,.04,zCar,.22,.46,.36,'car rope lug');
  cyl('car','gate',x,.21,zCar,.16,.18,8,0,'car rope socket');
  for(const z of [zCar-.18,zCar+.18])plate('car','rail',side*(half+.60),-.06,z,.30,.19,.15,'sliding guide shoe');
  // Counterweight stack follows the opposite end of the cable.
  for(let n=0;n<3;n++)plate('weight','gate',x,-.45+n*.23,zWeight,.32,.21,.39,'counterweight slab');
  for(const dx of [-.10,.10])for(const dz of [-.12,.12])cyl('weight','rail',x+dx,-.23,zWeight+dz,.044,.72,8,0,'weight tie rod');
  plate('weight','rail',x,.13,zWeight,.22,.32,.26,'weight rope lug');
  cyl('weight','rail',x,.21,zWeight,.16,.18,8,0,'weight rope socket');
  for(const z of [zWeight-.18,zWeight+.18])plate('weight','rail',side*(half+.60),-.26,z,.30,.19,.15,'weight guide shoe');
  // Rotating grooved sheave, two outer flanges and raised radial web.
  cyl('sheave','rail',x,0,0,R*2-.036,.15,24,Math.PI/2,'groove barrel');
  for(const dx of [-.09,.09])cyl('sheave','gate',x+dx,0,0,R*2+.055,.055,24,Math.PI/2,'rim flange');
  for(let k=0;k<6;k++){
   const a=k*Math.PI/3;add('sheave','rail','plate',x+side*.124,Math.cos(a)*.26,Math.sin(a)*.26,.056,.29,.075,a,0,0,'radial web');
  }
  // Stationary wrapped cable half-circle around groove (straight legs updated below).
  const curve=new T.CatmullRomCurve3(Array.from({length:13},(_,k)=>{let a=k*Math.PI/12;return new T.Vector3(x,pivotY+Math.sin(a)*R,zMid+Math.cos(a)*R);}));
  const geo=new T.TubeGeometry(curve,21,.018,6,false);geo.computeBoundingBox();parts.push({group:'static',role:'rail',label:'wrapped cable',box:geo.boundingBox.clone()});stats.parts++;
  const key='static:rail';if(!batches.has(key))batches.set(key,{group:'static',role:'rail',list:[]});batches.get(key).list.push(geo);
 }
 // Merge by group and existing material pointer; shared maps/material count is unchanged.
 for(const {group,role,list} of batches.values()){
  let vCount=0,iCount=0;for(const geo of list){vCount+=geo.attributes.position.count;iCount+=geo.index?geo.index.count:geo.attributes.position.count;}
  const p=new Float32Array(vCount*3),n=new Float32Array(vCount*3),uv=new Float32Array(vCount*2),ids=vCount<=65535?new Uint16Array(iCount):new Uint32Array(iCount);
  let v=0,i=0;for(const geo of list){p.set(geo.attributes.position.array,v*3);n.set(geo.attributes.normal.array,v*3);uv.set(geo.attributes.uv.array,v*2);if(geo.index){for(const j of geo.index.array)ids[i++]=j+v;}else for(let j=0;j<geo.attributes.position.count;j++)ids[i++]=j+v;v+=geo.attributes.position.count;geo.dispose();}
  // Exact attribute-tuple deduplication; preserves original draw topology and every float32 bit.
  const pbits=new Uint32Array(p.buffer),nbits=new Uint32Array(n.buffer),ubits=new Uint32Array(uv.buffer),seen=new Map(),remap=new Uint32Array(vCount);
  let kept=0;for(let j=0;j<vCount;j++){
   const key=[...pbits.subarray(j*3,j*3+3),...nbits.subarray(j*3,j*3+3),...ubits.subarray(j*2,j*2+2)].join(',');
   let k=deduplicate?seen.get(key):undefined;if(k===undefined){k=kept++;seen.set(key,k);pbits.copyWithin(k*3,j*3,j*3+3);nbits.copyWithin(k*3,j*3,j*3+3);ubits.copyWithin(k*2,j*2,j*2+2);}remap[j]=k;
  }
  const cP=p.slice(0,kept*3),cN=n.slice(0,kept*3),cU=uv.slice(0,kept*2),cI=kept<=65535?new Uint16Array(iCount):new Uint32Array(iCount);
  for(let j=0;j<ids.length;j++)cI[j]=remap[ids[j]];
  stats.beforeDedupBytes+=p.byteLength+n.byteLength+uv.byteLength+ids.byteLength;stats.dedupEliminated+=vCount-kept;
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.BufferAttribute(cP,3));geom.setAttribute('normal',new T.BufferAttribute(cN,3));geom.setAttribute('uv',new T.BufferAttribute(cU,2));geom.setIndex(new T.BufferAttribute(cI,1));geom.computeBoundingBox();geom.computeBoundingSphere();
  const mesh=new T.Mesh(geom,matOf(role));mesh.name=group+':'+role;mesh.receiveShadow=true;groups[group].add(mesh);owned.push(geom);stats.triangles+=ids.length/3;stats.draws++;stats.bytes+=cP.byteLength+cN.byteLength+cU.byteLength+cI.byteLength;
 }
 const ropeGeo=new T.CylinderGeometry(.018,.018,1,6,1,false),ropes=new T.InstancedMesh(ropeGeo,matOf('rail'),4),dummy=new T.Object3D();ropes.name='four straight load cables';ropes.instanceMatrix.setUsage(T.DynamicDrawUsage);ropes.frustumCulled=false;root.add(ropes);owned.push(ropeGeo);stats.draws++;stats.triangles+=4*ropeGeo.index.count/3;stats.bytes+=4*64+Object.values(ropeGeo.attributes).reduce((s,a)=>s+a.array.byteLength,ropeGeo.index.array.byteLength);stats.beforeDedupBytes+=4*64+Object.values(ropeGeo.attributes).reduce((s,a)=>s+a.array.byteLength,ropeGeo.index.array.byteLength);stats.materialRoles=[...new Set([...batches.values()].map(x=>x.role))];
 // No time-driven movement independent of original controller; exactly kinematic.
 function update(s){
  const v=s.platformY;if(!Number.isFinite(v)||v< -1e-8||v>e.rise+1e-8)throw Error('invalid lift support state');const y=Math.max(0,Math.min(e.rise,v));
  groups.car.position.y=y;groups.weight.position.y=e.rise-y;groups.sheave.rotation.x=y/R;
  let k=0;
  for(const side of [-1,1])for(const [z,lower] of [[zCar,y+carAnchor],[zWeight,e.rise-y+weightAnchor]]){
   const len=pivotY-lower;dummy.position.set(side*xc,(pivotY+lower)/2,z);dummy.scale.set(1,len,1);dummy.updateMatrix();ropes.setMatrixAt(k++,dummy.matrix);
  }
  ropes.instanceMatrix.needsUpdate=true;
 }
 base.group.add(root);update({platformY:0});
 return {root,groups,ropes,parts,stats,mechanism:{xc,zMid,zCar,zWeight,R,pivotY,carAnchor,weightAnchor},update,dispose(){root.removeFromParent();ropes.dispose();for(const geom of owned)geom.dispose();}};
}
const api={addLiftArt};if(typeof module!=='undefined')module.exports=api;else g.META_TRANSIT_ART_R2=api;
})(typeof globalThis!=='undefined'?globalThis:this);
