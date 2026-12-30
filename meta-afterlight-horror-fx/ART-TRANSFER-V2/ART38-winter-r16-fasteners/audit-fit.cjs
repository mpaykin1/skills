const fs=require('fs'),zlib=require('zlib'),T=require('/tmp/a02-r19-boot/runtime/node_modules/three/build/three.cjs'),assert=require('node:assert/strict'),crypto=require('crypto');
const srcP='/workspace/scratch/c1b46f14ca9b/infinite-winter-lab-20261229/source/Winter-Noir-World-R3.html';
const {readSource,collect}=require('/tmp/infinite-winter/source-catalog.cjs'),src=readSource(srcP),protos=collect(src).filter(p=>p.kind==='lamp');
const pack=JSON.parse(fs.readFileSync('source-pack.json')),extra=JSON.parse(fs.readFileSync('fastener-pack.json')),r=JSON.parse(fs.readFileSync('fastener-receipt-initial.json')),meta=JSON.parse(fs.readFileSync('/tmp/infinite-winter/owner-cage-receipt.json'));
const vec=a=>new T.Vector3(...a);
function unpack(p){let r=zlib.inflateSync(Buffer.from(p.blob,'base64'));return {V:new Float32Array(r.buffer,r.byteOffset,p.verticesBytes/4),I:new Uint16Array(r.buffer,r.byteOffset+p.verticesBytes,p.indicesBytes/2)};}
function tri(a,begin=0,count=a.I.length,sign=1){let out=[];for(let i=begin;i<begin+count;i+=3){let v=[0,1,2].map(j=>{let p=vec([...a.V.slice(a.I[i+j]*7,a.I[i+j]*7+3)]);p.x*=sign;p.z*=sign;return p;});out.push({v,b:new T.Box3().setFromPoints(v)});}return out;}
function independent(a,b){
 const na=new T.Vector3().subVectors(a[1],a[0]).cross(new T.Vector3().subVectors(a[2],a[0])).normalize(),nb=new T.Vector3().subVectors(b[1],b[0]).cross(new T.Vector3().subVectors(b[2],b[0])).normalize();
 const eps=1e-8,dist=(p,q,n)=>new T.Vector3().subVectors(p,q).dot(n),da=b.map(p=>dist(p,a[0],na)),db=a.map(p=>dist(p,b[0],nb));
 if(da.every(v=>v>eps)||da.every(v=>v< -eps)||db.every(v=>v>eps)||db.every(v=>v< -eps))return false;
 const coplanar=da.every(v=>Math.abs(v)<=eps)&&db.every(v=>Math.abs(v)<=eps);
 if(coplanar){const axis=[Math.abs(na.x),Math.abs(na.y),Math.abs(na.z)].indexOf(Math.max(Math.abs(na.x),Math.abs(na.y),Math.abs(na.z))),u=(axis+1)%3,v=(axis+2)%3;
 const orient=(a,b,c)=>(b.getComponent(u)-a.getComponent(u))*(c.getComponent(v)-a.getComponent(v))-(b.getComponent(v)-a.getComponent(v))*(c.getComponent(u)-a.getComponent(u));
 const inside=(p,t)=>{const q=t.map((x,i)=>orient(x,t[(i+1)%3],p));return q.every(x=>x>=-eps)||q.every(x=>x<=eps);};
 if(a.some(p=>inside(p,b))||b.some(p=>inside(p,a)))return true;for(let i=0;i<3;i++)for(let j=0;j<3;j++){const p=a[i],q=a[(i+1)%3],r=b[j],s=b[(j+1)%3],x=orient(p,q,r),y=orient(p,q,s),z=orient(r,s,p),w=orient(r,s,q);if(x*y< -eps*eps&&z*w< -eps*eps)return true;}return false;}
 function edgeHits(src,dst,ds){const tri=new T.Triangle(...dst),bary=new T.Vector3();for(let i=0;i<3;i++){let j=(i+1)%3,x=ds[i],y=ds[j];if(x>eps&&y>eps||x< -eps&&y< -eps)continue;
 if(Math.abs(x)<=eps&&Math.abs(y)<=eps){for(const p of [src[i],src[j]]){tri.getBarycoord(p,bary);if(Math.min(bary.x,bary.y,bary.z)>=-eps)return true;}continue;}
 const f=x/(x-y);if(f< -eps||f>1+eps)continue;const pt=src[i].clone().lerp(src[j],f);tri.getBarycoord(pt,bary);if(Math.min(bary.x,bary.y,bary.z)>=-eps)return true;}return false;}
 return edgeHits(a,b,db)||edgeHits(b,a,da);
}
function hits(a,b){let tested=0,hits=0;for(const t of a)for(const u of b)if(t.b.clone().expandByScalar(1e-8).intersectsBox(u.b)){tested++;if(independent(t.v,u.v))hits++;}return {tested,hits};}
const audit=[];
for(const f of r.families){
 const p=pack.find(x=>x.id===f.id),m=meta.models.find(x=>x.id===f.id),a=unpack(p),n=unpack(extra.find(x=>x.id===f.id));
 const allNew=f.seats.flatMap((s,k)=>s.parts.map(x=>({seat:k,name:x.name,t:tri(n,x.begin,x.count),audit:x.audit})));
 const oldParts=m.ranges.map(x=>({part:x.part,t:tri(a,x.begin+(x.stream==='glass'?p.opaqueIndices:0),x.count)}));
 let intended=[],unexpected=[],pairs=0;
 for(const x of allNew){assert(x.audit.badEdges===0&&x.audit.degenerate===0&&x.audit.volume>0);for(const y of oldParts){const h=hits(x.t,y.t);pairs+=h.tested;if(!h.hits)continue;
  if(x.name==='washer'&&y.part===(f.id==='tower-cage'?1:0))intended.push({x:[x.seat,x.name],seatPart:y.part,hits:h.hits});else unexpected.push({x:[x.seat,x.name],oldPart:y.part,hits:h.hits});}}
 for(let i=0;i<allNew.length;i++)for(let j=i+1;j<allNew.length;j++){let x=allNew[i],y=allNew[j],h=hits(x.t,y.t);pairs+=h.tested;if(!h.hits)continue;if(x.seat===y.seat)intended.push({x:[x.seat,x.name],y:[y.seat,y.name],hits:h.hits});else unexpected.push({x:[x.seat,x.name],y:[y.seat,y.name],hits:h.hits});}
 // Existing pole actual source triangles, local to emitter. Arms from exact R15 geometry pack.
 const sides=[];
 for(const proto of protos){const sign=f.id==='abyss-work-cage'&&proto.emitter[0]<0?-1:1,arm=tri(unpack(pack.find(x=>x.id===proto.name+'-'+f.id+'-arm'))),pole=[];
 for(let j=proto.first;j<proto.first+648;j+=3){const vs=[0,1,2].map(k=>vec(src.verts.slice((j+k)*7,(j+k)*7+3).map((x,i)=>x-proto.anchor[i]-proto.emitter[i])));pole.push({v:vs,b:new T.Box3().setFromPoints(vs)});}
 const added=tri(n,0,n.I.length,sign),armHit=hits(added,arm),poleHit=hits(added,pole);
 let bounds=new T.Box3().setFromPoints(added.flatMap(t=>t.v).map(v=>v.clone().add(vec(proto.emitter))));let originalBox=new T.Box3(vec(proto.box.min),vec(proto.box.max));let within=originalBox.containsBox(bounds);
 sides.push({proto:proto.name,sign,armHit,poleHit,within,bounds:{min:bounds.min.toArray(),max:bounds.max.toArray()}});
 }
 audit.push({id:f.id,pairs,intended,unexpected,sides});
}
fs.writeFileSync('fit-audit.json',JSON.stringify({audit,negativeFixture:{touching:independent([vec([0,0,0]),vec([1,0,0]),vec([0,1,0])],[vec([.2,.2,-1]),vec([.2,.2,1]),vec([.3,.3,0])]),separate:independent([vec([0,0,0]),vec([1,0,0]),vec([0,1,0])],[vec([0,0,.1]),vec([1,0,.1]),vec([0,1,.1])])}},null,2));console.log(JSON.stringify(audit));
