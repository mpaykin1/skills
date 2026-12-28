/* Folded Observatory: original architectural topology. Repeating-cell math adapted from MIT InfiniteGarden, matbcontrol, commit 4167853c7f426b74feb8c0b3e60aa8f3cf36f271. */
(function(root){'use strict';
const SIZE=48,HALF=SIZE/2,EPS=1e-8,PI=Math.PI;
const V=(x,y,z)=>[x,y,z],add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,k)=>a.map(x=>x*k),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>Math.hypot(...a),unit=a=>mul(a,1/Math.max(EPS,norm(a))),mean=a=>mul(a.reduce(add,[0,0,0]),1/a.length);
const box=verts=>({min:[0,1,2].map(k=>Math.min(...verts.map(v=>v[k]))),max:[0,1,2].map(k=>Math.max(...verts.map(v=>v[k])))});
const rect=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],cham=(x0,y0,x1,y1,b)=>[[x0+b,y0],[x1-b,y0],[x1,y0+b],[x1,y1-b],[x1-b,y1],[x0+b,y1],[x0,y1-b],[x0,y0+b]];
const circle=(r,n=16,a=0,cx=0,cy=0)=>Array.from({length:n},(_,i)=>[cx+r*Math.cos(a+2*PI*i/n),cy+r*Math.sin(a+2*PI*i/n)]);
const wedge=(r0,r1,a,b)=>[[r0*Math.cos(a),r0*Math.sin(a)],[r1*Math.cos(a),r1*Math.sin(a)],[r1*Math.cos(b),r1*Math.sin(b)],[r0*Math.cos(b),r0*Math.sin(b)]];
const frame=(o,e0=[1,0,0],e1=[0,1,0],e2=[0,0,1])=>(x,y,z)=>add(o,add(add(mul(e0,x),mul(e1,y)),mul(e2,z)));
const world=frame([0,0,0]);
function createPart(id,group,poly,z0,z1,fn,mat,detail=false){if(!(z1>z0)||poly.length<3)throw Error('invalid prism');let n=poly.length;const verts=[...poly.map(q=>fn(q[0],q[1],z0)),...poly.map(q=>fn(q[0],q[1],z1))],center=mean(verts),faces=[Array.from({length:n},(_,i)=>i).reverse(),Array.from({length:n},(_,i)=>i+n)];for(let i=0;i<n;i++){let j=(i+1)%n;faces.push([i,j,j+n,i+n]);}const normals=[],planes=[],edges=[],edgeSet=new Set(),faceCenters=[];for(let f of faces){let a=verts[f[0]],b=verts[f[1]],c=verts[f[2]],nn=unit(cross(sub(b,a),sub(c,a))),fc=mean(f.map(k=>verts[k]));if(dot(nn,sub(fc,center))<0){f.reverse();nn=mul(nn,-1)}normals.push(nn);planes.push({n:nn,d:dot(nn,verts[f[0]])});faceCenters.push(fc);for(let i=0;i<f.length;i++){let x=f[i],y=f[(i+1)%f.length],k=x<y?x+':'+y:y+':'+x;if(!edgeSet.has(k)){edgeSet.add(k);edges.push(unit(sub(verts[y],verts[x])))}}}if(verts.some(v=>planes.some(p=>dot(p.n,v)>p.d+1e-6)))throw Error('non-convex part '+id);return {id,group,verts,faces,normals,planes,edges,faceCenters,center,bounds:box(verts),mat,detail};}
function build(){const parts=[],rotor=[];let serial=0;const addP=(arr,group,poly,a,b,fn,mat,detail=false)=>{let p=createPart(group+'-'+(++serial),group,poly,a,b,fn,mat,detail);arr.push(p);return p;};
 const corridor=(name,F,sideGap=0,gapSide=1)=>{const map=(s,u,w)=>F(s,u,w),across=(w,u,s)=>F(s,u,w),up=(s,w,u)=>F(s,u,w);const P=(poly,a,b,fn,m,d=false)=>addP(parts,name,poly,a,b,fn,m,d);
  // Continuous genuine chamfered cross section at cell faces; the top deck is exactly flush.
  P([[-2.9,-.63],[-2.75,-.8],[2.75,-.8],[2.9,-.63],[2.9,-.16],[2.76,0],[-2.76,0],[-2.9,-.16]],-24,24,across,0);
  // Side cornice mouldings join underside and run across seams; no extra volume overlap.
  for(let sign of [-1,1]){let w=sign*2.42;P(cham(w-.36,-1.02,w+.36,-.8,.055),-24,24,across,1);}
  const centers=[-20,-12,-4,4,12,20];
  for(const s of centers){
   // true closed tapered corbel under deck, one per frame and side, underside join at -1.02 or -0.8.
   for(let k of [-1,1]){let w=k*2.42;P([[w-.32,-1.02],[w+.32,-1.02],[w+.18,-2.65],[w-.18,-2.65]],s-.38,s+.38,across,1);}
   for(let k of [-1,1]){let w=k*2.57;
    P(cham(s-.39,w-.27,s+.39,w+.27,.05),0,.38,up,1);
    P(cham(s-.31,w-.27,s+.31,w+.27,.065),.38,2.95,up,0);
    P(rect(s-.33,w-.27,s+.33,w+.27),2.95,3.3,up,2);
   }
   const ri=2.30,ro=2.84,N=11;
   for(let i=0;i<N;i++){let a=PI*i/N,b=PI*(i+1)/N;let p=wedge(ri,ro,a,b).map(q=>[q[0],q[1]+3.3]);P(p,s-.31,s+.31,across,i===5?2:i%4===0?1:0);}
  }
  // Ornamental rails and upper longitudinal ribs are broken at every actual frame; rail gap for the landings.
  const segments=[[-24,-20-.39],...centers.slice(0,-1).map((s,k)=>[s+.39,centers[k+1]-.39]),[20+.39,24]];
  for(let side of [-1,1]){let w=side*2.57;for(let [a,b] of segments){
    if(side===gapSide&&Math.abs(a)<4&&Math.abs(b)<4)continue;
    // rails are joined by exactly touching cross-section. Individual tapered posts are real closed pieces.
    P(cham(w-.17,.82,w+.17,1.05,.035),a,b,across,2,true);
    let len=b-a,n=Math.max(1,Math.floor(len/1.8));for(let i=0;i<n;i++){let s=a+len*(i+.5)/n;P(cham(s-.10,w-.11,s+.10,w+.11,.035),0,.82,up,1,true);}
    P(cham(w-.18,3.05,w+.18,3.28,.035),a===-24?a:a-.06,b===24?b:b+.06,across,1,true);
  }}
 };
 corridor('sun-arcade',frame([0,-9.5,11]),0,-1);
 // Z-facing arcade basis: length Z, up Y, transverse X; face normals are built from geometry and oriented outward.
 corridor('rain-arcade',frame([-11,9.5,0],[0,0,1],[0,1,0],[1,0,0]),0,1);
 // The third gallery is really sideways in world space: length +Y, local up -X, across +Z.
 corridor('folded-arcade',frame([11,0,-11],[0,1,0],[-1,0,0],[0,0,1]),0,1);
 const H=(x,z,y)=>[x,y,z],Z=(x,y,z)=>[x,y,z];const P=(group,poly,a,b,fn,m,d=false)=>addP(parts,group,poly,a,b,fn,m,d);
 const R=6.45,N=40,dtheta=2*PI/N;
 P('lower-terrace',circle(R,N),-8.95,-8.2,H,0);
 P('upper-terrace',circle(R,N),8.7,9.5,H,1);
 // Twin large arches, facing front and rear, at z ±2.45. Inner jambs and tall outer pilasters meet, never overlap.
 for(let z of [-2.45,2.45]){
  for(let k of [-1,1]){let lo=k>0?4.52:-5.28,hi=k>0?5.28:-4.52;
   P('twin-arches',rect(lo,-8.2,hi,2.8),z-.36,z+.36,Z,0);
   let l=k>0?5.28:-5.72,h=k>0?5.72:-5.28;
   P('tower-pilasters',rect(l,-8.2,h,-7.35),z-.41,z+.41,Z,1);
   P('tower-pilasters',cham(l,-7.35,h,7.85,.10),z-.31,z+.31,Z,0);
   P('tower-pilasters',rect(l,7.85,h,8.7),z-.41,z+.41,Z,2);
  }
  for(let i=0;i<17;i++){let a=PI*i/17,b=PI*(i+1)/17;P('twin-arches',wedge(4.52,5.28,a,b).map(q=>[q[0],q[1]+2.8]),z-.34,z+.34,Z,i===8?2:i%5===0?1:0);}
 }
 // Forty-edge terraces and 60 consecutive convex stair wedges have coincident radial edge contracts.
 const theta0=-PI/2,steps=60,inner=R,outer=7.88;
 for(let i=0;i<steps;i++){let a=theta0+i*dtheta,b=a+dtheta,y=-8.2+(9.5+8.2)*i/(steps-1);P('helical-stair',wedge(inner,outer,a,b),y-.44,y,H,i%9===0?2:i%3===0?1:0);
  if(i%3===1){let t=(a+b)/2,x=7.67*Math.cos(t),z=7.67*Math.sin(t);P('helical-stair',circle(.105,8,0,x,z),y,y+.83,H,2,true);P('helical-stair',circle(.145,8,0,x,z),y+.83,y+.96,H,1,true);}
 }
 // Radial steps bridge bottom terrace to the +Z arcade; each angular/radial boundary shares actual faces.
 for(let i=0;i<5;i++)for(let j=-2;j<2;j++){let a=PI/2+j*dtheta,b=a+dtheta;const r=(ang,t)=>R+(8.1/Math.sin(ang)-R)*t;const p=[[r(a,i/5)*Math.cos(a),r(a,i/5)*Math.sin(a)],[r(a,(i+1)/5)*Math.cos(a),r(a,(i+1)/5)*Math.sin(a)],[r(b,(i+1)/5)*Math.cos(b),r(b,(i+1)/5)*Math.sin(b)],[r(b,i/5)*Math.cos(b),r(b,i/5)*Math.sin(b)]];let y=-8.2-.26*i;P('south-stair-landing',p,y-.49,y,H,1);}
 // Upper flat radial landing reaches the transverse lane; same top plane.
 for(let j=-2;j<2;j++){let a=PI+j*dtheta,b=a+dtheta;let p=[[R*Math.cos(a),R*Math.sin(a)],[-8.1,-8.1*Math.tan(a)],[-8.1,-8.1*Math.tan(b)],[R*Math.cos(b),R*Math.sin(b)]];P('north-sky-landing',p,8.72,9.5,H,1);}
 // Side-facing gallery physically meets the terrace at a folded tapered stone link; no gravity mechanics are implied.
 {let a=-5*dtheta,b=-4*dtheta;P('folded-link',[[R*Math.cos(a),R*Math.sin(a)],[11,-8.1],[11.65,-8.1],[R*Math.cos(b),R*Math.sin(b)]],-8.85,-8.2,H,1);}
 // Central suspended astronomical rotor, mounted on the actual shaft.
 P('suspension-rod',circle(.13,12),-.55,8.7,H,2);
 const Q=(poly,a,b,m)=>addP(rotor,'astrolabe',poly,a,b,H,m);
 Q(circle(.44,24),-.9,-.55,2); // one hub, its top face meets the shaft
 const ra=2.22,rb=2.55,n=24,step=2*PI/n;
 for(let i=0;i<n;i++){let a=i*step,b=a+step;Q(wedge(ra,rb,a,b),-.92,-.72,i%4===0?4:i%3===0?2:3);}
 // Three spokes as convex trapezoids, ends follow the exact hub / ring chord boundaries.
 for(let i of [0,8,16]){let a=i*step,b=a+step;Q(wedge(.44,ra,a,b),-.92,-.72,2);}
 return {parts,rotor,extent:box(parts.flatMap(p=>p.verts)),size:SIZE};
}
function canonical(cell,local){const c=cell.map(x=>typeof x==='bigint'?x:BigInt(x));const p=local.slice();for(let i=0;i<3;i++){if(!Number.isFinite(p[i])||Math.abs(p[i])>1e9)throw Error('local step out of bounds');const k=Math.floor((p[i]+HALF)/SIZE);p[i]-=k*SIZE;c[i]+=BigInt(k);if(!(p[i]>=-HALF&&p[i]<HALF))throw Error('wrap invariant')}return {cell:c,local:p};}
function advance(s,delta){return canonical(s.cell,add(s.local,delta));}
function cellOffset(index,state){return index.map((x,i)=>{const d=x-state.cell[i];if(d<-10n||d>10n)throw Error('relative cell out of window');return Number(d)*SIZE;});}
function tour(t){if(!Number.isFinite(t)||t<0)throw Error('finite nonnegative tour time');return [13+2.7*t,4.7+.85*Math.sin(.23*t),18.1+1.1*Math.sin(.17*t)];}
function tourDirection(t){return unit([-0.72+.13*Math.sin(.27*t),-.29+.11*Math.sin(.19*t),-1]);}
function fogFactor(d,start=13,density=.022,end=104){let x=Math.max(d-start,0)*density,e=Math.max(0,Math.min(1,(d-.75*end)/(.25*end)));return Math.max(1-Math.exp(-x*x),e*e*(3-2*e));}
function aabbDistance(p,b,o=[0,0,0]){let d=0;for(let i=0;i<3;i++){let a=b.min[i]+o[i]-p[i],c=p[i]-b.max[i]-o[i];d+=Math.max(0,a,c)**2;}return Math.sqrt(d);}
function offsets(camera,bounds,end=104){const radius=Math.ceil(end/SIZE)+1,res=[];for(let x=-radius;x<=radius;x++)for(let y=-radius;y<=radius;y++)for(let z=-radius;z<=radius;z++){let o=[x*SIZE,y*SIZE,z*SIZE];if(aabbDistance(camera,bounds,o)<=end)res.push({ijk:[x,y,z],offset:o});}return res;}
function project(p,ax,o=[0,0,0]){let q=p.verts.map(v=>dot(ax,v)+dot(ax,o));return [Math.min(...q),Math.max(...q)];}
function aabbPositive(a,b,o=[0,0,0],eps=1e-7){return [0,1,2].every(i=>Math.min(a.max[i],b.max[i]+o[i])-Math.max(a.min[i],b.min[i]+o[i])>eps);}
function collision(a,b,o=[0,0,0],eps=1e-7){if(!aabbPositive(a.bounds,b.bounds,o,eps))return 0;let axes=[...a.normals,...b.normals];for(let v of a.edges)for(let w of b.edges){let q=cross(v,w);if(norm(q)>1e-6)axes.push(unit(q));}let depth=Infinity;for(let ax of axes){let [a0,a1]=project(a,ax),[b0,b1]=project(b,ax,o),d=Math.min(a1,b1)-Math.max(a0,b0);if(d<=eps)return 0;depth=Math.min(depth,d);}return depth;}
function clipConvex(p,origin,dir,maxT,radius=0,o=[0,0,0]){let lo=0,hi=maxT;for(let s of p.planes){let v=dot(s.n,dir),d=s.d+radius+dot(s.n,o)-dot(s.n,origin);if(Math.abs(v)<EPS){if(d<0)return null;continue}let t=d/v;if(v>0)hi=Math.min(hi,t);else lo=Math.max(lo,t);if(lo>hi)return null;}return [lo,hi];}
function transformedPart(p,angle){let c=Math.cos(angle),s=Math.sin(angle),f=v=>[v[0]*c-v[2]*s,v[1],v[0]*s+v[2]*c];return {...p,verts:p.verts.map(f),normals:p.normals.map(f),planes:p.planes.map(q=>({n:f(q.n),d:q.d})),edges:p.edges.map(f),center:f(p.center),faceCenters:p.faceCenters.map(f),bounds:box(p.verts.map(f))};}
const api={SIZE,HALF,EPS,build,canonical,advance,cellOffset,tour,tourDirection,fogFactor,aabbDistance,offsets,collision,aabbPositive,clipConvex,transformedPart,V,add,sub,mul,dot,cross,norm,unit,box};if(typeof module==='object')module.exports=api;else root.IVWCore=api;
})(typeof globalThis==='object'?globalThis:this);
