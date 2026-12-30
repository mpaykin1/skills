import {Terrain} from './terrain.mjs';import {TerrainLOD,ready} from './lod.mjs';import * as T from 'three';import {writeFileSync} from 'node:fs';import assert from 'node:assert/strict';await ready();
const t=new Terrain().init(),l=new TerrainLOD(t);const I=new T.Matrix4();
function independent(a,b){
 const na=new T.Vector3().subVectors(a[1],a[0]).cross(new T.Vector3().subVectors(a[2],a[0])).normalize();
 const nb=new T.Vector3().subVectors(b[1],b[0]).cross(new T.Vector3().subVectors(b[2],b[0])).normalize();
 const eps=1e-8,dist=(p,q,n)=>new T.Vector3().subVectors(p,q).dot(n);
 const da=b.map(p=>dist(p,a[0],na)),db=a.map(p=>dist(p,b[0],nb));
 if(da.every(v=>v>eps)||da.every(v=>v< -eps)||db.every(v=>v>eps)||db.every(v=>v< -eps))return false;
 const coplanar=da.every(v=>Math.abs(v)<=eps)&&db.every(v=>Math.abs(v)<=eps);
 if(coplanar){
  const axis=[Math.abs(na.x),Math.abs(na.y),Math.abs(na.z)].indexOf(Math.max(Math.abs(na.x),Math.abs(na.y),Math.abs(na.z))),u=(axis+1)%3,v=(axis+2)%3;
  const orient=(a,b,c)=>(b.getComponent(u)-a.getComponent(u))*(c.getComponent(v)-a.getComponent(v))-(b.getComponent(v)-a.getComponent(v))*(c.getComponent(u)-a.getComponent(u));
  const inside=(p,t)=>{const q=t.map((x,i)=>orient(x,t[(i+1)%3],p));return q.every(x=>x>=-eps)||q.every(x=>x<=eps);};
  if(a.some(p=>inside(p,b))||b.some(p=>inside(p,a)))return true;
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){const p=a[i],q=a[(i+1)%3],r=b[j],s=b[(j+1)%3];
   const x=orient(p,q,r),y=orient(p,q,s),z=orient(r,s,p),w=orient(r,s,q);
   if(x*y< -eps*eps&&z*w< -eps*eps)return true;
  }return false;
 }
 function edgeHits(src,dst,ds){const tri=new T.Triangle(...dst),bary=new T.Vector3();
  for(let i=0;i<3;i++){const j=(i+1)%3,x=ds[i],y=ds[j];if(x>eps&&y>eps||x< -eps&&y< -eps)continue;
    if(Math.abs(x)<=eps&&Math.abs(y)<=eps){for(const p of [src[i],src[j]]){tri.getBarycoord(p,bary);if(Math.min(bary.x,bary.y,bary.z)>=-eps)return true;}continue;}
    const f=x/(x-y);if(f< -eps||f>1+eps)continue;const pt=src[i].clone().lerp(src[j],f);tri.getBarycoord(pt,bary);if(Math.min(bary.x,bary.y,bary.z)>=-eps)return true;
  }return false;
 }
 return edgeHits(a,b,db)||edgeHits(b,a,da);
}
function run(name,levelFn){l.setLevels(levelFn);let pair=0,adjacent=0,nonadjacent=0,exactAABB=0,hit=0,extendedCandidates=0,independentOnly=0;let examples=[];
 const active=[...l.active.values()].filter(c=>c.bvh);const boxes=active.map(c=>{c.g.computeBoundingBox();return c.g.boundingBox;});
 for(let i=0;i<active.length;i++)for(let j=i;j<active.length;j++){
  if(!boxes[i].intersectsBox(boxes[j]))continue;pair++;
  const a=active[i],b=active[j];
  a.bvh.bvhcast(b.bvh,I,{intersectsTriangles:(ta,tb,idxA,idxB)=>{
    if(i===j&&idxA>=idxB)return false;
    const av=[ta.a,ta.b,ta.c],bv=[tb.a,tb.b,tb.c];if(av.some(v=>bv.some(w=>v.distanceToSquared(w)<1e-14))){adjacent++;return false;}
    nonadjacent++;if(!new T.Box3().setFromPoints(av).intersectsBox(new T.Box3().setFromPoints(bv)))return false;exactAABB++;const ex=ta.intersectsTriangle(tb,null,true);if(ex)extendedCandidates++;const ind=independent(av,bv);if(ind&&!ex)independentOnly++;if(ind){hit++;if(examples.length<10)examples.push({a:a.start,b:b.start,idxA,idxB});}return false;
  }});
 }
 return {name,pair,adjacent,nonadjacent,exactAABB,extendedCandidates,independentOnly,hit,examples};}
const mix=s=>Math.abs(Math.floor(s[0]/16)+Math.floor(s[1]/16)*2+Math.floor(s[2]/16)*3)%3;
const tri=pts=>pts.map(p=>new T.Vector3(...p));
const a=tri([[0,0,0],[2,0,0],[0,2,0]]);
const fixtures=[
 [tri([[.5,.5,-1],[.5,.5,1],[1,.5,0]]),true],
 [tri([[.1,.1,0],[.7,.1,0],[.1,.7,0]]),true],
 [tri([[1.9,1.9,0],[3,1.9,0],[1.9,3,0]]),false],
 [tri([[.1,.1,1],[.7,.1,1],[.1,.7,1]]),false]
];for(const [b,expect] of fixtures)assert.equal(independent(a,b),expect);
const rows=[run('HQ',()=>0),run('Mid',()=>1),run('Far',()=>2),run('Mixed',mix),run('Mixed-shifted',s=>(mix(s)+1)%3)];
t.brush([0,10,8],5.5,5);rows.push(run('Edited mixed shifted',s=>(mix(s)+1)%3));
assert(rows.every(r=>r.hit===0));writeFileSync(new URL('./intersection-receipt.json',import.meta.url),JSON.stringify({fixtures:fixtures.length,rows,scope:'actual BVH triangle-pair broadphase then exact per-triangle AABB, independent closed plane/edge/barycentric+coplanar 2D test; ExtendedTriangle candidate disagreements recorded; excludes pairs sharing a geometric vertex; does not prove adjacent folding'},null,2)+'\n');
console.log(rows);
