function m14kRepairRoadSeam(){
 const road=world.children.find(o=>o.userData.m14jRoad),ground=world.children.find(o=>o.userData.pickName==='Продолжение снежной земли'),bank=world.children.find(o=>o.userData.m14hSnowbank),filler=world.children.find(o=>o.userData.pickName==='Непрерывная подложка под снегом');
 if(!road||!ground||!bank||!filler)throw Error('M14k actual sources missing');
 world.updateMatrixWorld(true);let src=ground.geometry,rp=road.geometry.attributes.position,sp=src.attributes.position,si=src.index,normal=src.attributes.normal,uv=src.attributes.uv,mask=src.attributes.m14bMask;
 if(rp.count!==1232||sp.count!==2891||!si||!mask)throw Error('M14k source topology unexpected');
 const gx=ground.position.x,gy=ground.position.y,gz=ground.position.z,quads=[],bounds=[],p=V();
 // Work in world XZ with all original vertex attributes carried in the clip coordinates.
 const roadV=(i,j)=>V().fromBufferAttribute(rp,i*11+j).applyMatrix4(road.matrixWorld).toArray();
 for(let i=0;i<111;i++){let q=[roadV(i,0),roadV(i,10),roadV(i+1,10),roadV(i+1,0)];let min=Infinity;for(let k=0;k<11;k++)for(let j of [i,i+1])min=Math.min(min,roadV(j,k)[1]);let ar=m14kArea(q),sg=Math.sign(ar);if(!sg||q.some((a,k)=>m14kCross(a,q[(k+1)%4],q[(k+2)%4])*sg<=0))throw Error('M14k nonconvex actual road segment');quads.push({q,min:min-.008,edges:[1,3].concat(i===0?[0]:[],i===110?[2]:[])});bounds.push([Math.min(...q.map(a=>a[0])),Math.max(...q.map(a=>a[0])),Math.min(...q.map(a=>a[2])),Math.max(...q.map(a=>a[2]))]);}
 let pos=Array.from(sp.array),nor=Array.from(normal.array),tex=Array.from(uv.array),ms=Array.from(mask.array),idx=[],cache=new Map(),stats={originalVertices:sp.count,originalTriangles:si.count/3,changedTriangles:0,unchangedTriangles:0,outsideTriangles:0,insideTriangles:0,seamTriangles:0,maxLowering:0,roadSegments:111,maxAreaError:0,bankSupportBefore:[],bankSupportAfter:[],actualRoadSamples:0};
 const ray=new T.Raycaster(),down=V(0,-1,0),sample=(x,z,meshes)=>{ray.set(V(x,4,z),down);return ray.intersectObjects(meshes,false)[0]?.point.y??null;};
 // Retain old actual bank contact evidence before modifying this real ground only.
 const bpos=bank.geometry.attributes.position;for(let i=0;i<81;i++)for(let j=0;j<12;j++){let v=V().fromBufferAttribute(bpos,i*38+j).applyMatrix4(bank.matrixWorld);stats.bankSupportBefore.push([i,j,v.x,v.y,v.z,sample(v.x,v.z,[ground,filler]),sample(v.x,v.z,[road])]);}
 function oldV(i){return[sp.getX(i)+gx,sp.getY(i)+gy,sp.getZ(i)+gz,normal.getX(i),normal.getY(i),normal.getZ(i),uv.getX(i),uv.getY(i),mask.getX(i),i];}
 function vertex(v,yy=v[1],n=null){if(v[9]>=0&&Number.isInteger(v[9])&&yy===v[1]&&!n)return v[9];let f=[v[0]-gx,yy-gy,v[2]-gz,...(n||v.slice(3,6)),v[6],v[7],v[8]].map(Math.fround),key=f.join(',');if(cache.has(key))return cache.get(key);let id=pos.length/3;cache.set(key,id);pos.push(...f.slice(0,3));nor.push(...f.slice(3,6));tex.push(...f.slice(6,8));ms.push(f[8]);return id;}
 function fan(poly,lower=null){let vi=poly.map(v=>vertex(v,lower===null?v[1]:Math.min(v[1],lower)));let count=0;for(let j=1;j+1<vi.length;j++){if(Math.abs(m14kArea([poly[0],poly[j],poly[j+1]]))<1e-10)continue;idx.push(vi[0],vi[j],vi[j+1]);count++;}return count;}
 function seam(poly,Q){for(let j=0;j<poly.length;j++){let a=poly[j],b=poly[(j+1)%poly.length],loA=Math.min(a[1],Q.min),loB=Math.min(b[1],Q.min);if(Math.max(a[1]-loA,b[1]-loB)<1e-7)continue;
  let edge=Q.edges.find(k=>m14kSegmentDistance(Q.q[k],Q.q[(k+1)%4],a)<1e-6&&m14kSegmentDistance(Q.q[k],Q.q[(k+1)%4],b)<1e-6);if(edge===undefined)continue;
  // Real seam face at exact exterior boundary, faces toward road interior; no decal.
  let x=b[0]-a[0],z=b[2]-a[2],len=Math.hypot(x,z);if(len<1e-7)continue;let center=Q.q.reduce((s,u)=>[s[0]+u[0]/4,s[1]+u[2]/4],[0,0]),n=V(-z/len,0,x/len),mid=[(a[0]+b[0])*.5,(a[2]+b[2])*.5];if(n.x*(center[0]-mid[0])+n.z*(center[1]-mid[1])<0)n.negate();let va=vertex(a,a[1],n.toArray()),vb=vertex(b,b[1],n.toArray()),vc=vertex(a,loA,n.toArray()),vd=vertex(b,loB,n.toArray());let flip=n.x*(-z)+n.z*x<0;
  // (upper A, lower A, upper B) yields (-z,0,x).
  if(a[1]-loA>1e-7){idx.push(...(flip?[va,vb,vc]:[va,vc,vb]));stats.seamTriangles++;}
  if(b[1]-loB>1e-7){idx.push(...(flip?[vb,vd,vc]:[vb,vc,vd]));stats.seamTriangles++;}
 }}
 for(let i=0;i<si.count;i+=3){let original=[oldV(si.getX(i)),oldV(si.getX(i+1)),oldV(si.getX(i+2))],bb=[Math.min(...original.map(a=>a[0])),Math.max(...original.map(a=>a[0])),Math.min(...original.map(a=>a[2])),Math.max(...original.map(a=>a[2]))],out=[original],ins=[];
  for(let k=0;k<quads.length;k++){let b=bounds[k];if(bb[0]>b[1]||bb[1]<b[0]||bb[2]>b[3]||bb[3]<b[2])continue;let q=quads[k],next=[];
   for(let poly of out){let r=m14kSubtract(poly,q.q);if(!r.inside.length||r.inside.every(v=>v[1]<=q.min+1e-8)){next.push(poly);continue;}next.push(...r.outside);ins.push({poly:r.inside,Q:q});}out=next;if(!out.length)break;
  }
  if(!ins.length){idx.push(si.getX(i),si.getX(i+1),si.getX(i+2));stats.unchangedTriangles++;continue;}
  stats.changedTriangles++;let total=out.concat(ins.map(a=>a.poly)).reduce((s,p)=>s+Math.abs(m14kArea(p)),0),error=Math.abs(total-Math.abs(m14kArea(original)));stats.maxAreaError=Math.max(stats.maxAreaError,error);if(error>1e-7)throw Error('M14k area partition error '+error);
  for(let poly of out)stats.outsideTriangles+=fan(poly);
  for(let {poly,Q} of ins){for(let v of poly)stats.maxLowering=Math.max(stats.maxLowering,v[1]-Math.min(v[1],Q.min));stats.insideTriangles+=fan(poly,Q.min);seam(poly,Q);}
 }
 if(!stats.changedTriangles||stats.maxLowering>.25||stats.maxAreaError>1e-7)throw Error('M14k invalid scoped seam');
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));g.setAttribute('m14bMask',new T.Float32BufferAttribute(ms,1));g.setIndex(idx);g.computeBoundingBox();g.computeBoundingSphere();ground.geometry=g;src.dispose();
 stats.vertices=g.attributes.position.count;stats.triangles=g.index.count/3;stats.vertexBytes=Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0)+g.index.array.byteLength;
 // Actual baseline source bank positions preserved. Surface contact support includes existing road if ground under road is recessed.
 let maxBankUnsupported=0,changedBankSupport=0;
 for(let row of stats.bankSupportBefore){let [i,j,x,y,z,before,roadY]=row,after=sample(x,z,[ground,filler]),support=sample(x,z,[ground,filler,road]);stats.bankSupportAfter.push([i,j,after,support]);if(before!==null&&after!==null&&Math.abs(before-after)>1e-5)changedBankSupport++;maxBankUnsupported=Math.max(maxBankUnsupported,Math.max(0,y-(support??-100)));}
 stats.changedBankSupport=changedBankSupport;stats.maxBankUnsupported=maxBankUnsupported;
 // Exact real road triangle centroids, plus vertices inset from both edges, old road untouched.
 let ri=road.geometry.index,maxPen=0,holes=0,misses=0;for(let i=0;i<ri.count;i+=3){let v=V();for(let j=0;j<3;j++)v.add(V().fromBufferAttribute(rp,ri.getX(i+j)));v.multiplyScalar(1/3).applyMatrix4(road.matrixWorld);let a=sample(v.x,v.z,[ground,filler]),b=sample(v.x,v.z,[road]);if(b===null){misses++;continue;}stats.actualRoadSamples++;let delta=(a??-100)-b;if(delta>.001)holes++;maxPen=Math.max(maxPen,delta);}
 stats.remainingHoles=holes;stats.maxRemainingPenetration=maxPen;stats.roadRayMisses=misses;window.__winterRoadSeamAudit=stats;
 if(holes||misses||maxBankUnsupported>.03)throw Error('M14k seam gate '+holes+':'+misses+':'+maxBankUnsupported);
}
