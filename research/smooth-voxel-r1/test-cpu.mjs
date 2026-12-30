import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFileSync,readFileSync} from 'node:fs';
import * as T from 'three';
import {Terrain,MIN,MAX,SIZE,STEP} from './terrain.mjs';
import upstream from './vendor/surfacenets.cjs';
let checks=0;
const check=(x,m)=>{checks++;assert.ok(x,m)};
const hash=c=>{const h=createHash('sha256');for(const a of [c.g.attributes.position.array,c.g.attributes.normal.array,c.g.attributes.color.array,c.g.index.array])h.update(Buffer.from(a.buffer));return h.digest('hex')};
const pointKey=p=>p.map(v=>Math.round(v*1e8)).join(',');
const triKey=ps=>{const k=ps.map(pointKey);let m=k.indexOf([...k].sort()[0]);return [k[m],k[(m+1)%3],k[(m+2)%3]].join('|');};
function audit(t){
  const full=upstream.surfaceNets(MAX.map((v,i)=>v-MIN[i]+1),t.sample.bind(t),[MIN,MAX.map(x=>x+1)]);
  const expected=full.cells.map(tr=>triKey(tr.map(i=>full.positions[i]))).sort(), found=[];
  const vertices=new Map(),edges=new Map();let deg=0,normalDisagree=0,winding=0,opposite=0,nonpositiveDensityDirection=0,minDensityDirection=Infinity;
  for(const [key,c] of t.chunks){
    const g=c.g;check(g.attributes.position.count===g.attributes.normal.count&&g.attributes.color.count===g.attributes.position.count,'attributes');
    const keys=c.global.map((p,i)=>{const k=pointKey(p),n=new T.Vector3().fromBufferAttribute(g.attributes.normal,i),v=g.attributes.position.array.slice(i*3,i*3+3),col=g.attributes.color.array.slice(i*3,i*3+3);
      check(Math.abs(n.length()-1)<1e-5,'unit normal');
      if(vertices.has(k)){const a=vertices.get(k);if(a.n.distanceTo(n)>1e-6||v.some((x,j)=>Math.abs(x-a.v[j])>1e-7)||col.some((x,j)=>Math.abs(x-a.col[j])>1e-7))normalDisagree++;a.chunks.add(key);}
      else vertices.set(k,{n,v,col,chunks:new Set([key])});
      return k});
    const p=g.attributes.position;
    for(let i=0;i<g.index.count;i+=3){
      const idx=[0,1,2].map(j=>g.index.array[i+j]),ps=idx.map(j=>c.global[j]);found.push(triKey(ps));
      const ks=idx.map(j=>keys[j]);for(let j=0;j<3;j++){const a=ks[j],b=ks[(j+1)%3],k=[a,b].sort().join('|');const e=edges.get(k)||[0,0];e[0]++;e[1]+=a<b?1:-1;edges.set(k,e);}
      const a=new T.Vector3().fromBufferAttribute(p,idx[0]),b=new T.Vector3().fromBufferAttribute(p,idx[1]),d=new T.Vector3().fromBufferAttribute(p,idx[2]);
      const ctr=a.clone().add(b).add(d).multiplyScalar(1/3);const n=b.sub(a).cross(d.sub(a));const unit=n.clone().normalize();const delta=t.value(...ctr.clone().addScaledVector(unit,.05).multiplyScalar(1/STEP).toArray())-t.value(...ctr.clone().addScaledVector(unit,-.05).multiplyScalar(1/STEP).toArray());minDensityDirection=Math.min(minDensityDirection,delta);if(delta<=0)nonpositiveDensityDirection++;if(n.lengthSq()<1e-14)deg++;
      const grad=idx.map(j=>new T.Vector3().fromBufferAttribute(g.attributes.normal,j)).reduce((a,b)=>a.add(b),new T.Vector3()).normalize();
      if(n.dot(grad)>0)winding++;else opposite++;
    }
  }
  found.sort();check(found.length===expected.length,'global triangle count');
  check(found.every((v,i)=>v===expected[i]),'exact oriented triangle set vs authoritative upstream global volume');
  check(new Set(found).size===found.length,'no duplicated faces');
  check(normalDisagree===0,'same-resolution seam shared pos normal material');
  check(deg===0,'degenerate triangles');check(nonpositiveDensityDirection===0,'oriented geometric normals all increase density near centroid');
  const badEdges=[...edges.values()].filter(e=>e[0]!==2||e[1]!==0).length;
  check(badEdges===0,'closed manifold edge paired');
  return {triangles:found.length,uniqueVertices:vertices.size,sharedChunkVertices:[...vertices.values()].filter(x=>x.chunks.size>1).length,badEdges,normalDisagree,deg,winding,opposite,minDensityDirection,nonpositiveDensityDirection};
}
const t=new Terrain().init(), before=audit(t), old=new Map([...t.chunks].map(([k,c])=>[k,{c,hash:hash(c)}]));
let nrays=0,maxError=0;
function rays(terrain){
  const ray=new T.Ray(),mesh=new T.Mesh(undefined,new T.MeshBasicMaterial({side:T.DoubleSide})),rc=new T.Raycaster();
  const list=[];for(let z=-15;z<=15;z+=2.5)for(let x=-16;x<=16;x+=2.5)list.push([[x,18,z],[0,-1,0]]);
  for(let z=-18;z<=18;z+=3)for(let y=-3;y<8;y+=1.8)list.push([[-25,y,z],[1,0,0]]);
  list.push([[-3.8,.75,-22],[0,0,1]], [[-3.8,4,-22],[0,0,1]], [[0,-.1,-22],[0,0,1]]);
  for(const [o,d] of list){ray.origin.fromArray(o);ray.direction.fromArray(d);rc.ray.copy(ray);
    const bh=terrain.ray(ray);let closest=null;
    for(const c of terrain.chunks.values()){if(!c.bvh)continue;mesh.geometry=c.g;for(const h of rc.intersectObject(mesh,false))if(!closest||h.distance<closest.distance)closest=h;}
    check(Boolean(bh)===Boolean(closest),'collider/actual render ray agreement');
    if(bh){maxError=Math.max(maxError,Math.abs(bh.distance-closest.distance));check(Math.abs(bh.distance-closest.distance)<1e-5,'actual render and same-geometry BVH distance');}
    nrays++;
  }
}
rays(t);
const roof=t.ray(new T.Ray(new T.Vector3(-3.8,16,-6),new T.Vector3(0,-1,0)));check(roof&&roof.point.y>2,'cave has roof');
const caveAir=t.sample(-6,1,-10);check(caveAir>0&&t.sample(-6,5,-10)<0&&t.sample(-6,-5,-10)<0,'air cave between solid roof and floor');
const changed=t.brush([0,10,8],5.5,5), changedAudit=audit(t);let preserved=0,changedBytes=0;
for(const [k,c] of t.chunks){const prev=old.get(k);if(!changed.includes(k)){check(c===prev.c&&hash(c)===prev.hash,'untouched chunk object and bytes');preserved++;}else if(hash(c)!==prev.hash)changedBytes++;}
check(changedBytes>0&&preserved>0,'actual local edit');rays(t);
const undo=t.undo();check(undo.length===changed.length,'same undo footprint');for(const [k,c] of t.chunks)check(hash(c)===old.get(k).hash,'exact byte undo restoration');rays(t);
let rejections=0;for(const args of [[[40,0,0],2,4],[[0,0,0],0,1],[[0,0,0],5,Infinity],[[0,0,0],13,1],[[7,8,-7],5.5,7]]){assert.throws(()=>t.brush(...args));rejections++;}
for(const [k,c] of t.chunks)check(hash(c)===old.get(k).hash,'rejected edit leaves chunks exact');check(t.edits.length===0,'rejected edit leaves transaction state');
const receipt={checks,rejections,baseline:before,edit:changedAudit,chunkCount:t.chunks.size,dirtyRebuilt:changed.length,actuallyByteChanged:changedBytes,nonDirtyPreserved:preserved,actualRayComparisons:nrays,maxCollisionDistanceError:maxError,undoExactAllChunks:true,three:T.REVISION,isosurfaceCommit:'22eba3c8c646a478a79a3871223bab0608fb1c04',note:'Original authored sample; same-resolution only, no gameplay device FPS; collider BVH references exact render mesh.'};writeFileSync(new URL('./cpu-receipt.json',import.meta.url),JSON.stringify(receipt,null,2)+'\n');console.log(receipt);
