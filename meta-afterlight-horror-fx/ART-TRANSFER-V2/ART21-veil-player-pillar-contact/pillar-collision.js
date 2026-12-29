// Conservative source orb envelope; actual hex edge/vertex sweeps, not an AABB.
const PILLAR_COLLISION=true,PC_R=.29*1.25+.001,PC_LO=.4-.08-.38*1.25-.001,PC_HI=.4+.08+.68*1.25+.001,PC_E=1e-7,PC_SEP=.00001;
const pcCache=new Map,pcSiteCache=new Map;
function pcSite(cx,cz,i){
 const x=cx*9+Math.cos(i*2.39996)*((i%6)+1)*9,z=cz*9+Math.sin(i*2.39996)*((i%6)+1)*9,g=height(x,z);
 return g===null?null:{cx,cz,i,x,z,g,s:.7+hash(i,2)*.5};
}
function pcSites(cx,cz){const key=cx+','+cz;if(!pcSiteCache.has(key)){pcSiteCache.set(key,Array.from({length:24},(_,i)=>pcSite(cx,cz,i)).filter(Boolean));if(pcSiteCache.size>16)pcSiteCache.delete(pcSiteCache.keys().next().value)}return pcSiteCache.get(key)}
function pcCollider(site){
 const key=site.cx+','+site.cz+','+site.i;if(pcCache.has(key))return pcCache.get(key);
 const {x,z,g,s,i}=site,M=model(x,g,z,s,i),world=(a,b,c)=>[M[0]*Math.fround(a)+M[8]*Math.fround(c)+M[12],M[5]*Math.fround(b)+M[13],M[2]*Math.fround(a)+M[10]*Math.fround(c)+M[14]];
 const ring=Array.from({length:6},(_,j)=>world(.35*Math.cos(j*TAU/6),0,.35*Math.sin(j*TAU/6))),foot=ring.map(v=>[v[0],v[2]]);
 const actual=groundedPillarGeometry(x,g,z,s,i),bottom=[];
 if(actual.array){
  const A=actual.array;for(let k=0;k<A.length;k+=27)if(A[k+4]<0)bottom.push([0,9,18].map(o=>world(A[k+o],A[k+o+1],A[k+o+2])));
 }else for(let j=0;j<6;j++)bottom.push([world(0,0,0),ring[j],ring[(j+1)%6]]);
 if(!bottom.length)throw Error('missing closed source pillar bottom');
 const ys=bottom.flatMap(T=>T.map(v=>v[1])),c={foot,bottom,minY:Math.min(...ys),maxY:Math.max(...ys),topY:M[13]+M[5]*2.5,x:M[12],z:M[14],scale:M[5],site,status:actual.status};
 pcCache.set(key,c);if(pcCache.size>96)pcCache.delete(pcCache.keys().next().value);return c;
}
function pcClosest(P,x,z){
 let inside=true,near=-Infinity,nx=0,nz=0,D=Infinity,px=0,pz=0;
 for(let i=0;i<P.length;i++){
  const a=P[i],b=P[(i+1)%P.length],vx=b[0]-a[0],vz=b[1]-a[1],L=Math.hypot(vx,vz);if(L<1e-12)continue;
  const ox=vz/L,oz=-vx/L,d=(x-a[0])*ox+(z-a[1])*oz;
  if(d>0)inside=false;if(d>near){near=d;nx=ox;nz=oz}
  const t=clamp(((x-a[0])*vx+(z-a[1])*vz)/(L*L),0,1),qx=a[0]+vx*t,qz=a[1]+vz*t,l=(x-qx)**2+(z-qz)**2;
  if(l<D){D=l;px=qx;pz=qz}
 }
 if(inside)return {d:near,nx,nz};
 const d=Math.sqrt(D);return d>1e-12?{d,nx:(x-px)/d,nz:(z-pz)/d}:{d,nx,nz};
}
// Continuous circle against convex polygon = offset edges plus rounded vertex arcs.
function pcSweepPoly(P,x,z,dx,dz,R){
 const q=pcClosest(P,x,z),canonical=(nx,nz)=>{if(Math.abs(nx)<1e-9)nx=0;if(Math.abs(nz)<1e-9)nz=0;const d=Math.hypot(nx,nz);return [nx/d,nz/d]};if(q.d<R-PC_E){const [nx,nz]=canonical(q.nx,q.nz);return {t:0,nx,nz,depth:R-q.d}};
 let best=null;
 function add(t,nx,nz){
  [nx,nz]=canonical(nx,nz);
  if(t<-PC_E||t>1+PC_E||dx*nx+dz*nz>=-1e-12)return;
  t=clamp(t,0,1);if(!best||t<best.t)best={t,nx,nz,depth:0};
 }
 if(q.d<=R+PC_E)add(0,q.nx,q.nz);
 const A=dx*dx+dz*dz;if(A<1e-20)return best;
 for(let i=0;i<P.length;i++){
  const a=P[i],b=P[(i+1)%P.length],vx=b[0]-a[0],vz=b[1]-a[1],L=Math.hypot(vx,vz);if(L<1e-12)continue;
  let nx=vz/L,nz=-vx/L,d=(x-a[0])*nx+(z-a[1])*nz,dd=dx*nx+dz*nz;
  if(dd< -1e-12){const t=(R-d)/dd,u=((x+dx*t-a[0])*vx+(z+dz*t-a[1])*vz)/(L*L);if(u>=-PC_E&&u<=1+PC_E)add(t,nx,nz)}
  const fx=x-a[0],fz=z-a[1],B=2*(fx*dx+fz*dz),C=fx*fx+fz*fz-R*R,disc=B*B-4*A*C;
  if(disc>=0){const t=(-B-Math.sqrt(Math.max(0,disc)))/(2*A),X=fx+dx*t,Z=fz+dz*t,L0=Math.hypot(X,Z);if(L0>1e-12)add(t,X/L0,Z/L0)}
 }
 return best;
}
function pcArea(P){return P.reduce((s,a,i)=>s+a[0]*P[(i+1)%P.length][1]-a[1]*P[(i+1)%P.length][0],0)/2}
function pcRegions(c,lo,hi){
 if(lo>=c.topY-PC_E||hi<=c.minY+PC_E)return [];
 if(hi>=c.maxY+PC_E)return [c.foot];
 const Y=hi-PC_E,R=[];
 for(const T of c.bottom){
  let P=[];for(let i=0;i<3;i++){
   const a=T[i],b=T[(i+1)%3],ia=a[1]<Y,ib=b[1]<Y;if(ia)P.push([a[0],a[2]]);
   if(ia!==ib){const t=(Y-a[1])/(b[1]-a[1]);P.push([a[0]+t*(b[0]-a[0]),a[2]+t*(b[2]-a[2])])}
  }
  P=P.filter((p,i,A)=>Math.hypot(p[0]-A[(i+A.length-1)%A.length][0],p[1]-A[(i+A.length-1)%A.length][1])>1e-10);
  if(P.length>=3&&pcArea(P)>1e-12)R.push(P);
 }
 return R;
}
function pcSegmentDist(x,z,dx,dz,a,b){const l=dx*dx+dz*dz,t=l>0?clamp(((a-x)*dx+(b-z)*dz)/l,0,1):0;return Math.hypot(x+dx*t-a,z+dz*t-b)}
// Actual source pillars are cell-relative; split long paths at real cell boundaries.
function pcIntervals(x,z,dx,dz){
 const ts=[0,1];for(const [a,d] of [[x,dx],[z,dz]])if(Math.abs(d)>1e-12){
  let l=Math.min(a,a+d),h=Math.max(a,a+d);
  for(let k=Math.floor(l/9)+1;k*9<h;k++){const t=(k*9-a)/d;if(t>PC_E&&t<1-PC_E)ts.push(t)}
 }
 ts.sort((a,b)=>a-b);const T=ts.filter((t,i)=>!i||t-ts[i-1]>1e-10),result=[];
 for(let i=0;i<T.length-1;i++){const a=T[i],b=T[i+1],m=(a+b)/2;result.push({a,b,cx:Math.floor((x+dx*m)/9),cz:Math.floor((z+dz*m)/9)})}
 const cx=Math.floor(x/9),cz=Math.floor(z/9);if(result[0].cx!==cx||result[0].cz!==cz)result.unshift({a:0,b:0,cx,cz});
 const ex=Math.floor((x+dx)/9),ez=Math.floor((z+dz)/9),q=result[result.length-1];if(q.cx!==ex||q.cz!==ez)result.push({a:1,b:1,cx:ex,cz:ez});
 return result;
}
function pcFirstHit(x,z,X,Z,py,frameOnly=false){
 const dx=X-x,dz=Z-z,lo=py+PC_LO,hi=py+PC_HI;
 let best=null;
 const scx=Math.floor(x/9),scz=Math.floor(z/9),ecx=Math.floor(X/9),ecz=Math.floor(Z/9);
 for(const I of pcIntervals(x,z,dx,dz)){
  // The old axis-order intermediate cell is not rendered. Only source frame
  // start/end cells exist for a normal game frame; long independent sweeps use all.
  if(frameOnly&&!((I.cx===scx&&I.cz===scz)||(I.cx===ecx&&I.cz===ecz)))continue;
  const sx=x+dx*I.a,sz=z+dz*I.a,vx=dx*(I.b-I.a),vz=dz*(I.b-I.a);
  for(const site of pcSites(I.cx,I.cz)){
   if(pcSegmentDist(sx,sz,vx,vz,site.x,site.z)>.35*site.s+PC_R+.002)continue;
   const c=pcCollider(site);
   for(const R of pcRegions(c,lo,hi)){const h=pcSweepPoly(R,sx,sz,vx,vz,PC_R);if(!h)continue;
    const t=I.a+(I.b-I.a)*h.t;if(!best||t<best.t-PC_E||(Math.abs(t-best.t)<=PC_E&&h.depth>best.depth))best={...h,t,site:c.site};
   }
  }
  if(best&&best.t<=I.b+PC_E)return best;
 }
 return best;
}
function pcTerrainAllowed(x,z){const land=surface(x,z),current=surface(p.x,p.z);return(land!==null&&(land-(current??p.y)<.5||p.y>=land-.05))||!p.ground||land===null}
function pcAdvanceTerrain(dx,dz){const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12));for(let k=0;k<n;k++){const x=p.x+dx/n,z=p.z+dz/n;if(!pcTerrainAllowed(x,z))return false;p.x=x;p.z=z}return true}
function pcMoveHorizontal(dt,steps){
 // Execute the exact original terrain solver on a copy. The axis-order
 // intermediate positions were never rendered; collision sweeps the actual
 // continuous frame displacement, preserving source arithmetic if unobstructed.
 const q={x:p.x,z:p.z,vx:p.vx,vz:p.vz};
 for(let i=0;i<steps;i++)for(const axis of ['x','z']){const next=q[axis]+q['v'+axis]*dt/steps,x=axis==='x'?next:q.x,z=axis==='z'?next:q.z,land=surface(x,z),current=surface(q.x,q.z);if((land!==null&&(land-(current??p.y)<.5||p.y>=land-.05))||!p.ground||land===null){q[axis]=next}else q['v'+axis]=0}
 let h=pcFirstHit(p.x,p.z,q.x,q.z,p.y,true);
 p.vx=q.vx;p.vz=q.vz;
 if(!h){p.x=q.x;p.z=q.z;return}
 let dx=q.x-p.x,dz=q.z-p.z;
 for(let it=0;it<4;it++){
  if(!h){pcAdvanceTerrain(dx,dz);return}
  if(h.depth>PC_E&&h.t<=PC_E){
   const d=Math.min(.12,h.depth+PC_SEP);if(!pcAdvanceTerrain(h.nx*d,h.nz*d))break;
  }
  const L=Math.hypot(dx,dz),t=L>0?Math.max(0,h.t-PC_SEP/L):0;
  if(!pcAdvanceTerrain(dx*t,dz*t))break;
  dx*=1-t;dz*=1-t;const inMove=dx*h.nx+dz*h.nz;if(inMove<0){dx-=inMove*h.nx;dz-=inMove*h.nz}
  const inVel=p.vx*h.nx+p.vz*h.nz;if(inVel<0){p.vx-=inVel*h.nx;p.vz-=inVel*h.nz}
  if(Math.abs(dx)<1e-12)dx=0;if(Math.abs(dz)<1e-12)dz=0;if(Math.abs(p.vx)<1e-12)p.vx=0;if(Math.abs(p.vz)<1e-12)p.vz=0;
  if(Math.hypot(dx,dz)<1e-8)return;
  h=pcFirstHit(p.x,p.z,p.x+dx,p.z+dz,p.y,true);
 }
}
function pcPointTri(T,x,z){
 for(let j=0;j<3;j++){const a=T[j],b=T[(j+1)%3];if((b[0]-a[0])*(z-a[2])-(b[2]-a[2])*(x-a[0])<-1e-8)return false}return true;
}
// Exact minimum of each real bottom plane over disk ∩ triangle: vertices,
// circle-edge roots, and the plane-gradient extremum on the circle.
function pcBottomUnderDisk(c,x,z,R){
 let low=Infinity;
 for(const T of c.bottom){
  const a=T[0],b=T[1],d=T[2],ux=b[0]-a[0],uz=b[2]-a[2],vx=d[0]-a[0],vz=d[2]-a[2],den=ux*vz-uz*vx;if(Math.abs(den)<1e-14)continue;
  const gx=((b[1]-a[1])*vz-(d[1]-a[1])*uz)/den,gz=(ux*(d[1]-a[1])-vx*(b[1]-a[1]))/den,plane=(X,Z)=>a[1]+gx*(X-a[0])+gz*(Z-a[2]);
  if(pcPointTri(T,x,z))low=Math.min(low,plane(x,z));
  const G=Math.hypot(gx,gz);if(G>1e-12){const X=x-R*gx/G,Z=z-R*gz/G;if(pcPointTri(T,X,Z))low=Math.min(low,plane(X,Z))}
  for(let j=0;j<3;j++){
   const u=T[j],v=T[(j+1)%3],px=u[0]-x,pz=u[2]-z,dx=v[0]-u[0],dz=v[2]-u[2],aa=dx*dx+dz*dz,bb=2*(px*dx+pz*dz),cc=px*px+pz*pz-R*R;
   if(cc<=0)low=Math.min(low,u[1]);const disc=bb*bb-4*aa*cc;
   if(aa>0&&disc>=0)for(const t of [(-bb-Math.sqrt(disc))/(2*aa),(-bb+Math.sqrt(disc))/(2*aa)])if(t>=0&&t<=1)low=Math.min(low,u[1]+t*(v[1]-u[1]));
  }
 }
 return low;
}
function pcVertical(x,z,oldY,newY,vy){
 const cx=Math.floor(x/9),cz=Math.floor(z/9);let result=null;
 for(const site of pcSites(cx,cz)){
  if(Math.hypot(x-site.x,z-site.z)>.35*site.s+PC_R+.002)continue;
  const c=pcCollider(site);if(pcClosest(c.foot,x,z).d>=PC_R-PC_E)continue;
  if(vy<=0){const top=c.topY-PC_LO+PC_SEP;if(oldY>=top-PC_E&&newY<=top&&(!result||top>result.y))result={y:top,ground:true,site}}
  else{const floor=pcBottomUnderDisk(c,x,z,PC_R),top=floor-PC_HI-PC_SEP;if(Number.isFinite(top)&&oldY<=top+PC_E&&newY>=top&&(!result||top<result.y))result={y:top,ground:false,site}}
 }
 return result;
}
