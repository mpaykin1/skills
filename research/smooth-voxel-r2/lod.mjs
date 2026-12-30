import * as T from 'three';
import {MeshBVH} from 'three-mesh-bvh';
import {STEP,SIZE} from './terrain.mjs';
import {MeshoptSimplifier} from './vendor/meshopt-simplifier.mjs';
export const profiles=[
 {name:'HQ',fraction:1,error:0,maxDeviation:0},
 {name:'Mid',fraction:.55,error:.06,maxDeviation:.18},
 {name:'Far',fraction:.28,error:.13,maxDeviation:.36}
];
export function edgeBoundary(indices){
 const edges=new Map();
 for(let i=0;i<indices.length;i+=3)for(let j=0;j<3;j++){
  const a=indices[i+j],b=indices[i+(j+1)%3],id=a<b?`${a},${b}`:`${b},${a}`;let e=edges.get(id);
  if(e){e.count++;e.sign+=a<b?1:-1;}else edges.set(id,{count:1,sign:a<b?1:-1,a,b});
 }
 for(const e of edges.values())if(e.count>2||e.count===2&&e.sign!==0)throw Error('non-manifold or inconsistent local topology');
 return [...edges.values()].filter(e=>e.count===1).map(e=>[e.a,e.b]);
}
const directed=edge=>`${edge[0]},${edge[1]}`;
const sameArray=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
export async function ready(){await MeshoptSimplifier.ready;if(!MeshoptSimplifier.supported)throw Error('Meshoptimizer unsupported');}
export function buildLOD(c,level){
 const p=profiles[level];if(!p)throw Error('unknown terrain LOD');
 if(level===0||!c.g.index.count)return {...c,level:0,actualLevel:0,source:c,error:0,edgeCount:edgeBoundary(c.g.index.array).length};
 const sourceIndex=new Uint32Array(c.g.index.array),sourceEdges=edgeBoundary(sourceIndex),lock=new Uint8Array(c.g.attributes.position.count);
 for(const [a,b] of sourceEdges)lock[a]=lock[b]=1;
 const attrib=new Float32Array(lock.length*6),n=c.g.attributes.normal.array,color=c.g.attributes.color.array;
 for(let i=0;i<lock.length;i++){attrib.set(n.subarray(i*3,i*3+3),i*6);attrib.set(color.subarray(i*3,i*3+3),i*6+3);}
 const dst=Math.floor(sourceIndex.length*p.fraction/3)*3;
 const [indices,error]=MeshoptSimplifier.simplifyWithAttributes(sourceIndex,c.g.attributes.position.array,3,attrib,6,[.6,.6,.6,.8,.8,.8],lock,Math.max(3,dst),p.error,['LockBorder','ErrorAbsolute']);
 // Fail closed if a future simplifier version changes a face seam or local topology.
 const outEdges=edgeBoundary(indices);
 if(!sameArray(sourceEdges.map(directed).sort(),outEdges.map(directed).sort()))throw Error('lod boundary changed');
 const used=new Map(),pos=[],norm=[],col=[],global=[],remapped=[];
 for(const id of indices){
  if(!used.has(id)){used.set(id,used.size);pos.push(...c.g.attributes.position.array.subarray(id*3,id*3+3));norm.push(...n.subarray(id*3,id*3+3));col.push(...color.subarray(id*3,id*3+3));global.push(c.global[id]);}
  remapped.push(used.get(id));
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(remapped);
 const pa=g.attributes.position,tempA=new T.Vector3(),tempB=new T.Vector3(),tempC=new T.Vector3();
 for(let i=0;i<remapped.length;i+=3){tempA.fromBufferAttribute(pa,remapped[i]);tempB.fromBufferAttribute(pa,remapped[i+1]);tempC.fromBufferAttribute(pa,remapped[i+2]);if(tempB.sub(tempA).cross(tempC.sub(tempA)).lengthSq()<1e-14){g.dispose();throw Error('lod degenerate triangle');}}
 const bvh=new MeshBVH(g,{indirect:true});
 return {source:c,start:c.start,g,bvh,global,level,actualLevel:indices.length<sourceIndex.length?level:0,error,edgeCount:outEdges.length,used};
}
// Closed barycentric domain (not half-open edge predicate): robust at shared seam vertices.
export function closedTriangleHit(ray,points){
 const [a,b,c]=points,e1=b.clone().sub(a),e2=c.clone().sub(a),p=ray.direction.clone().cross(e2),det=e1.dot(p);
 if(Math.abs(det)<1e-14)return null;const inv=1/det,t=ray.origin.clone().sub(a),u=t.dot(p)*inv,q=t.clone().cross(e1),v=ray.direction.dot(q)*inv,d=e2.dot(q)*inv;
 const eps=1e-8;if(u< -eps||v< -eps||u+v>1+eps||d<0)return null;
 return {distance:d,point:ray.at(d,new T.Vector3()),normal:e1.cross(e2).normalize()};
}
// Explicit active render/collision geometry; no automatic change near moving actors. LOD policy caller owns.
export class TerrainLOD {
 constructor(terrain){this.terrain=terrain;this.bySource=new WeakMap();this.active=new Map();this.seamCache=new WeakMap();this.fallbackQueries=0;this.scratch=new T.Vector3();this.edgeScratch=new T.Vector3();}
 seamData(c){if(this.seamCache.has(c))return this.seamCache.get(c);const p=c.g.attributes.position;
  const edges=edgeBoundary(c.g.index.array).map(([a,b])=>[new T.Vector3().fromBufferAttribute(p,a),new T.Vector3().fromBufferAttribute(p,b)]);
  c.g.computeBoundingBox();const box=c.g.boundingBox.clone().expandByScalar(1e-5);
  const boundaryIds=new Set(edgeBoundary(c.g.index.array).flat()),triangles=[];const idx=c.g.index.array;
  for(let i=0;i<idx.length;i+=3){const ids=[idx[i],idx[i+1],idx[i+2]];if(!ids.some(j=>boundaryIds.has(j)))continue;triangles.push({faceIndex:i/3,ids,points:ids.map(j=>new T.Vector3().fromBufferAttribute(p,j))});}
  const out={edges,box,triangles};this.seamCache.set(c,out);return out;}

 get(c,level){let m=this.bySource.get(c);if(!m){m=new Map();this.bySource.set(c,m);}if(!profiles[level])throw Error('unknown terrain LOD');if(!m.has(level)){try{m.set(level,buildLOD(c,level));}catch(e){m.set(level,{...buildLOD(c,0),requestedLevel:level,fallbackReason:e.message});}}return m.get(level);}
 setLevels(levelFor){const changed=[],nextMap=new Map();
  for(const [key,c] of this.terrain.chunks){const level=levelFor(c.start,key);const next=this.get(c,level);nextMap.set(key,next);if(this.active.get(key)!==next)changed.push(key);}
  this.active=nextMap;return changed;
 }
 // Gameplay callers must pin HQ around all actors/controllers before any LOD swap.
 // Bounds include the same-resolution halo, plus caller-supplied protection radius (world units).
 setProtectedLevels(levelFor,points,radius){
  if(!Array.isArray(points)||!points.length||!Number.isFinite(radius)||radius<=0||points.some(p=>!Array.isArray(p)||p.length!==3||p.some(v=>!Number.isFinite(v))))throw Error('missing/invalid protected actor volume');
  return this.setLevels((start,key)=>{
    const lo=start.map(v=>(v-2)*STEP),hi=start.map(v=>(v+SIZE+2)*STEP);
    const near=points.some(p=>p.reduce((d,v,i)=>d+(v<lo[i]?lo[i]-v:v>hi[i]?v-hi[i]:0)**2,0)<=radius*radius);
    return near?0:levelFor(start,key);
  });
 }
 ray(ray){let best=null;for(const c of this.active.values()){if(!c.bvh)continue;const h=c.bvh.raycastFirst(ray,T.DoubleSide);if(h&&(!best||h.distance<best.distance))best={...h,chunk:c.start};}
  // A ray through a shared edge/vertex can be lost by BVH float box traversal even if
  // the actual triangle predicate hits. Use closed-domain triangle tests on actual seam incident render triangles only.
  for(const c of this.active.values()){if(!c.bvh)continue;
    const seam=this.seamData(c);if(!ray.intersectsBox(seam.box))continue;
    let near=false;for(const [a,b] of seam.edges){ ray.distanceSqToSegment(a,b,this.scratch,this.edgeScratch);const dist=this.scratch.distanceToSquared(this.edgeScratch);if(dist<=1e-10&&(!best||this.scratch.distanceTo(ray.origin)<=best.distance+1e-5)){near=true;break;}}
    if(!near)continue;this.fallbackQueries++;
    for(const tri of seam.triangles){const hit=closedTriangleHit(ray,tri.points);if(hit&&(!best||hit.distance<best.distance)){best={...hit,chunk:c.start,faceIndex:tri.faceIndex,seamFallback:true};this.fallbackHits=(this.fallbackHits||0)+1;}}

  }return best;}
}
