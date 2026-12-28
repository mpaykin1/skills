export function selectTransmittedLamp(T,kiosk,glass,camera,lamp) {
  const center=kiosk.getWorldPosition(new T.Vector3());
  const facing=camera.position.clone().sub(center);
  facing.y=0;
  facing.normalize();
  let selected=null;
  let best=-Infinity;
  kiosk.traverseVisible(mesh=>{
    if(!mesh.isMesh||!glass.has(mesh.material))return;
    const box=new T.Box3().setFromObject(mesh,true);
    const point=box.getCenter(new T.Vector3());
    const normal=point.clone().sub(center);
    normal.y=0;
    normal.normalize();
    const score=facing.dot(normal)-.34*Math.abs(point.y-lamp.y)+.10*box.getSize(new T.Vector3()).length();
    if(score<=best)return;
    best=score;
    selected={point:point.addScaledVector(normal,.035),name:mesh.name,normal:normal.toArray(),material:mesh.material.name};
  });
  return selected??{point:lamp,name:'direct lamp',material:'actual point source'};
}

// Finite secondary emitter from the actual outward-facing pane triangles.
// Every pane contributes true geometry area and incident lamp irradiance. Source
// energy is normalized once before occlusion; blocked panes never transfer their
// power to surviving panes. Compact medoids approximate angular specular lobes,
// while visibility is ray traced per constituent pane (not only each medoid).
export function selectTransmittedLampArea(T,kiosk,glass,lamp,maxLobes=8) {
  const V=()=>new T.Vector3(),center=kiosk.getWorldPosition(V()),panes=[];
  kiosk.updateMatrixWorld(true);
  const internalSolids=[];kiosk.traverseVisible(o=>{if(o.isMesh&&!o.userData.flexible&&!o.material?.transparent&&!o.material?.isMeshBasicMaterial&&!Array.isArray(o.material)){o.geometry.computeBoundingBox();internalSolids.push(o);}});
  const sourceRay=new T.Raycaster();let internalRays=0,internalBlocked=0;const blockedBy={};
  const reachesPane=(point,dist,direction)=>{
    sourceRay.set(lamp,direction);sourceRay.near=.004;sourceRay.far=dist-.002;internalRays++;
    if(sourceRay.far<=sourceRay.near)return true;
    const hits=sourceRay.intersectObjects(internalSolids,false);
    if(!hits.length)return true;internalBlocked++;const name=hits[0].object.name||'opaque kiosk triangle';blockedBy[name]=(blockedBy[name]??0)+1;return false;
  };
  kiosk.traverseVisible(mesh=>{
    if(!mesh.isMesh||!glass.has(mesh.material)||!mesh.material?.emissive||!(mesh.material.emissiveIntensity>0))return;
    const geo=mesh.geometry,pos=geo.attributes.position,index=geo.index;
    if(!pos)return;
    const radial=mesh.getWorldPosition(V()).sub(center);radial.y=0;if(radial.lengthSq()<1e-12)return;radial.normalize();
    const faces=[],mean=V(),meanNormal=V();let area=0,power=0,litArea=0;
    const a=V(),b=V(),c=V(),u=V(),v=V(),n=V(),pt=V(),to=V();
    const trCount=(index?.count??pos.count)/3;
    const material=mesh.material;
    const transmission=Math.max(0,1-(material.opacity??0));
    // Base transmitted lamp only; runtime warm-material scatter increment remains
    // in the existing planar reflection path, not double-counted in the area lobe.
    const intensity=.2126*material.emissive.r+.7152*material.emissive.g+.0722*material.emissive.b;
    for(let i=0;i<trCount;i++){
      const ia=index?index.getX(i*3):i*3,ib=index?index.getX(i*3+1):i*3+1,ic=index?index.getX(i*3+2):i*3+2;
      a.fromBufferAttribute(pos,ia).applyMatrix4(mesh.matrixWorld);b.fromBufferAttribute(pos,ib).applyMatrix4(mesh.matrixWorld);c.fromBufferAttribute(pos,ic).applyMatrix4(mesh.matrixWorld);
      n.crossVectors(u.subVectors(b,a),v.subVectors(c,a));const twice=n.length();
      if(twice<1e-12)continue;n.divideScalar(twice);
      if(n.dot(radial)<.8)continue; // only actual outward main face, no edge/back double count
      pt.copy(a).add(b).add(c).multiplyScalar(1/3);
      to.subVectors(pt,lamp);const d=to.length();if(d<.001)continue;to.divideScalar(d);
      const A=twice*.5,w=A*Math.max(0,n.dot(to))*transmission*intensity/(d*d);
      area+=A;
      if(!(w>0)||!reachesPane(pt,d,to))continue;
      faces.push({point:pt.clone(),normal:n.clone(),area:A,power:w,triangle:i});
      litArea+=A;power+=w;mean.addScaledVector(pt,w);meanNormal.addScaledVector(n,w);
    }
    if(!faces.length||!(power>0))return;
    mean.divideScalar(power);meanNormal.normalize();
    // Select a real triangle centroid nearest the irradiance-weighted centroid.
    // A centroid on a broken or concave shard is never invented outside its mesh.
    let f=faces[0],score=Infinity;for(const q of faces){const e=q.point.distanceToSquared(mean);if(e<score){score=e;f=q;}}
    const sample=f.point.clone().addScaledVector(f.normal,.002);
    panes.push({id:panes.length,name:mesh.name,bay:mesh.parent?.name??'',material:material.name,area,litArea,rawPower:power,
      point:sample,normal:meanNormal,faceNormal:f.normal,triangle:f.triangle,triangleCenter:f.point,triangleCount:faces.length});
  });
  const totalRawPower=panes.reduce((n,p)=>n+p.rawPower,0);
  if(!(totalRawPower>0))return {panes:[],clusters:[],receipt:{enabled:false,reason:'no actual outward lit pane triangles',internalRays,internalBlocked,blockedBy}};
  for(const p of panes)p.weight=p.rawPower/totalRawPower;
  const averageArea=panes.reduce((n,p)=>n+p.area,0)/panes.length;
  const metric=(a,b)=>a.point.distanceToSquared(b.point)+averageArea*2*(1-Math.max(-1,Math.min(1,a.normal.dot(b.normal))));
  const K=Math.min(maxLobes,panes.length),medoids=[panes.reduce((a,b)=>a.weight>=b.weight?a:b)];
  while(medoids.length<K){let best=null,score=-1;for(const p of panes){if(medoids.includes(p))continue;const v=p.weight*Math.min(...medoids.map(q=>metric(p,q)));if(v>score){score=v;best=p;}}medoids.push(best);}
  const assign=()=>{const g=medoids.map(()=>[]);for(const p of panes){let k=0,d=Infinity;for(let j=0;j<medoids.length;j++){const e=metric(p,medoids[j]);if(e<d){d=e;k=j;}}g[k].push(p);}return g;};
  // Deterministic weighted k-medoids; representatives always remain on real panes.
  for(let i=0;i<3;i++){const g=assign();for(let k=0;k<K;k++){if(!g[k].length)continue;let q=medoids[k],best=Infinity;for(const p of g[k]){const e=g[k].reduce((a,v)=>a+v.weight*metric(p,v),0);if(e<best){best=e;q=p;}}medoids[k]=q;}}
  const groups=assign(),clusters=groups.map((members,k)=>{
    const weight=members.reduce((a,p)=>a+p.weight,0);for(const p of members)p.cluster=k;
    const m=medoids[k];return{index:k,weight,point:m.point.clone(),normal:m.normal.clone(),medoidPane:m.id,
      panes:members.map(p=>p.id),rmsPositionM:Math.sqrt(members.reduce((a,p)=>a+p.weight*p.point.distanceToSquared(m.point),0)/Math.max(1e-12,weight))};
  });
  const totalWeight=clusters.reduce((a,c)=>a+c.weight,0);
  return {panes,clusters,receipt:{enabled:true,paneCount:panes.length,clusterCount:clusters.length,actualSurfaceAreaM2:panes.reduce((a,p)=>a+p.area,0),actualLitAreaM2:panes.reduce((a,p)=>a+p.litArea,0),internalRays,internalBlocked,internalBlockers:blockedBy,totalRawPower,totalWeight,
    maxWeightConservationError:Math.abs(totalWeight-1),actualRepresentativeTriangleCount:panes.reduce((a,p)=>a+p.triangleCount,0),
    panes:panes.map(p=>({...p,point:p.point.toArray(),normal:p.normal.toArray(),faceNormal:p.faceNormal.toArray(),triangleCenter:p.triangleCenter.toArray()})),
    clusters:clusters.map(c=>({...c,point:c.point.toArray(),normal:c.normal.toArray()}))}};
}

// Binary source-visibility probes at the water surface, traced against the
// actual opaque scene meshes. Linear texture sampling softens the probe edge.
export function buildWaterLightVisibility(T, root, level, lamp, moon, lampFixture, areaSource=null) {
  const origin = [-8,-20];
  const span = [17,34];
  const width = 64;
  const height = 128;
  const bytes = new Uint8Array(width*height*4);
  const corridor = new T.Box3(new T.Vector3(-9,level-.01,-73),new T.Vector3(35,28,15));
  const meshes = [];
  root.traverseVisible(object => {
    if (!object.isMesh || object.isInstancedMesh || object.userData.flexible ||
        Array.isArray(object.material) || object.material?.transparent || object.material?.isShaderMaterial ||
        object.material?.isMeshBasicMaterial) return;
    if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
    const box = object.geometry.boundingBox.clone().applyMatrix4(object.matrixWorld);
    let emitterFixture=false;
    for(let parent=object;parent;parent=parent.parent)if(parent===lampFixture){emitterFixture=true;break;}
    if (box.intersectsBox(corridor)) meshes.push({object,box,emitterFixture,center:box.getCenter(new T.Vector3())});
  });
  function tree(entries) {
    const box = new T.Box3();
    for (const entry of entries) box.union(entry.box);
    if (entries.length <= 8) return {box,entries};
    const size = box.getSize(new T.Vector3());
    const axis = size.x >= Math.max(size.y,size.z) ? 'x' : size.y >= size.z ? 'y' : 'z';
    entries.sort((a,b)=>a.center[axis]-b.center[axis]);
    const split = entries.length >> 1;
    return {box,children:[tree(entries.slice(0,split)),tree(entries.slice(split))]};
  }
  const bvh = tree(meshes);
  const ray = new T.Raycaster();
  const intersection = new T.Vector3();
  const sourceVector = new T.Vector3();
  const position = new T.Vector3();
  const hits = [];
  let meshQueries = 0;
  let lastBlock=null;
  function intersects(box) {
    if (box.containsPoint(ray.ray.origin)) return true;
    return !!ray.ray.intersectBox(box,intersection) &&
      intersection.distanceToSquared(ray.ray.origin) < ray.far*ray.far;
  }
  function blocked(node,local) {
    if (!intersects(node.box)) return false;
    if (node.children) return node.children.some(child=>blocked(child,local));
    for (const {object,box,emitterFixture} of node.entries) {
      if(local&&emitterFixture)continue;
      if (!intersects(box)) continue;
      hits.length = 0;
      meshQueries++;
      object.raycast(ray,hits);
      if (hits.length) {lastBlock=object.name||object.parent?.name||object.material.name;return true;}
    }
    return false;
  }
  function visible(source,range,local) {
    const distance = sourceVector.subVectors(source,position).length();
    ray.set(position,sourceVector.divideScalar(distance));
    ray.near=.022;
    ray.far=Math.min(range,distance-.035);
    return ray.far <= ray.near || !blocked(bvh,local);
  }
  let lampBlocked=0,moonBlocked=0,lampProbes=0;
  const blockers={};
  const finiteEmitter=lamp.clone().add(new T.Vector3(.011,.024,.008));
  for (let z=0;z<height;z++) for(let x=0;x<width;x++){
    position.set(origin[0]+(x+.5)*span[0]/width,level+.013,origin[1]+(z+.5)*span[1]/height);
    const i=4*(z*width+x);
    const local=lamp.distanceToSquared(position)<81;
    const lampClear=!local||visible(lamp,9,true)||visible(finiteEmitter,9,true);
    if(!lampClear)blockers[lastBlock]=(blockers[lastBlock]??0)+1;
    const moonClear=visible(moon,64,false);
    if(local)lampProbes++;
    if(!lampClear)lampBlocked++;
    if(!moonClear)moonBlocked++;
    bytes[i]=lampClear?255:0;
    bytes[i+1]=moonClear?255:0;
    bytes[i+3]=255;
  }
  const texture=new T.DataTexture(bytes,width,height,T.RGBAFormat);
  texture.minFilter=texture.magFilter=T.LinearFilter;
  texture.generateMipmaps=false;
  texture.needsUpdate=true;
  const scalar={texture,origin,span,receipt:{bytes:bytes.length,meshQueries,occluderMeshes:meshes.length,probes:width*height,
    lampBlocked,moonBlocked,lampProbes,moonTraceLimitM:64,
    lampBlockers:Object.fromEntries(Object.entries(blockers).sort((a,b)=>b[1]-a[1]).slice(0,12))}};
  // The exact scalar texture and receipt have already been finalized; all extra
  // ray queries below are independent. Cold/live area OFF remains original R2.
  if(!areaSource?.panes?.length||!areaSource.clusters.length)return scalar;
  const radius=9, pitch=Math.max(span[0]/width,span[1]/height);
  // Physical domain from actual emitter extent + the inherited 9m local light
  // trace range, not a hand-selected world/image ROI.
  const px=areaSource.panes.map(p=>p.point.x),pz=areaSource.panes.map(p=>p.point.z);
  const aOrigin=[Math.min(...px)-radius,Math.min(...pz)-radius],aSpan=[Math.max(...px)-Math.min(...px)+2*radius,Math.max(...pz)-Math.min(...pz)+2*radius];
  const aw=Math.ceil(aSpan[0]/pitch),ah=Math.ceil(aSpan[1]/pitch);
  if(aw>128||ah>128)throw Error('finite emitter visibility atlas exceeds inherited local resolution budget');
  const bits=[new Uint8Array(aw*ah*4),new Uint8Array(aw*ah*4)],clearBits=[new Uint8Array(aw*ah*4),new Uint8Array(aw*ah*4)];
  const K=areaSource.clusters.length,acc=new Float64Array(K),unocc=new Float64Array(K),tally=areaSource.panes.map(p=>({id:p.id,traced:0,blocked:0,visible:0,backFacing:0,outOfRange:0}));
  const beforeQueries=meshQueries,dir=new T.Vector3(),dummy=new T.Vector3();let areaRays=0,blockedRays=0,rawVisible=0,rawClear=0,maxEncodingError=0;
  for(let z=0;z<ah;z++)for(let x=0;x<aw;x++){
    position.set(aOrigin[0]+(x+.5)*aSpan[0]/aw,level+.013,aOrigin[1]+(z+.5)*aSpan[1]/ah);
    acc.fill(0);unocc.fill(0);
    for(const p of areaSource.panes){
      const t=tally[p.id],dist=dir.subVectors(position,p.point).length();if(dist>=radius||dist<.003){t.outOfRange++;continue;}
      dir.divideScalar(dist);const cosine=p.normal.dot(dir);if(cosine<=0){t.backFacing++;continue;}
      // Normalized Lambertian outward emission: hemispheric average of 2cos(theta) is 1.
      // Fade near the inherited finite trace radius; no energy redistribution after occlusion.
      const f=Math.max(0,Math.min(1,(radius-dist)/(.10*radius))),roll=f*f*(3-2*f),power=p.weight*2*cosine*roll;
      unocc[p.cluster]+=power;rawClear+=power;
      // Actual per-pane ray, all opaque triangle blockers (including fixture),
      // stopping just short of the real external emitting face, no clear fallback.
      ray.set(position,dummy.subVectors(p.point,position).divideScalar(dist));ray.near=.022;ray.far=dist-.002;
      const isBlocked=ray.far>ray.near&&blocked(bvh,false);t.traced++;areaRays++;
      if(isBlocked){t.blocked++;blockedRays++;continue;}t.visible++;acc[p.cluster]+=power;rawVisible+=power;
    }
    const offset=4*(z*aw+x);
    for(let k=0;k<K;k++){
      const weight=areaSource.clusters[k].weight,encode=v=>Math.round(255*Math.max(0,Math.min(1,v/Math.max(1e-12,2*weight))));
      const a=encode(acc[k]),b=encode(unocc[k]);bits[k>>2][offset+(k&3)]=a;clearBits[k>>2][offset+(k&3)]=b;
      maxEncodingError=Math.max(maxEncodingError,Math.abs(a/255*2*weight-acc[k]),Math.abs(b/255*2*weight-unocc[k]));
    }
  }
  const mk=data=>{const tx=new T.DataTexture(data,aw,ah,T.RGBAFormat);tx.minFilter=tx.magFilter=T.LinearFilter;tx.generateMipmaps=false;tx.needsUpdate=true;return tx;};
  scalar.area={visible:bits.map(mk),clear:clearBits.map(mk),origin:aOrigin,span:aSpan,radius,
    clusters:areaSource.clusters,receipt:{...areaSource.receipt,grid:[aw,ah],gridOrigin:aOrigin,gridSpan:aSpan,pitchEstimateM:pitch,radiusM:radius,
      actualPaneRays:areaRays,blockedPaneRays:blockedRays,visiblePaneRays:areaRays-blockedRays,extraTriangleMeshQueries:meshQueries-beforeQueries,
      rawVisiblePowerSum:rawVisible,rawUnoccludedPowerSum:rawClear,maxEncodingError,perPane:tally,atlasBytes:aw*ah*16,
      scope:'actual pane triangles, area/incident/transmission weights normalized before occlusion; per-pane actual visibility and directional power packed by real medoids; scalar map/receipt unchanged'}};
  return scalar;
}
