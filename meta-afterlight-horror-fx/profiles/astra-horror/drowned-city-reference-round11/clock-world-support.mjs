// Native terrain seating: projected triangle overlap, not decorative support plane.
export function groundClock(T,clock,meshes,gap=.0015,seat=true){
 const v=new T.Vector3(),b=new T.Box3().setFromObject(clock,true),cells=new Map(),gs=[],step=.35;
 const minX=b.min.x-.08,maxX=b.max.x+.08,minZ=b.min.z-.08,maxZ=b.max.z+.08;
 const key=(x,z)=>x+','+z,cellsFor=(mnx,mxx,mnz,mxz,fn)=>{for(let i=Math.floor(Math.max(mnx,minX)/step);i<=Math.floor(Math.min(mxx,maxX)/step);i++)for(let j=Math.floor(Math.max(mnz,minZ)/step);j<=Math.floor(Math.min(mxz,maxZ)/step);j++)fn(key(i,j));};
 function tris(obj,fn){obj.updateWorldMatrix(true,true);obj.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes.position)return;const g=o.geometry,p=g.attributes.position,ix=g.index,n=ix?.count||p.count;for(let i=0;i<n;i+=3){let a=[];for(let j=0;j<3;j++){v.fromBufferAttribute(p,ix?ix.getX(i+j):i+j).applyMatrix4(o.matrixWorld);a.push(v.toArray());}fn(a,o.name)}});}
 const edge=(a,b,x,z)=>(b[0]-a[0])*(z-a[2])-(b[2]-a[2])*(x-a[0]);
 for(let o of meshes)tris(o,(a,name)=>{let xs=a.map(p=>p[0]),zs=a.map(p=>p[2]),mnx=Math.min(...xs),mxx=Math.max(...xs),mnz=Math.min(...zs),mxz=Math.max(...zs);if(mxx<minX||mnx>maxX||mxz<minZ||mnz>maxZ)return;
  let det=edge(a[0],a[1],a[2][0],a[2][2]);if(Math.abs(det)<1e-10)return;if(det<0){[a[1],a[2]]=[a[2],a[1]];det=-det;}
  let id=gs.length;gs.push({a,det,name});cellsFor(mnx,mxx,mnz,mxz,k=>{let q=cells.get(k)||[];q.push(id);cells.set(k,q);});});
 let min=Infinity,pairs=0,clockTriangles=0,contact=null;
 tris(clock,(tri)=>{clockTriangles++;let xs=tri.map(p=>p[0]),zs=tri.map(p=>p[2]),ids=new Set();cellsFor(Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs),k=>{for(let id of cells.get(k)||[])ids.add(id)});
  for(let id of ids){let g=gs[id],poly=tri;
   for(let j=0;j<3&&poly.length;j++){let a=g.a[j],b=g.a[(j+1)%3],out=[];for(let i=0;i<poly.length;i++){let P=poly[i],Q=poly[(i+1)%poly.length],u=edge(a,b,P[0],P[2]),w=edge(a,b,Q[0],Q[2]),ip=u>=-1e-10,iq=w>=-1e-10;if(ip)out.push(P);if(ip!==iq){let t=u/(u-w);out.push(P.map((z,k)=>z+(Q[k]-z)*t));}}poly=out;}
   if(!poly.length)continue;pairs++;
   for(let p of poly){let w0=edge(g.a[1],g.a[2],p[0],p[2])/g.det,w1=edge(g.a[2],g.a[0],p[0],p[2])/g.det,w2=1-w0-w1,y=w0*g.a[0][1]+w1*g.a[1][1]+w2*g.a[2][1],d=p[1]-y;if(d<min){min=d;contact={clock:p.slice(),ground:[p[0],y,p[2]],floorTriangle:g.a.map(a=>a.slice()),mesh:g.name};}}
  }
 });
 if(!contact||!Number.isFinite(min))throw Error('clock has no actual terrain support footprint');
 const lift=seat?gap-min:0;clock.position.y+=lift;clock.updateWorldMatrix(true,true);contact.clock[1]+=lift;
 return{method:'exact projected clock triangle clipped against each intersecting actual pavement/foundation triangle; affine ground height at every clipped vertex',candidateBefore: min,lift,minimumGapAfter:min+lift,groundTriangles:gs.length,clockTriangles,pairs,contact};
}
export function rectFootprint(b){return[[b.min.x,b.min.z],[b.max.x,b.min.z],[b.max.x,b.max.z],[b.min.x,b.max.z]]}
