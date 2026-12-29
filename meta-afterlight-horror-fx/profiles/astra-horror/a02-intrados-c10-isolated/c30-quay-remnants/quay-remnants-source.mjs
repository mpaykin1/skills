// C30 local source-derived cast railing remnants on actual dry quay footing.
// A pair only, no speculative fence bank, no extra textures, no change to old meshes/water/lights.
export function installQuayRemnants(T,root,{addProp,colliders,enabled=true}={}){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),ray=new T.Raycaster(),source=root.getObjectByName('cast iron canopy column 1'),quay=root.getObjectByName('distant waterfront masonry colonnade');
 const footings=quay?.children.filter(o=>o.isMesh&&o.name==='quay pier footing'),cyl=source?.children.filter(o=>o.isMesh&&o.geometry.type==='CylinderGeometry');
 if(!footings||footings.length!==7||!cyl||cyl.length!==5)throw Error('C30 exact original quay/column source absent');
 const foot=footings[4],base=cyl[0],shaft=cyl[1],crown=cyl.at(-1),mat=shaft.material;
 if(mat?.userData?.std08?.role!=='roof-iron'||mat.vertexColors||!mat.map||!mat.roughnessMap||!mat.normalMap)throw Error('C30 exact original cast iron material absent');
 root.updateMatrixWorld(true);
 const pos=o=>o.geometry.attributes.position;
 function ring(o,side){const a=pos(o),h=o.geometry.parameters.height*.5,m=new Map();for(let i=0;i<a.count;i++){let p=V().fromBufferAttribute(a,i),r=Math.hypot(p.x,p.z);if(Math.abs(p.y-h*side)>1e-5||r<1e-4)continue;let x=p.x/r,z=p.z/r,k=Math.round(x*1e6)+','+Math.round(z*1e6);m.set(k,{x,z,r});}let arr=[...m.values()].sort((a,b)=>Math.atan2(a.z,a.x)-Math.atan2(b.z,b.x));if(arr.length!==16)throw Error('source original cast ring 16 vertices required');return arr;}
 const donor=ring(shaft,1),avg=r=>r.reduce((s,v)=>s+v.r,0)/r.length,baseR=avg(ring(base,1)),neckR=avg(donor),crownR=avg(ring(crown,1)),neck=neckR/baseR,collar=crownR/baseR;
 const donorPos=V().fromBufferAttribute(pos(shaft),0).applyMatrix4(shaft.matrixWorld),nn=V().fromBufferAttribute(shaft.geometry.attributes.normal,0).transformDirection(shaft.matrixWorld),extent=mat.userData.std08.extent,uv0=shaft.geometry.attributes.uv;
 if(!(extent>0))throw Error('source metric map extent invalid');
 function projectUV(p,n){const a=[Math.abs(n.x),Math.abs(n.y),Math.abs(n.z)];return a[0]>=a[1]&&a[0]>=a[2]?[p.z,p.y]:a[1]>=a[2]?[p.x,p.z]:[p.x,p.y];}
 const q=projectUV(donorPos,nn),uvOffset=[uv0.getX(0)-q[0]/extent,uv0.getY(0)-q[1]/extent];
 const prior=[];root.traverseVisible(o=>{if(o.isMesh&&o.geometry?.attributes?.position)prior.push({o,b:new T.Box3().setFromObject(o,true)});});const targets=prior.filter(q=>!q.o.isInstancedMesh).map(q=>q.o);
 const footBox=new T.Box3().setFromObject(foot,true),centre=footBox.getCenter(V());
 function rayDown(x,z,only=targets,from=1.85){ray.set(V(x,from,z),V(0,-1,0));ray.near=0;ray.far=3;return ray.intersectObjects(only,false)[0];}
 const group=new T.Group();group.name='C30 paired old quay cast-iron railing remnants';const records=[],parts=[],defs=[
  {sign:-1,height:.91,radius:.052,lean:[-.032,.021],phase:1.13,kind:'uneven cast guard stub, remaining collar',profile:[[0,1],[.019,1],[.045,.81],[.062,.70],[.084,neck*1.08],[.19,neck],[.45,neck*.91],[.67,neck*.89],[.81,neck*.99],[.84,collar*.95],[.87,collar*.91],[.892,neck*.96],[.925,neck*.90],[.958,neck*.81],[1,neck*.73]]},
  {sign:1,height:.58,radius:.054,lean:[.042,.016],phase:4.31,kind:'short bent fractured railing stump',profile:[[0,1],[.023,1],[.058,.82],[.091,.68],[.115,neck],[.25,neck*.96],[.48,neck*.88],[.69,neck*.91],[.81,neck*.83],[.92,neck*.77],[1,neck*.71]]}
 ];
 for(const [ord,d]of defs.entries()){
  const x=centre.x+d.sign*.362,z=centre.z+.492,anchor=rayDown(x,z);if(anchor?.object!==foot)throw Error('C30 actual original footing is not first support');
  const bed=anchor.point.y;if(bed<.225+.018+.03)throw Error('no dry footing clearance; no change to water section is permitted');
  const pp=[],ii=[],N=donor.length,S=d.profile.length,contacts=[];let minY=Infinity;
  for(const [k,[t,rr]]of d.profile.entries())for(const [j,ringP]of donor.entries()){
    const a=Math.atan2(ringP.z,ringP.x),effectiveBend=ord===1?Math.min(t,.92):t,fade=effectiveBend*effectiveBend,bendX=d.lean[0]*fade,bendZ=d.lean[1]*fade,weather=k<2?1:1+.048*Math.sin(a*5+d.phase+k*.71)+.026*Math.cos(a*9-d.phase+k*.49),
      r=d.radius*rr*weather,X=x+bendX+ringP.x*r,Z=z+bendZ+ringP.z*r;
    let Y=bed+d.height*t;if(k===0){const h=rayDown(X,Z);if(h?.object!==foot)throw Error('C30 real bottom ring leaves existing footing');Y=h.point.y;contacts.push({x:X,z:Z,y:Y,face:h.faceIndex,source:h.object.name});}
    if(k===S-1)Y+=.010*Math.sin(a*3+d.phase)+.004*Math.cos(a*7-d.phase)+(ord===1?-.023*(.5+.5*Math.sin(a-1.8)):.005*Math.sin(a*2));
    pp.push(X,Y,Z);minY=Math.min(minY,Y);if(k>0){let a0=(k-1)*N+j,b0=(k-1)*N+(j+1)%N,c0=k*N+j,e0=k*N+(j+1)%N;ii.push(a0,c0,b0,b0,c0,e0);}
  }
  const b=pp.length/3;pp.push(x,bed,z);let yTop=0;for(let j=0;j<N;j++)yTop+=pp[((S-1)*N+j)*3+1]/N;
  const top=pp.length/3,capBend=ord===1?.92*.92:1;pp.push(x+d.lean[0]*capBend,yTop,z+d.lean[1]*capBend);for(let j=0;j<N;j++){let k=(j+1)%N;ii.push(b,j,k,top,(S-1)*N+k,(S-1)*N+j);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pp,3));g.setIndex(ii);g.computeVertexNormals();let uv=[],a=g.attributes.position,n=g.attributes.normal;
  for(let i=0;i<a.count;i++){let p=V().fromBufferAttribute(a,i),nor=V().fromBufferAttribute(n,i);const q=projectUV(p,nor);uv.push(uvOffset[0]+q[0]/extent,uvOffset[1]+q[1]/extent);}
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('legacyRest',new T.Float32BufferAttribute(a.array.slice(),3));g.computeBoundingBox();g.computeBoundingSphere();
  const o=new T.Mesh(g,mat);o.name=d.kind;o.castShadow=false;o.receiveShadow=true;group.add(o);o.updateMatrixWorld(true);
  const bb=new T.Box3().setFromObject(o,true),potential=[],unexpected=[];
  for(const old of prior){const overlap=[Math.min(bb.max.x,old.b.max.x)-Math.max(bb.min.x,old.b.min.x),Math.min(bb.max.y,old.b.max.y)-Math.max(bb.min.y,old.b.min.y),Math.min(bb.max.z,old.b.max.z)-Math.max(bb.min.z,old.b.min.z)];if(overlap.every(v=>v>=-2e-5)){const s={name:old.o.name,owner:old.o.parent?.name,overlap};potential.push(s);if(old.o!==foot||Math.max(0,overlap[1])>2e-5)unexpected.push(s);}}
  if(unexpected.length)throw Error('C30 actual unexpected solid AABB overlap '+JSON.stringify(unexpected));
  if(!potential.some(s=>s.name===foot.name))throw Error('C30 correct footing contact broadphase missing');
  let gap=0,detached=0;for(let j=0;j<N;j++){const p=V().fromBufferAttribute(a,j),h=rayDown(p.x,p.z);if(h?.object!==foot)throw Error('C30 actual root seat reray mismatch');gap=Math.max(gap,Math.abs(p.y-h.point.y));if(p.y+.03-h.point.y>.029)detached++;}
  if(gap>2e-5||detached!==N||bb.min.y<bed-2e-5)throw Error('C30 support/minimum height failed');
  records.push({ord,kind:d.kind,sourceOwner:quay.name,sourceSupport:foot.name,footingOrdinal:4,anchor:anchor.point.toArray(),anchorFace:anchor.faceIndex,baseContacts:contacts,sourceBounds:[footBox.min.toArray(),footBox.max.toArray()],solidBounds:[bb.min.toArray(),bb.max.toArray()],triangles:ii.length/3,vertices:a.count,actualMaxContactGapM:gap,raisedNegativeDetachedSamples:detached,broadphaseAllOldMeshes:prior.length,contactCandidates:potential,unexpected:[],materialIdentity:true});
  parts.push(o);prior.push({o,b:bb});
 }
 root.add(group);group.visible=!!enabled;if(addProp)addProp(group,false);if(colliders&&enabled)colliders.push(...parts);root.updateMatrixWorld(true);
 let on=!!enabled;return{group,parts,records,mode(v){on=!!v;group.visible=on;if(colliders){for(let i=colliders.length-1;i>=0;i--)if(parts.includes(colliders[i]))colliders.splice(i,1);if(on)colliders.push(...parts);}return on;},probe(){return{enabled:on,scope:'only two source-derived actual cast iron railing stubs on existing dry stone footing, actual untouched donor geometry and material',source:{owner:source.name,radialSections:donor.length,actualBaseRadius:baseR,actualShaftRadius:neckR,actualCrownRadius:crownR,material:mat.name,uvExtent:extent},records:records}}};
}
