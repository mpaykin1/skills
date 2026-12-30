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

// Binary source-visibility probes at the water surface, traced against the
// actual opaque scene meshes. Linear texture sampling softens the probe edge.
export function buildWaterLightVisibility(T, root, level, lamp, moon, lampFixture) {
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
  return {texture,origin,span,receipt:{bytes:bytes.length,meshQueries,occluderMeshes:meshes.length,probes:width*height,
    lampBlocked,moonBlocked,lampProbes,moonTraceLimitM:64,
    lampBlockers:Object.fromEntries(Object.entries(blockers).sort((a,b)=>b[1]-a[1]).slice(0,12))}};
}
