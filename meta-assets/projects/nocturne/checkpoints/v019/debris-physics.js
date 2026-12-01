// NOCTURNE v0.19 — conservative swept bounds, shared by both debris families.
// Bounds are derived from original model data; this is not triangle-mesh physics.
function debrisContact(a,b,lo,hi){
 let enter=0,exit=1,axis=-1,sign=0;
 for(let i=0;i<3;i++){
  const d=b[i]-a[i];if(Math.abs(d)<1e-9){if(a[i]<lo[i]||a[i]>hi[i])return null;continue}
  let n=(lo[i]-a[i])/d,f=(hi[i]-a[i])/d,s=-1;if(n>f){[n,f]=[f,n];s=1}
  if(n>=enter){enter=n;axis=i;sign=s}exit=Math.min(exit,f);if(enter>exit)return null;
 }
 if(axis<0||enter<0||enter>1||sign*(b[axis]-a[axis])>=0)return null;
 return {u:enter,axis,sign};
}
function debrisBounds(f,angle){
 const m=N[f.id||'FX-06'].bounds,c=Math.cos(angle),s=Math.sin(angle),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const x of [m[0][0],m[1][0]])for(const y of [m[0][1],m[1][1]])for(const z of [m[0][2],m[1][2]]){
  const v=[(x*c-y*s)*f.s,(x*s+y*c)*f.s,z*f.s];for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],v[i]);hi[i]=Math.max(hi[i],v[i]);}
 }return {lo,hi};
}
function debrisStep(f,dt,time,large){
 const v=large?f.vel:f.v,ang=large?'angle':'spin',old=f[ang];f.prev=f.p.slice();f.age=(f.age||0)+dt;
 v[1]-=7.8*dt;let remain=dt,supported=false;
 for(let step=0;step<4&&remain>1e-6;step++){
  const a=f.p.slice(),nextAngle=f[ang]+f.omega*remain,b=a.map((x,i)=>x+v[i]*remain),r0=debrisBounds(f,f[ang]),r1=debrisBounds(f,nextAngle),r={lo:r0.lo.map((x,i)=>Math.min(x,r1.lo[i])),hi:r0.hi.map((x,i)=>Math.max(x,r1.hi[i]))};
  let best=null;const ground=-r.lo[1];if(b[1]<ground&&v[1]<0){best={u:Math.max(0,(a[1]-ground)/Math.max(1e-9,a[1]-b[1])),axis:1,sign:1,ground:true};}
  for(const item of solidRoofs){const o=item.o,m=N[localDamage(o)||o.id].bounds,p=[o.x,o.y,o.z];const lo=p.map((x,i)=>x+m[0][i]*o.s-r.hi[i]),hi=p.map((x,i)=>x+m[1][i]*o.s-r.lo[i]);
   if(a[0]<lo[0]&&b[0]<lo[0]||a[0]>hi[0]&&b[0]>hi[0]||a[2]<lo[2]&&b[2]<lo[2]||a[2]>hi[2]&&b[2]>hi[2])continue;
   // A detached piece may begin intersecting the parent volume. Do not bounce it against its own cut surface until it has left.
   if(a.every((x,i)=>x>lo[i]+1e-5&&x<hi[i]-1e-5))continue;
   const h=debrisContact(a,b,lo,hi);if(h&&(!best||h.u<best.u))best=h;
  }
  if(!best){f.p=b;f[ang]=nextAngle;break;}
  const u=Math.min(1,Math.max(0,best.u));f.p=a.map((x,i)=>x+(b[i]-x)*u);f[ang]+=(nextAngle-f[ang])*u;f.p[best.axis]+=best.sign*.002;
  if(best.ground&&f.p[2]>7.45){ripples.push({p:[f.p[0],0,f.p[2]],at:time});f.splashed=true;f.ground=true;v.fill(0);f.omega=0;if(large)partRest++;return;}
  if(best.axis===1&&best.sign===1){supported=true;v[1]*=-.18;v[0]*=.62;v[2]*=.62;f.omega*=.55;}else{v[best.axis]*=-.24;f.omega*=.72;}
  remain*=1-Math.max(u,.001);
  if(supported&&Math.abs(v[1])<.35&&Math.hypot(v[0],v[2])<.3&&Math.abs(f.omega)<.5){f.ground=true;v.fill(0);f.omega=0;if(large)partRest++;else landedFragments++;return;}
 }
 // Prevent residual penetration into the ground plane after rotation.
 const bottom=debrisBounds(f,f[ang]).lo[1];if(f.p[1]+bottom<0){f.p[1]=-bottom;v[1]=Math.max(0,v[1]);}
}
