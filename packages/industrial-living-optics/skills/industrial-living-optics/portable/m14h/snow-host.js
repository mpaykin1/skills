function m14hSnowbanks(){
 const prior=world.children.find(o=>o.isInstancedMesh&&o.userData.pickName==='Разные снежные наносы'),ground=world.children.find(o=>o.userData.pickName==='Продолжение снежной земли');if(!prior||!ground)throw Error('M14h actual source missing');
 world.updateMatrixWorld(true);const ray=new T.Raycaster(),down=V(0,-1,0),filler=world.children.find(o=>o.userData.pickName==='Непрерывная подложка под снегом'),supports=[ground,filler].filter(Boolean), sample=(x,z)=>{ray.set(V(x,3,z),down);const h=ray.intersectObjects(supports,false)[0];if(!h)throw Error('M14h source ground miss '+x+':'+z);return h.point.y;};
 const route=Array.from({length:1601},(_,i)=>poseAt(i*37/1600)),oldSolid=solidBoxes.slice(),accepted=[],pos=[],normal=[],uv=[],color=[],indices=[],ranges=[],stats={old:prior.count,oldTriangles:prior.count*prior.geometry.attributes.position.count/3,new:0,rejected:0,shifted:0,shrunk:0,triangles:0,minArea:Infinity,groundSamples:0,maxShift:0,checks:0,records:[],sourceCenters:[]},m=new T.Matrix4(),p=V(),q=new T.Quaternion(),sc=V();
 function overlap(a,b,pad=0){return a.min.x<b.max.x+pad&&a.max.x>b.min.x-pad&&a.min.z<b.max.z+pad&&a.max.z>b.min.z-pad&&a.min.y<b.max.y+.06&&a.max.y>b.min.y-.06;}
 const blockers=oldSolid.map(b=>new T.Box3(V(...b.center).addScaledVector(V(...b.size),-.5),V(...b.center).addScaledVector(V(...b.size),.5)));
 for(let i=0;i<prior.count;i++){
  prior.getMatrixAt(i,m);m.decompose(p,q,sc);stats.sourceCenters.push(p.toArray());let outward=p.x>xAt(p.z)?1:-1,bank=null,box=null,shift=0,scale=1;
  // Keep each source drift's longitudinal coordinate; move only outward or narrow if its actual footprint conflicts.
  let angle=outward>0?Math.PI:0;angle+=(m14hHash(i,44)-.5)*.70;
  for(let attempt=0;attempt<12;attempt++){
   shift=(attempt%6)*.13;scale=attempt<6?1:.68;let xx=p.x+outward*shift;
   let g=m14hBank(751+i,xx,p.z,sc.x*.91*scale,sc.z*1.17*scale,sc.y*(.88+.28*m14hHash(i,53)),angle,(x,z)=>{stats.groundSamples++;return sample(x,z)});
   let b=new T.Box3().setFromPoints(g.points.map(a=>V(...a))),proxy={name:'Снежный нанос '+(i+1),center:b.getCenter(V()).toArray(),size:b.getSize(V()).toArray()};
   let unsafe=blockers.some(a=>overlap(a,b,.055))||accepted.some(a=>overlap(a,b,.035));
   if(!unsafe){for(let {q,yaw} of route){stats.checks++;if(carIntersects(q,yaw,proxy,.25)){unsafe=true;break;}}}
   if(!unsafe){bank=g;box=b;break;}
  }
  // Nothing unsafe is introduced. A source position that cannot be made safe is omitted and counted.
  if(!bank){stats.rejected++;continue;}accepted.push(box);if(shift)stats.shifted++;if(scale<1)stats.shrunk++;stats.maxShift=Math.max(stats.maxShift,shift);
  let first=indices.length/3,offset=pos.length/3,geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(bank.points.flat(),3));geom.setIndex(bank.ix);geom.computeVertexNormals();
  let n=geom.attributes.normal;
  for(let j=0;j<bank.ix.length;j+=3){let ids=bank.ix.slice(j,j+3),a=V(...bank.points[ids[0]]),b=V(...bank.points[ids[1]]),c=V(...bank.points[ids[2]]),area=b.sub(a).cross(c.sub(a)).length()*.5;stats.minArea=Math.min(stats.minArea,area);
   if(area<1e-7)throw Error('M14h degenerate actual drift triangle');
   for(let k of ids)indices.push(offset+k);}for(let k=0;k<bank.points.length;k++){let v=bank.points[k];pos.push(...v);normal.push(n.getX(k),n.getY(k),n.getZ(k));uv.push(v[0]*.75,v[2]*.75);color.push(...bank.colors[k]);}
  geom.dispose();let end=indices.length/3,name='Снежный нанос '+(i+1);ranges.push({start:first,end,name,box});stats.records.push({name,source:p.toArray(),box:[box.min.toArray(),box.max.toArray()],shift,scale,triangles:end-first});
 }
 if(!ranges.length||stats.rejected>prior.count*.12)throw Error('M14h excessive drift removal: '+stats.rejected);
 let g=new T.BufferGeometry();for(let [name,data,stride] of [['position',pos,3],['normal',normal,3],['uv',uv,2],['color',color,3]])g.setAttribute(name,new T.Float32BufferAttribute(data,stride));g.setIndex(new T.Uint16BufferAttribute(indices,1));g.computeBoundingBox();g.computeBoundingSphere();
 const material=prior.material.clone();material.vertexColors=true;material.roughness=.92;
 const mesh=new T.Mesh(g,material);mesh.castShadow=false;mesh.receiveShadow=true;mesh.userData.pickName='Разные снежные наносы';mesh.userData.m12Ranges=ranges;mesh.userData.m14hSnowbank=true;world.add(mesh);prior.removeFromParent();prior.geometry.dispose();
 stats.new=ranges.length;stats.triangles=indices.length/3;stats.vertices=pos.length/3;stats.drawsBefore=1;stats.drawsAfter=1;stats.texturesAdded=0;stats.materialsAdded=1;stats.bufferBytes=Object.values(g.attributes).reduce((s,a)=>s+a.array.byteLength,0)+g.index.array.byteLength;window.__winterSnowbankAudit=stats;
 // Independent actual uploaded Float32 vertex bounds vs actual route, not the generator's pre-upload boxes.
 mobile.m14hRouteProof=()=>{mesh.updateWorldMatrix(true,false);let verified=0,maxBoxError=0,hit=[],overlapHits=[],positions=g.attributes.position,boxes=[];
  for(let r of ranges){let b=new T.Box3();for(let i=r.start*3;i<r.end*3;i++)b.expandByPoint(V().fromBufferAttribute(positions,g.index.getX(i)).applyMatrix4(mesh.matrixWorld));
  maxBoxError=Math.max(maxBoxError,b.min.distanceTo(r.box.min),b.max.distanceTo(r.box.max));let proxy={name:r.name,center:b.getCenter(V()).toArray(),size:b.getSize(V()).toArray()};
  for(let i=0;i<=1600;i++){let {q,yaw}=poseAt(i*37/1600);verified++;if(carIntersects(q,yaw,proxy,.25))hit.push([r.name,i]);}for(let other of boxes)if(overlap(b,other,0))overlapHits.push(r.name);boxes.push(b);}
  return{verified,maxBoxError,hit,overlapHits,sourceParts:ranges.length,actualIndices:g.index.count,actualVertices:positions.count};};

}
