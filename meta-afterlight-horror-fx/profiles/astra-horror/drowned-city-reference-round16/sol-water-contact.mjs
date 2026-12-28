// A watertight scanline section of each source solid. The source mesh is read only.
const span = [60,98];
const origin = [-30,-77];
const pixelsPerMeter = 12;
const width = span[0] * pixelsPerMeter;
const height = span[1] * pixelsPerMeter;
const swell = .018;
const maxDistance = 2;

function sliceTriangles(T, meshes, y, raster) {
  const a = new T.Vector3();
  const b = new T.Vector3();
  const c = new T.Vector3();
  let segments = 0;
  let openRows = 0;
  const owners = [];
  for (const {object,bounds} of meshes) {
    if (bounds.min.y >= y || bounds.max.y <= y) continue;
    const geometry = object.geometry;
    const position = geometry.attributes.position;
    const index = geometry.index;
    const count = index?.count ?? position.count;
    const rows = new Map();
    function cut(p,q) {
      if ((p.y > y) === (q.y > y)) return null;
      const t = (y - p.y) / (q.y - p.y);
      return [p.x + (q.x - p.x) * t,p.z + (q.z - p.z) * t];
    }
    for (let i = 0; i < count; i += 3) {
      a.fromBufferAttribute(position,index ? index.getX(i) : i).applyMatrix4(object.matrixWorld);
      b.fromBufferAttribute(position,index ? index.getX(i+1) : i+1).applyMatrix4(object.matrixWorld);
      c.fromBufferAttribute(position,index ? index.getX(i+2) : i+2).applyMatrix4(object.matrixWorld);
      if (Math.min(a.y,b.y,c.y) >= y || Math.max(a.y,b.y,c.y) <= y) continue;
      const pair = [cut(a,b),cut(b,c),cut(c,a)].filter(Boolean);
      if (pair.length !== 2) continue;
      let [[x0,z0],[x1,z1]] = pair;
      if (z0 > z1) [x0,z0,x1,z1] = [x1,z1,x0,z0];
      if (z1-z0 < 1e-8) continue;
      segments++;
      const from = Math.max(0,Math.ceil((z0-origin[1])*pixelsPerMeter-.5));
      const to = Math.min(height,Math.ceil((z1-origin[1])*pixelsPerMeter-.5));
      for (let j = from; j < to; j++) {
        const z = origin[1] + (j+.5)/pixelsPerMeter;
        if (!rows.has(j)) rows.set(j,[]);
        rows.get(j).push(x0+(x1-x0)*(z-z0)/(z1-z0));
      }
    }
    let covered = 0;
    for (const [j,x] of rows) {
      // An open panel must not paint a dry band across the basin.
      if (x.length % 2) { openRows++; continue; }
      x.sort((p,q) => p-q);
      for (let i = 0; i < x.length; i += 2) {
        const first = Math.max(0,Math.ceil((x[i]-origin[0])*pixelsPerMeter-.5));
        const end = Math.min(width,Math.ceil((x[i+1]-origin[0])*pixelsPerMeter-.5));
        if (end > first) {
          raster.fill(1,j*width+first,j*width+end);
          covered += end-first;
        }
      }
    }
    if (covered) {
      const owner = object.parent?.name || object.name;
      owners.push({name:object.name || owner,owner,covered});
    }
  }
  return {level:y,segments,openRows,owners,occupied:raster.reduce((sum,value)=>sum+value,0)};
}

function distances(mask) {
  const dist = new Float32Array(mask.length);
  const cap = maxDistance * pixelsPerMeter;
  const diagonal = Math.SQRT2;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y*width+x;
      const value = mask[i];
      dist[i] = (x > 0 && mask[i-1] !== value) || (y > 0 && mask[i-width] !== value) ||
        (x+1 < width && mask[i+1] !== value) || (y+1 < height && mask[i+width] !== value) ? .5 : cap;
      if (x > 0) dist[i] = Math.min(dist[i],dist[i-1]+1);
      if (y > 0) {
        dist[i] = Math.min(dist[i],dist[i-width]+1);
        if (x > 0) dist[i] = Math.min(dist[i],dist[i-width-1]+diagonal);
        if (x+1 < width) dist[i] = Math.min(dist[i],dist[i-width+1]+diagonal);
      }
    }
  }
  for (let y = height-1; y >= 0; y--) {
    for (let x = width-1; x >= 0; x--) {
      const i = y*width+x;
      if (x+1 < width) dist[i] = Math.min(dist[i],dist[i+1]+1);
      if (y+1 < height) {
        dist[i] = Math.min(dist[i],dist[i+width]+1);
        if (x > 0) dist[i] = Math.min(dist[i],dist[i+width-1]+diagonal);
        if (x+1 < width) dist[i] = Math.min(dist[i],dist[i+width+1]+diagonal);
      }
    }
  }
  return dist;
}

export function buildWaterContact(T, root, level) {
  root.updateMatrixWorld(true);
  const meshes = [];
  root.traverseVisible(object => {
    if (!object.isMesh || object.isInstancedMesh || object.userData.flexible ||
        !object.geometry?.attributes.position || Array.isArray(object.material) ||
        object.material?.transparent || object.material?.isShaderMaterial) return;
    if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
    const bounds = object.geometry.boundingBox.clone().applyMatrix4(object.matrixWorld);
    if (bounds.min.y < level+swell && bounds.max.y > level-swell &&
        bounds.min.x < origin[0]+span[0] && bounds.max.x > origin[0] &&
        bounds.min.z < origin[1]+span[1] && bounds.max.z > origin[1]) meshes.push({object,bounds});
  });
  const bytes = new Uint8Array(width * height * 4);
  const reports = [];
  for (const [i,h] of [level-swell,level,level+swell].entries()) {
    const mask = new Uint8Array(width * height);
    reports.push(sliceTriangles(T,meshes,h+1e-5,mask));
    const d = distances(mask);
    for (let j = 0; j < d.length; j++) {
      const v = d[j] / pixelsPerMeter / maxDistance;
      bytes[j*4+i] = Math.round((.5+(mask[j] ? -.5 : .5)*v)*255);
      bytes[j*4+3] = 255;
    }
  }
  const texture = new T.DataTexture(bytes,width,height,T.RGBAFormat);
  texture.minFilter = T.LinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  function sample(x,z) {
    const i = Math.floor((x-origin[0])*pixelsPerMeter);
    const j = Math.floor((z-origin[1])*pixelsPerMeter);
    if (i < 0 || i >= width || j < 0 || j >= height) return [maxDistance,maxDistance,maxDistance];
    return [0,1,2].map(k=>(bytes[4*(j*width+i)+k]/255-.5)*2*maxDistance);
  }
  return {texture,origin,span,sample,swell,receipt:{width,height,bytes:bytes.length,cellM:1/pixelsPerMeter,
    candidateMeshes:meshes.length,slices:reports,bounds:[...origin,...span]}};
}
