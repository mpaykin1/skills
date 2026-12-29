// Original exact side and top rasterization; no original bottom face is drawn here.
function sourceUpperPillarGeometry(){const a=[],low=[],high=[];for(let i=0;i<6;i++){const p=i*TAU/6,x=Math.cos(p)*.35,z=Math.sin(p)*.35;low.push([x,0,z]);high.push([x,2.5,z])}for(let i=0;i<6;i++){const j=(i+1)%6,p=i*TAU/6,q=(i+1)*TAU/6,c=i%2?[.18,.35,.37]:[.10,.23,.3],n=[Math.cos((p+q)/2),.2,Math.sin((p+q)/2)];tri(a,low[i],high[i],low[j],n,c);tri(a,high[i],high[j],low[j],n,c);}
for(let i=0;i<6;i++){const j=(i+1)%6,c=i%2?[.18,.35,.37]:[.10,.23,.3];tri(a,[0,2.5,0],high[j],high[i],[0,1,0],c)}return a}
const ruinUpperMesh=gl?makeBuffer(sourceUpperPillarGeometry()):null;
// Contact bottom follows the actual source terrain triangles, never height(center).
function groundedPillarGeometry(x,g,z,s,rot){
 const R=.35,H=2.5,E=1e-9,C=Math.cos(rot),S=Math.sin(rot),ring=Array.from({length:6},(_,i)=>[Math.cos(i*TAU/6)*R,Math.sin(i*TAU/6)*R]);
 const world=p=>[x+s*(C*p[0]+S*p[1]),z+s*(-S*p[0]+C*p[1])],local=(X,Z)=>[(C*(X-x)-S*(Z-z))/s,(S*(X-x)+C*(Z-z))/s];
 const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]),area=P=>P.reduce((v,p,i)=>v+p[0]*P[(i+1)%P.length][1]-p[1]*P[(i+1)%P.length][0],0)/2;
 const clean=P=>P.filter((p,i)=>Math.hypot(p[0]-P[(i+P.length-1)%P.length][0],p[1]-P[(i+P.length-1)%P.length][1])>E);
 function clip(P,a,b){
  let Q=[];for(let i=0;i<P.length;i++){
   const p=P[i],q=P[(i+1)%P.length],dp=cross(a,b,p),dq=cross(a,b,q),ip=dp>=-E,iq=dq>=-E;
   if(ip)Q.push(p);if(ip!==iq){const f=dp/(dp-dq);Q.push([p[0]+f*(q[0]-p[0]),p[1]+f*(q[1]-p[1])])}
  }return Q.length?clean(Q):Q
 }
 // Unique source rim coordinates are inserted first, retaining exact original xz positions.
 const V=[],canon=p=>{let q=V.find(v=>Math.hypot(v.p[0]-p[0],v.p[1]-p[1])<=E*8);if(q)return q;q={p:[...p],floors:[],y:0,id:V.length};V.push(q);return q};
 const center=canon([0,0]),rim=ring.map(canon),pieces=[],groundArea=3*Math.sqrt(3)*R*R/2;
 let covered=0,supported=0,unsupported=0;
 const Wr=ring.map(world),minX=Math.min(...Wr.map(p=>p[0])),maxX=Math.max(...Wr.map(p=>p[0])),minZ=Math.min(...Wr.map(p=>p[1])),maxZ=Math.max(...Wr.map(p=>p[1]));
 for(let iz=Math.floor(minZ/STEP);iz<=Math.floor(maxZ/STEP);iz++)for(let ix=Math.floor(minX/STEP);ix<=Math.floor(maxX/STEP);ix++){
  const X=ix*STEP,Z=iz*STEP,h=[height(X,Z),height(X+STEP,Z),height(X,Z+STEP),height(X+STEP,Z+STEP)],P=[local(X,Z),local(X+STEP,Z),local(X,Z+STEP),local(X+STEP,Z+STEP)],valid=h.every(y=>y!==null);
  for(const T of [[0,1,2],[1,3,2]]){
   let terrain=T.map(j=>P[j]);const a=terrain[0],b=terrain[1],c=terrain[2],den=cross(a,b,c);
   if(!(den>0))throw Error('terrain orientation');
   const plane=p=>{const w1=cross(a,p,c)/den,w2=cross(a,b,p)/den;return h[T[0]]*(1-w1-w2)+h[T[1]]*w1+h[T[2]]*w2};
   for(let sector=0;sector<6;sector++){
    let poly=[[0,0],ring[sector],ring[(sector+1)%6]];
    for(let k=0;k<3&&poly.length;k++)poly=clip(poly,terrain[k],terrain[(k+1)%3]);
    if(poly.length<3||area(poly)<=E*E*10)continue;
    let Q=poly.map(canon).filter((v,i,A)=>v!==A[(i+A.length-1)%A.length]);
    if(Q.length<3||area(Q.map(v=>v.p))<=E*E*10)continue;
    const A=area(Q.map(v=>v.p));covered+=A;if(valid)supported+=A;else unsupported+=A;
    const piece={vertices:Q,valid,sector,plane};pieces.push(piece);
    if(valid)for(const v of Q)v.floors.push(plane(v.p));
   }
  }
 }
 const supportedVertices=V.filter(v=>v.floors.length),lim=Math.min(.6,H*s*.32);
 if(Math.abs(covered-groundArea)>1e-7||!supportedVertices.length||supported<groundArea*1e-8)
  return {array:null,status:'HOLD_NO_SUPPORTED_FOOTPRINT',covered,supported,unsupported,groundArea};
 let maxDelta=0,maxShared=0;
 for(const v of supportedVertices){
  let ymin=Math.min(...v.floors),ymax=Math.max(...v.floors);maxShared=Math.max(maxShared,ymax-ymin);
  v.y=(v.floors.reduce((a,b)=>a+b,0)/v.floors.length-g)/s;maxDelta=Math.max(maxDelta,Math.abs(v.y*s));
 }
 if(maxShared>1e-7||maxDelta>lim+1e-8)
  return {array:null,status:'HOLD_EXCESS_SURFACE_DEFORMATION',covered,supported,unsupported,groundArea,maxDelta,maxShared,limit:lim};
 // A missing source cell is not fabricated as ground: unsupported cap vertices
 // span to the nearest real support. Explicit diagnostic HOLD for any overhang.
 for(const v of V)if(!v.floors.length){
  let best=supportedVertices[0],dist=Infinity;for(const q of supportedVertices){const d=Math.hypot(v.p[0]-q.p[0],v.p[1]-q.p[1]);if(d<dist){dist=d;best=q}}v.y=best.y;
 }
 const along=(a,b,v)=>{const dx=b.p[0]-a.p[0],dz=b.p[1]-a.p[1],ll=dx*dx+dz*dz,t=((v.p[0]-a.p[0])*dx+(v.p[1]-a.p[1])*dz)/ll;return t>=-E&&t<=1+E&&Math.abs(cross(a.p,b.p,v.p))<=E*8*Math.sqrt(ll)?t:null};
 function edge(a,b){return V.map(v=>[v,along(a,b,v)]).filter(q=>q[1]!==null).sort((u,v)=>u[1]-v[1]).map(q=>q[0])}
 // Split each polygon edge at every shared vertex; avoid clipping T-junctions.
 // For every interior point on a valid piece edge, confirm its terrain plane.
 for(const piece of pieces){
  const Q=piece.vertices,full=[];for(let i=0;i<Q.length;i++)full.push(...edge(Q[i],Q[(i+1)%Q.length]).slice(0,-1));
  piece.vertices=full.filter((v,i,A)=>v!==A[(i+A.length-1)%A.length]);
  if(piece.valid)for(const v of piece.vertices){const expected=(piece.plane(v.p)-g)/s;if(Math.abs(v.y-expected)>1e-7)return {array:null,status:'HOLD_SHARED_TERRAIN_EDGE',covered,supported,unsupported,groundArea,maxDelta,maxShared}}
 }
 const pos=v=>[v.p[0],v.y,v.p[1]],top=v=>[v.p[0],H,v.p[1]],colors=i=>i%2?[.18,.35,.37]:[.10,.23,.3],a=[],lower=[],profile=new Float32Array(96),profiles=[];
 const normal=(p,q,r)=>{let u=q.map((v,i)=>v-p[i]),w=r.map((v,i)=>v-p[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],m=Math.hypot(...n);return n.map(v=>v/m)};
 // Keep the six real top faces and exact old rim, normals, side colors, and xz.
 for(let i=0;i<6;i++){
  const j=(i+1)%6,n=[Math.cos((i*TAU/6+(i+1)*TAU/6)/2),.2,Math.sin((i*TAU/6+(i+1)*TAU/6)/2)],c=colors(i),low=edge(rim[i],rim[j]),ti=top(rim[i]),tj=top(rim[j]);
  tri(a,ti,tj,pos(low[low.length-1]),n,c);
  for(let k=low.length-2;k>=0;k--)tri(a,ti,pos(low[k+1]),pos(low[k]),n,c);
  tri(a,[0,H,0],tj,ti,[0,1,0],c);
  // Exact piecewise contact profile for clipping ORIGINAL side triangles.
  // 8 points per side, more than the grid lines crossed by this sub-cell rim.
  if(low.length>8)return {array:null,status:'HOLD_PROFILE_LIMIT',covered,supported,unsupported,groundArea,maxDelta,maxShared};
  const ll=low.map(v=>[Math.max(0,Math.min(1,along(rim[i],rim[j],v))),v.y]);profiles.push(ll);
  for(let k=0;k<8;k++){const a0=ll[Math.min(k,ll.length-1)],o=(i*8+k)*2;profile[o]=a0[0];profile[o+1]=a0[1]}
  // Only new physical extensions BELOW the old source base; upper draw is
  // clipped to the same profile. Shared y=0 edge, no overlapping interiors.
  for(let k=0;k<low.length-1;k++){
   let A=pos(low[k]),B=pos(low[k+1]);if(A[1]>=0&&B[1]>=0)continue;
   if(A[1]*B[1]<0){const f=A[1]/(A[1]-B[1]),X=[A[0]+f*(B[0]-A[0]),0,A[2]+f*(B[2]-A[2])];if(A[1]>0)A=X;else B=X}
   const U=[A[0],0,A[2]],V=[B[0],0,B[2]];
   if(A[1]<0)tri(lower,A,U,B,n,c);if(B[1]<0)tri(lower,U,V,B,n,c);
  }
 }
 // Each real terrain-triangle piece forms a planar (or explicit unsupported) cap fan.
 // The centroid creates nondegenerate fans even when clipping adds collinear rim points.
 let capTris=0,validTriCount=0,holeTriCount=0;
 for(const p of pieces){
  const Q=p.vertices,mid=[Q.reduce((a,v)=>a+v.p[0],0)/Q.length,Q.reduce((a,v)=>a+v.p[1],0)/Q.length],y=p.valid?(p.plane(mid)-g)/s:Q.reduce((a,v)=>a+v.y,0)/Q.length,M=[mid[0],y,mid[1]];
  for(let k=0;k<Q.length;k++){const A=pos(Q[k]),B=pos(Q[(k+1)%Q.length]),n=normal(M,A,B);if(!n.every(Number.isFinite)||n[1]>=0)return {array:null,status:'HOLD_CAP_ORIENTATION',covered,supported,unsupported,groundArea,maxDelta,maxShared};
   tri(a,M,A,B,n,colors(p.sector));tri(lower,M,A,B,n,colors(p.sector));capTris++;if(p.valid)validTriCount++;else holeTriCount++;
  }
 }
 return {array:a,lower,profile,profiles,status:unsupported>groundArea*1e-8?'HOLD_PARTIAL_SUPPORT':'GROUNDED',covered,supported,unsupported,groundArea,maxDelta,maxShared,capTris,validTriCount,holeTriCount,limit:lim};
}
let ruinGroundCell='',ruinGroundCache=new Map;
function groundedPillarMesh(x,g,z,s,i){
 const cell=Math.floor(p.x/9)+','+Math.floor(p.z/9);
 if(cell!==ruinGroundCell){for(const m of ruinGroundCache.values())if(m)gl.deleteBuffer(m.lower.buffer);ruinGroundCache.clear();ruinGroundCell=cell}
 if(!ruinGroundCache.has(i)){const result=groundedPillarGeometry(x,g,z,s,i);ruinGroundCache.set(i,result.array?{lower:makeBuffer(result.lower),profile:result.profile}:null)}
 return ruinGroundCache.get(i);
}
