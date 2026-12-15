// S09 small fast survey ship, independent geometry reconstructed from row 3, column 1.
// Coordinates: +z bow, x span, y up. No borrowed S07 vertices, textures or other assets.
// Return baked triangle lists in the original hull layout: xyz, normal, material.
export function buildFast09(high=true){
 const a=[];const lerp=(u,v,t)=>u+(v-u)*t;
 function tri(p,q,r,m){const ax=q[0]-p[0],ay=q[1]-p[1],az=q[2]-p[2],bx=r[0]-p[0],by=r[1]-p[1],bz=r[2]-p[2],nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,len=Math.hypot(nx,ny,nz);if(len<1e-8)return;for(const v of [p,q,r])a.push(...v,nx/len,ny/len,nz/len,m)}
 const quad=(p,q,r,s,m)=>{tri(p,q,r,m);tri(p,r,s,m)};
 function cap(poly,m,rev=false){const mid=poly.reduce((s,p)=>s.map((v,i)=>v+p[i]/poly.length),[0,0,0]);for(let j=0;j<poly.length;j++){const p=poly[j],q=poly[(j+1)%poly.length];if(rev)tri(mid,q,p,m);else tri(mid,p,q,m)}}
 function bridge(r1,r2,m){for(let j=0;j<r1.length;j++)quad(r1[j],r1[(j+1)%r1.length],r2[(j+1)%r1.length],r2[j],typeof m==='function'?m(j):m)}
 function spine(rows,m){const pts=[[-.62,-1],[.62,-1],[1,-.38],[1,.42],[.62,.90],[0,1],[-.62,.90],[-1,.42],[-1,-.38]],rings=rows.map(([z,x,y,w,h])=>pts.map(([xx,yy])=>[x+w*xx,y+h*yy,z]));for(let j=1;j<rings.length;j++)bridge(rings[j-1],rings[j],m);cap(rings[0],0,true);cap(rings.at(-1),0)}
 function fin(side,x,profile,thick,m,flare=0){const row=k=>profile.map(([y,z,w])=>[side*(x+Math.max(0,-y-.18)*flare)+k*thick*(w??1),y,z]);const r1=row(-1),r2=row(1);cap(r1,m,true);cap(r2,m);bridge(r1,r2,j=>j===1?1:2)}
 // Flexible paneling is intentionally absent: the four wing spars and fuselage are rigid.
 // Each wing is a tapered airfoil with a cranked leading edge, stepped inner shoulder,
 // two separate outer plating runs and the dark notch behind the trailing fillet.
 const stations=[
 // span, bow edge, aft edge, shoulder height, airfoil height
 [.32,.84,-.77,.15,.18],[.72,1.03,-1.13,.24,.21],[1.16,.82,-1.20,.28,.145],
 [1.59,.42,-.72,.22,.13],[2.08,.36,-.98,.15,.11],[3.43,-.29,-1.31,.09,.082],
 [4.35,-.77,-1.45,.055,.052],[4.91,-1.17,-1.39,.0,.024]
 ];
 const run=[0,.12,.36,.75,1],upper=[-.12,.76,1,.61,-.12],lower=[-.12,-.56,-.72,-.55,-.12];
 for(const s of [-1,1]){
  const at=(i,k,u,top=true,lift=0)=>{const v=stations[i],w=stations[Math.min(i+1,stations.length-1)],x=lerp(v[0],w[0],k),zf=lerp(v[1],w[1],k),zr=lerp(v[2],w[2],k),y=lerp(v[3],w[3],k),h=lerp(v[4],w[4],k);let n=0;while(n<run.length-2&&u>run[n+1])n++;let k1=(u-run[n])/(run[n+1]-run[n]),v1=top?upper:lower;return [x*s,y+h*lerp(v1[n],v1[n+1],k1)+lift,lerp(zf,zr,u)]};
  const panel=(i,k0,k1,u0,u1,m,top=true,lift=.005)=>quad(at(i,k0,u0,top,lift),at(i,k1,u0,top,lift),at(i,k1,u1,top,lift),at(i,k0,u1,top,lift),m);
  for(let j=0;j<stations.length-1;j++)for(let n=0;n<run.length-1;n++){panel(j,0,1,run[n],run[n+1],n===0?1:(n===2&&j%3===2?0:2),true,0);panel(j,0,1,run[n],run[n+1],n===0?2:0,false,0)}
  for(const i of [0,stations.length-1]){let pp=run.map(u=>at(i,0,u,true));pp.push(...run.slice(1,4).reverse().map(u=>at(i,0,u,false)));cap(pp,2)}
  for(let j=1;j<7;j++){
   // Narrow leading-edge facet, gunmetal as opposed to a white stripe.
   if(high||j>=3)panel(j,.026,.966,.10,.142,j===1||j===4?2:1,true,.009);
   if(high){panel(j,.14,.86,.53,.71,j%2===0?0:2,true,.009);panel(j,.16,.84,.72,.746,0,true,.009);
    panel(j,.11,.15,.18,.34,0,true,.008);panel(j,.21,.25,.18,.28,0,true,.008);
    if(j<5)panel(j,.57,.65,.18,.20,1,true,.010);
   }
  }
  // Navigation lights are embedded in each outboard leading edge; no flashlight or halos.
  panel(6,.20,.60,.007,.092,4,true,.014);panel(6,.20,.60,.007,.12,4,false,-.012);
 }
 // Faceted central spine and armored dorsal instrument deck. Anti-glare visor & narrow metal frame.
 spine([[-1.42,0,-.01,.29,.18],[-1.15,0,.01,.49,.32],[-.66,0,.06,.57,.38],[-.01,0,.09,.55,.30],[.63,0,.08,.46,.26],[1.18,0,.045,.28,.18],[1.62,0,-.01,.03,.035]],j=>j===4||j===5?1:j===3||j===6?2:0);
 spine([[-.83,0,.32,.15,.09],[-.59,0,.37,.29,.13],[-.09,0,.37,.33,.17],[.39,0,.29,.25,.18],[.71,0,.24,.065,.05]],j=>j===4||j===5?2:0);
 for(const s of [-1,1]){
  // Leading shoulder armor overlaps the center-wing joint as in the sketch.
  spine([[-.86,s*.51,.18,.14,.12],[-.60,s*.60,.24,.22,.16],[.33,s*.63,.25,.15,.105],[.76,s*.57,.20,.045,.037]],j=>j===4||j===5?1:2);
  // Small local drives under the wing roots: bell, recessed dark bore & emissive core.
  let cnt=high?12:8;let ring=(z,x,y,rx,ry)=>Array.from({length:cnt},(_,j)=>[x+rx*Math.cos(j*Math.PI*2/cnt),y+ry*Math.sin(j*Math.PI*2/cnt),z]);
  let rows=[[-1.28,.19,.15],[-1.14,.245,.19],[-.80,.28,.23],[-.36,.23,.175],[.26,.13,.115],[.41,.03,.06]].map(([z,rx,ry])=>ring(z,s*.61,-.21,rx,ry));
  for(let i=1;i<rows.length;i++)bridge(rows[i-1],rows[i],i===1?1:i===3?2:0);
  let lip=ring(-1.30,s*.61,-.21,.172,.127),core=ring(-1.19,s*.61,-.21,.124,.076);
  bridge(rows[0],lip,1);bridge(lip,core,0);cap(core,4);cap(rows.at(-1),0);
  // Pair of long, raked ventral stabilisers with an actual sharp tip; very small forward beacon.
  fin(s,.42,[[-.08,-.60,1],[-.12,.49,1],[-.29,.78,.87],[-1.08,1.18,.16],[-.84,.61,.35]],.077,2,.19);
  if(high){fin(s,.422,[[-.28,-.1,1],[-.27,.39,1],[-.75,.79,.4],[-.64,.48,.55]],.084,0,.19);
  fin(s,.425,[[-.74,.79,.63],[-.76,.86,.61],[-.86,.94,.5],[-.84,.86,.5]],.091,4,.19)}
  // Keel service fairings provide an angular belly, no floating geometry.
  spine([[-.49,s*.30,-.25,.10,.08],[-.17,s*.30,-.29,.13,.09],[.63,s*.27,-.20,.075,.09],[.93,s*.22,-.11,.03,.03]],0);
 }
 // One dorsal stabiliser, black center panel with a cool bevel on its leading edge.
 fin(1,0,[[.25,-1.29,1],[.94,-1.27,.35],[.88,-1.08,.35],[.39,-.42,1],[.27,-.34,1]],.062,2);
 if(high)fin(1,0,[[.39,-1.17,1],[.81,-1.18,.43],[.77,-1.09,.43],[.43,-.65,1]],.070,0);
 return new Float32Array(a);
}
// Two authored flight lanes. x/y are original S09 panel-space positions; depth uses its perspective.
// Positions and angular velocities are analytic, continuous and phase-independent of frame rate.
export const fast09Lanes=[
 {id:'s09-swift-a',seed:911,z:25,k:.50,phase:.62,f:.47,h:.31},
 {id:'s09-swift-b',seed:929,z:39.6,k:.43,phase:3.03,f:.33,h:.43}
];
export function fast09Pose(i,t,portrait){const a=fast09Lanes[i],p=t*a.f+a.phase,q=t*a.h+a.phase*1.618;
 const x=i?(portrait?.60:.54)+.12*Math.sin(p)+.022*Math.cos(q):(portrait?-.31:-.20)+.24*Math.sin(p)+.035*Math.sin(q);
 const y=i?(portrait?.062:.048)+.051*Math.cos(q)-.012*Math.sin(p):(portrait?.302:.298)+.057*Math.sin(q)-.023*Math.cos(p);
 return [x,y,a.z+.30*Math.sin(q),a.k,.43+.19*Math.sin(q),i?.63+.18*Math.cos(p):-.43+.21*Math.cos(p),i?-.22+.27*Math.sin(p):.15+.34*Math.sin(q),i?.50:.72];
}
