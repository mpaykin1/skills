// Connected triangle components and exact static concave colliders. Coordinates are local.
export function meshComponents(THREE, geometry, epsilon=1e-6){
 if(!(epsilon>0)) throw Error('Invalid tolerance');
 const p=geometry.getAttribute('position'), idx=geometry.index, n=idx?idx.count:p.count;
 if(n%3) throw Error('Expected triangles');
 const vertices=[], keys=new Map(), faces=[], edges=new Map();
 function vertex(i){const v=[p.getX(i),p.getY(i),p.getZ(i)];if(!v.every(Number.isFinite))throw Error('Invalid vertex');const k=v.map(x=>Math.round(x/epsilon)).join(',');if(!keys.has(k)){keys.set(k,vertices.length);vertices.push(v);}return keys.get(k);}
 for(let i=0;i<n;i+=3){const f=[0,1,2].map(j=>vertex(idx?idx.getX(i+j):i+j));if(new Set(f).size!==3)continue;const id=faces.length;faces.push(f);for(let j=0;j<3;j++){const k=[f[j],f[(j+1)%3]].sort((a,b)=>a-b).join(',');if(!edges.has(k))edges.set(k,[]);edges.get(k).push(id);}}
 const adj=faces.map(()=>[]);for(const ids of edges.values())for(let j=1;j<ids.length;j++){adj[ids[0]].push(ids[j]);adj[ids[j]].push(ids[0]);}
 const seen=new Set(),out=[];for(let i=0;i<faces.length;i++){if(seen.has(i))continue;const queue=[i], pos=[], indices=[], map=new Map();seen.add(i);for(let j=0;j<queue.length;j++){const t=queue[j];for(const v of faces[t]){if(!map.has(v)){map.set(v,map.size);pos.push(...vertices[v]);}indices.push(map.get(v));}for(const k of adj[t])if(!seen.has(k)){seen.add(k);queue.push(k);}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();out.push(g);}return out;
}
export function fragmentCollider(RAPIER,geometry,{dynamic=false}={}){
 const p=geometry.getAttribute('position'), v=new Float32Array(p.count*3);for(let i=0;i<p.count;i++)v.set([p.getX(i),p.getY(i),p.getZ(i)],i*3);
 const indices=geometry.index?Uint32Array.from(geometry.index.array):Uint32Array.from({length:p.count},(_,i)=>i);
 const d=dynamic?RAPIER.ColliderDesc.convexHull(v):RAPIER.ColliderDesc.trimesh(v,indices);if(!d)throw Error('Cannot construct collider');return d;
}
