// A watertight scanline section of each source solid. The source mesh is read only.
const span = [60,98];
const origin = [-30,-77];
const pixelsPerMeter = 12;
const width = span[0] * pixelsPerMeter;
const height = span[1] * pixelsPerMeter;
const swell = .018;
const maxDistance = 2;

// Split a horizontal world-metre cut into true oriented closed section components.
// Independent solid lobes use a nonzero winding union. The opposite contour of a real
// enclosed bore subtracts area. Two unrelated open sheets can never form a dry strip.
function sliceTriangles(T, meshes, y, raster) {
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),n=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3();
  let segments=0,openRows=0,closedContours=0,rejectedSegments=0,cancelledSegments=0;
  const owners=[],epsilon=.00001,eps2=epsilon*epsilon;
  for(const {object,bounds} of meshes){
    if(bounds.min.y>=y||bounds.max.y<=y)continue;
    const geometry=object.geometry,position=geometry.attributes.position,index=geometry.index,count=index?.count??position.count;
    const nodes=[],bins=new Map(),edges=[],byDirection=new Map();
    function endpoint(p){
      const i=Math.floor(p[0]/epsilon),j=Math.floor(p[1]/epsilon);
      for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(let id of bins.get((i+dx)+':'+(j+dz))||[]){
        const q=nodes[id].p;if((p[0]-q[0])**2+(p[1]-q[1])**2<=eps2)return id;
      }
      const id=nodes.length,k=i+':'+j;nodes.push({p,edges:[],degree:0});const list=bins.get(k)||[];list.push(id);bins.set(k,list);return id;
    }
    function cut(p,q){
      if((p.y>y)===(q.y>y))return null;
      const t=(y-p.y)/(q.y-p.y);return [p.x+(q.x-p.x)*t,p.z+(q.z-p.z)*t];
    }
    for(let i=0;i<count;i+=3){
      a.fromBufferAttribute(position,index?index.getX(i):i).applyMatrix4(object.matrixWorld);
      b.fromBufferAttribute(position,index?index.getX(i+1):i+1).applyMatrix4(object.matrixWorld);
      c.fromBufferAttribute(position,index?index.getX(i+2):i+2).applyMatrix4(object.matrixWorld);
      if(Math.min(a.y,b.y,c.y)>=y||Math.max(a.y,b.y,c.y)<=y)continue;
      const pair=[cut(a,b),cut(b,c),cut(c,a)].filter(Boolean);if(pair.length!==2)continue;
      // Tangent n x +Y, from actual world-space triangle winding.
      n.crossVectors(u.subVectors(b,a),v.subVectors(c,a));
      if((pair[1][0]-pair[0][0])*(-n.z)+(pair[1][1]-pair[0][1])*n.x<0)pair.reverse();
      const e0=endpoint(pair[0]),e1=endpoint(pair[1]);if(e0===e1)continue;
      const key=e0+':'+e1,reverse=e1+':'+e0;
      if(byDirection.has(key)){cancelledSegments++;continue;}
      // Intersections at coincident back-to-back cap seams cancel as an internal boundary.
      if(byDirection.has(reverse)){edges[byDirection.get(reverse)].live=false;byDirection.delete(reverse);cancelledSegments+=2;continue;}
      const id=edges.length;byDirection.set(key,id);edges.push({a:e0,b:e1,live:true});nodes[e0].edges.push(id);nodes[e1].edges.push(id);
    }
    for(const e of edges)if(e.live){nodes[e.a].degree++;nodes[e.b].degree++;}
    const rejected=[],leaf=[];for(let i=0;i<nodes.length;i++)if(nodes[i].degree===1)leaf.push(i);
    // Peel open branches without throwing away a valid loop to which an open sheet happens to attach.
    for(let i=0;i<leaf.length;i++){
      const q=nodes[leaf[i]];if(q.degree!==1)continue;
      const id=q.edges.find(k=>edges[k].live);if(id===undefined)continue;
      const e=edges[id];e.live=false;rejected.push(id);
      for(const k of [e.a,e.b])if(--nodes[k].degree===1)leaf.push(k);
    }
    const seen=new Set(),rows=new Map(),badRows=new Set();
    function intersectRows(e,fn){
      let [x0,z0]=nodes[e.a].p,[x1,z1]=nodes[e.b].p;const direction=z1>z0?1:-1;
      if(z0>z1)[x0,z0,x1,z1]=[x1,z1,x0,z0];if(z1-z0<1e-8)return;
      const from=Math.max(0,Math.ceil((z0-origin[1])*pixelsPerMeter-.5)),to=Math.min(height,Math.ceil((z1-origin[1])*pixelsPerMeter-.5));
      for(let j=from;j<to;j++){const z=origin[1]+(j+.5)/pixelsPerMeter;fn(j,x0+(x1-x0)*(z-z0)/(z1-z0),direction);}
    }
    for(let id=0;id<edges.length;id++){
      if(!edges[id].live||seen.has(id))continue;
      const pool=[id],balance=new Map();seen.add(id);
      for(let j=0;j<pool.length;j++){
        const e=edges[pool[j]];balance.set(e.a,(balance.get(e.a)||0)+1);balance.set(e.b,(balance.get(e.b)||0)-1);
        for(const k of [e.a,e.b])for(const next of nodes[k].edges)
          if(edges[next].live&&!seen.has(next)){seen.add(next);pool.push(next);}
      }
      if([...balance.values()].some(k=>k!==0)){rejected.push(...pool);continue;}
      closedContours++;
      for(const k of pool){const e=edges[k];if(Math.abs(nodes[e.a].p[1]-nodes[e.b].p[1])>=1e-8)segments++;
        intersectRows(e,(j,x,d)=>{const q=rows.get(j)||[];q.push([x,d]);rows.set(j,q);});}
    }
    for(const id of rejected)intersectRows(edges[id],j=>badRows.add(j));
    rejectedSegments+=rejected.length;openRows+=badRows.size;
    let covered=0;
    for(const [j,events]of rows){
      events.sort((p,q)=>p[0]-q[0]);let winding=0;
      for(let i=0;i<events.length-1;i++){
        winding+=events[i][1];if(!winding)continue;
        const first=Math.max(0,Math.ceil((events[i][0]-origin[0])*pixelsPerMeter-.5)),end=Math.min(width,Math.ceil((events[i+1][0]-origin[0])*pixelsPerMeter-.5));
        if(end>first){raster.fill(1,j*width+first,j*width+end);covered+=end-first;}
      }
    }
    if(covered)owners.push({name:object.name||object.parent?.name,owner:object.parent?.name||object.name,covered});
  }
  return {level:y,segments,openRows,closedContours,rejectedSegments,cancelledSegments,owners,occupied:raster.reduce((sum,value)=>sum+value,0)};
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
