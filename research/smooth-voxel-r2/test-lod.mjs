import {Terrain,STEP} from './terrain.mjs';import {ready,TerrainLOD,profiles,edgeBoundary} from './lod.mjs';import * as T from 'three';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {writeFileSync} from 'node:fs';
await ready();let checks=0;
const check=(a,m)=>{checks++;assert.ok(a,m);};
const key=p=>p.map(x=>Math.round(x*1e8)).join(',');
const hash=c=>{const h=createHash('sha256');for(const a of [c.g.attributes.position.array,c.g.attributes.normal.array,c.g.attributes.color.array,c.g.index.array])h.update(Buffer.from(a.buffer));return h.digest('hex')};
const terrain=new Terrain().init(), lod=new TerrainLOD(terrain);const original=new Map([...terrain.chunks].map(([k,c])=>[k,hash(c)]));
const point=new T.Vector3(),triA=new T.Vector3(),triB=new T.Vector3(),triC=new T.Vector3(),tmp=new T.Vector3(),centroid=new T.Vector3();
const bary=[[1,0,0],[0,1,0],[0,0,1],[.5,.5,0],[0,.5,.5],[.5,0,.5],[1/3,1/3,1/3]];
let sampleCount=0;
function directedError(a,b){if(!a.g.index.count)return 0;let max=0;
 const p=a.g.attributes.position,idx=a.g.index.array,target={point:new T.Vector3(),distance:Infinity,faceIndex:-1};
 for(let i=0;i<idx.length;i+=3){
  triA.fromBufferAttribute(p,idx[i]);triB.fromBufferAttribute(p,idx[i+1]);triC.fromBufferAttribute(p,idx[i+2]);
  for(const w of bary){point.set(0,0,0).addScaledVector(triA,w[0]).addScaledVector(triB,w[1]).addScaledVector(triC,w[2]);const hit=b.bvh.closestPointToPoint(point,target);check(hit&&Number.isFinite(hit.distance),'bidirectional actual BVH sample');max=Math.max(max,hit.distance);sampleCount++;}
 }return max;
}
function audit(levelFn,label,geomErrors=false){
 lod.setLevels(levelFn);const edges=new Map(),vertices=new Map();let triangles=0,nDeg=0,maxError=0,maxOut=0,sourceVertices=0,activeVertices=0,localLevels=[0,0,0],seamVertices=0,maxIn=0,seamMax=[0,0,0],seamNonidentical=[0,0,0];
 for(const [k,c] of lod.active){
  const src=terrain.chunks.get(k),p=c.g.attributes.position,n=c.g.attributes.normal,col=c.g.attributes.color;
  check(c.source===src&&!c.fallbackReason,'actual source object preserved and no topology fallback needed');sourceVertices+=src.g.attributes.position.count;activeVertices+=p.count;localLevels[c.actualLevel]++;triangles+=c.g.index.count/3;maxError=Math.max(maxError,c.error);
  const srcIndex=new Map(src.global.map((v,i)=>[key(v),i]));let keys=c.global.map((v,i)=>{const sk=key(v),j=srcIndex.get(sk);check(j!==undefined,'LOD position exists in exact source');for(const [a,b] of [[p,src.g.attributes.position],[n,src.g.attributes.normal],[col,src.g.attributes.color]])for(let ii=0;ii<3;ii++)check(a.array[i*3+ii]===b.array[j*3+ii],'LOD position, normal and color byte-identical');
    const old=vertices.get(sk);if(old){check(old.pos.every((v,l)=>Math.abs(v-p.array[i*3+l])<1e-7)&&old.normal.every((v,l)=>Math.abs(v-n.array[i*3+l])<1e-6)&&old.color.every((v,l)=>Math.abs(v-col.array[i*3+l])<1e-7),'mixed seam position normal color exact tolerance');for(let aj=0;aj<3;aj++){const prev=[old.pos,old.normal,old.color][aj],cur=[p,n,col][aj].array;for(let j=0;j<3;j++){const d=Math.abs(prev[j]-cur[i*3+j]);seamMax[aj]=Math.max(seamMax[aj],d);if(d!==0)seamNonidentical[aj]++;}}old.chunks.add(k);}else vertices.set(sk,{pos:[...p.array.slice(i*3,i*3+3)],normal:[...n.array.slice(i*3,i*3+3)],color:[...col.array.slice(i*3,i*3+3)],chunks:new Set([k])});return sk;});
  const idx=c.g.index.array;
  const border=c=>edgeBoundary(c.g.index.array).map(([a,b])=>key(c.global[a])+'|'+key(c.global[b])).sort();
  check(JSON.stringify(border(c))===JSON.stringify(border(src)),'exact geometric border directed edges');
  for(let i=0;i<idx.length;i+=3){const ids=[idx[i],idx[i+1],idx[i+2]];triA.fromBufferAttribute(p,ids[0]);triB.fromBufferAttribute(p,ids[1]);triC.fromBufferAttribute(p,ids[2]);if(tmp.copy(triB).sub(triA).cross(centroid.copy(triC).sub(triA)).lengthSq()<1e-14)nDeg++;
   for(let j=0;j<3;j++){const a=keys[ids[j]],b=keys[ids[(j+1)%3]],ek=[a,b].sort().join('|');let e=edges.get(ek)||[0,0];e[0]++;e[1]+=a<b?1:-1;edges.set(ek,e);}}
  if(geomErrors&&c.actualLevel>0){const a=directedError(src,c),b=directedError(c,src);maxOut=Math.max(maxOut,a);maxIn=Math.max(maxIn,b);check(Math.max(a,b)<=profiles[c.level].maxDeviation,'sampled geometric error bound');}
 }
 const badEdges=[...edges.values()].filter(e=>e[0]!==2||e[1]!==0).length;
 check(badEdges===0,'mixed-resolution manifold, no unmatched edge');check(nDeg===0,'no degenerate triangle');seamVertices=[...vertices.values()].filter(v=>v.chunks.size>1).length;
 const result={label,triangles,activeVertices,sourceVertices,localLevels,seamVertices,seamMax,seamNonidentical,badEdges,nDeg,maxReportedWasmError:maxError,maxSampleHQtoLOD:maxOut,maxSampleLODtoHQ:maxIn};console.log(result);return result;
}
const baseline=audit(()=>0,'all HQ',false),mid=audit(()=>1,'all Mid',true),far=audit(()=>2,'all Far',true);
const mix=s=>Math.abs(Math.floor(s[0]/16)+Math.floor(s[1]/16)*2+Math.floor(s[2]/16)*3)%3;
const m1=audit(mix,'mixed 0/1/2',false),m2=audit(s=>(mix(s)+1)%3,'mixed shifted',false);
let rayCount=0,maxColliderError=0,maxHQrayError=0,missDifferences=0,seamRayCount=0,maxSeamError=0,strictSeamDisagreements=0;
function collision(){
 const rc=new T.Raycaster(),mesh=new T.Mesh(undefined,new T.MeshBasicMaterial({side:T.DoubleSide})),ray=new T.Ray();
 const rays=[];for(let z=-15;z<=15;z+=2.5)for(let x=-16;x<=16;x+=2.5)rays.push([[x,18,z],[0,-1,0]]);
 for(let z=-18;z<=18;z+=3)for(let y=-3;y<8;y+=1.8)rays.push([[-25,y,z],[1,0,0]]);
 // Exact seams: launch along averaged original vertex normals from shared vertices.
 const all=new Map();for(const c of terrain.chunks.values())for(let i=0;i<c.global.length;i++){let k=key(c.global[i]);if(all.has(k)){all.get(k).count++;}else all.set(k,{c,i,count:1});}
 let count=0;for(const v of all.values()){if(v.count<2||count%11!==0){if(v.count>=2)count++;continue;}count++;let p=new T.Vector3().fromBufferAttribute(v.c.g.attributes.position,v.i),n=new T.Vector3().fromBufferAttribute(v.c.g.attributes.normal,v.i);rays.push([p.clone().addScaledVector(n,.7).toArray(),n.clone().negate().toArray(),true]);
 let tangent=new T.Vector3(1,0,0).cross(n).normalize();if(tangent.lengthSq()<.1)tangent.set(0,1,0).cross(n).normalize();
 for(const e of [-1e-7,1e-7])rays.push([p.clone().addScaledVector(n,.7).addScaledVector(tangent,e).toArray(),n.clone().negate().toArray(),true]);}
 // Distinct directed boundary edge midpoints: exact and two submicrometre sides.
 const seen=new Set();let ec=0;for(const c of terrain.chunks.values())for(const [a,b] of edgeBoundary(c.g.index.array)){
  const ek=[key(c.global[a]),key(c.global[b])].sort().join('|');if(seen.has(ek))continue;seen.add(ek);if(ec++%13!==0)continue;
  const pa=new T.Vector3().fromBufferAttribute(c.g.attributes.position,a),pb=new T.Vector3().fromBufferAttribute(c.g.attributes.position,b),p=pa.clone().add(pb).multiplyScalar(.5);
  const n=new T.Vector3().fromBufferAttribute(c.g.attributes.normal,a).add(new T.Vector3().fromBufferAttribute(c.g.attributes.normal,b)).normalize(),d=n.clone().negate();
  const across=pb.sub(pa).normalize().cross(n).normalize();
  for(const e of [-1e-7,0,1e-7])rays.push([p.clone().addScaledVector(n,.7).addScaledVector(across,e).toArray(),d.toArray(),true]);
 }
 for(const [o,d,isSeam] of rays){ray.origin.fromArray(o);ray.direction.fromArray(d);rc.ray.copy(ray);
  const bh=lod.ray(ray),hq=terrain.ray(ray);let closest=null;for(const c of lod.active.values()){if(!c.bvh)continue;mesh.geometry=c.g;for(const h of rc.intersectObject(mesh,false))if(!closest||h.distance<closest.distance)closest=h;}
  if(isSeam){seamRayCount++;let exact=null;const plane=new T.Plane(),tri=new T.Triangle(),pt=new T.Vector3(),bary=new T.Vector3();
 for(const c of lod.active.values()){if(!c.bvh)continue;const pos=c.g.attributes.position,idx=c.g.index.array;for(let i=0;i<idx.length;i+=3){
 tri.a.fromBufferAttribute(pos,idx[i]);tri.b.fromBufferAttribute(pos,idx[i+1]);tri.c.fromBufferAttribute(pos,idx[i+2]);plane.setFromCoplanarPoints(tri.a,tri.b,tri.c);const h=ray.intersectPlane(plane,pt);if(!h)continue;tri.getBarycoord(h,bary);if(Math.min(bary.x,bary.y,bary.z)<-1e-8)continue;const dist=h.distanceTo(ray.origin);if(!exact||dist<exact.distance)exact={distance:dist};}}
 if(Boolean(closest)!==Boolean(exact)||(closest&&exact&&Math.abs(closest.distance-exact.distance)>1e-5))strictSeamDisagreements++;
 closest=exact;if(bh&&closest)maxSeamError=Math.max(maxSeamError,Math.abs(bh.distance-closest.distance));
 }
 check(Boolean(bh)===Boolean(closest),'active LOD collider vs actual render triangle hit');if(bh){let er=Math.abs(bh.distance-closest.distance);maxColliderError=Math.max(maxColliderError,er);if(er>=1e-5)console.log('ray mismatch',{o,d,er,bh:bh.distance,render:closest.distance,bc:bh.chunk});check(er<1e-5,'active LOD collider vs actual geometry distance');}if(bh&&hq)maxHQrayError=Math.max(maxHQrayError,Math.abs(bh.distance-hq.distance));else if(Boolean(bh)!==Boolean(hq))missDifferences++;rayCount++;
 }
}
collision();const oldActive=new Map(lod.active),oldHash=new Map([...lod.active].map(([k,c])=>[k,hash(c)]));
const dirty=terrain.brush([0,10,8],5.5,5);const e1=audit(s=>(mix(s)+1)%3,'edited mixed',true);let kept=0;
for(const [k,c] of lod.active){if(!dirty.includes(k)){check(c===oldActive.get(k)&&hash(c)===oldHash.get(k),'unaffected source and active LOD object identical');kept++;}}
collision();terrain.undo();const e2=audit(s=>(mix(s)+1)%3,'undo mixed',false);for(const [k,c] of lod.active)check(hash(c)===oldHash.get(k),'exact mixed LOD undo bytes');for(const [k,c] of terrain.chunks)check(hash(c)===original.get(k),'R1 immutable geometry exact after undo');collision();
const preserve=lod.active;assert.throws(()=>lod.setLevels(()=>7));check(lod.active===preserve,'invalid level transaction exact');
assert.throws(()=>lod.setProtectedLevels(()=>2,[],1));check(lod.active===preserve,'empty protected actor list rejected');
const actor=[-.25,3,5],guard=2.4;lod.setProtectedLevels(()=>2,[actor],guard);let protectedHQ=0,farAllowed=0;
for(const [k,c] of lod.active){const lo=c.start.map(v=>(v-2)*STEP),hi=c.start.map(v=>(v+16+2)*STEP);const near=actor.reduce((n,v,i)=>n+(v<lo[i]?lo[i]-v:v>hi[i]?v-hi[i]:0)**2,0)<=guard**2;
 if(near){check(c.level===0&&c.g===terrain.chunks.get(k).g,'protected actor volume pinned exact HQ geometry');protectedHQ++;}else if(c.actualLevel===2)farAllowed++;}
check(protectedHQ>0&&farAllowed>0,'HQ actor protection permits far reduction');

check(mid.triangles<baseline.triangles*.60&&far.triangles<baseline.triangles*.34,'actual triangle reduction');
const result={checks,sampleCount,rayCount,maxColliderError,maxHQrayError,missDifferences,seamRayCount,maxSeamError,strictSeamDisagreements,seamFallbackQueries:lod.fallbackQueries,seamFallbackHits:lod.fallbackHits,dirty:dirty.length,kept,protectedHQ,farAllowed,profiles,baseline,mid,far,m1,m2,e1,e2,note:'Mixed triangle resolution, not adaptive signed voxel sampling. HQ ray change is expected from approximation and is not used as an exact detector; active collider always matches its exact active triangle set. Sampled deviations not mathematically exhaustive Hausdorff bounds.'};
writeFileSync(new URL('./cpu-receipt.json',import.meta.url),JSON.stringify(result,null,2)+'\n');console.log(result);
