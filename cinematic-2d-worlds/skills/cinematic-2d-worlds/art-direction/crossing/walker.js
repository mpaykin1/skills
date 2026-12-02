/* One fixed-step world-space kinematic owner for the Lantern fallback. Not Rapier. */
function createWalker(world, opts={}) {
 const rad=.19, height=1.72, step=1/120, speed=.84, accel=4.6, brake=7.5;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)); const bounds=world.bounds;
 const state={x:opts.x??0,z:opts.z??1.4,y:0,vx:0,vz:0,phase:0,dir:2,moving:false,dist:0,contacts:0};
 const solid=world.solids; let acc=0;
 function support(x,z){let y=0;for(const b of world.supports)if(x>=b[0]&&x<=b[3]&&z>=b[2]&&z<=b[5])y=Math.max(y,b[4]);return y}
 function boxesAt(y){return solid.filter(b=>b[4]>y+.035&&b[1]<y+height)}
 function sweep(x,z,dx,dz,y){let hits=0; for(let iter=0;iter<3;iter++){
   if(Math.abs(dx)+Math.abs(dz)<1e-8)break;let best=1,ax=0,sign=0;
   for(const b of boxesAt(y)){
    const lo=[b[0]-rad,b[2]-rad],hi=[b[3]+rad,b[5]+rad],p=[x,z],d=[dx,dz];let enter=-Infinity,exit=Infinity,axis=0,n=0,ok=true;
    for(let j=0;j<2;j++){if(Math.abs(d[j])<1e-10){if(p[j]<=lo[j]+1e-8||p[j]>=hi[j]-1e-8){ok=false;break}}else{const a=(lo[j]-p[j])/d[j],c=(hi[j]-p[j])/d[j],mn=Math.min(a,c),mx=Math.max(a,c);if(mn>enter){enter=mn;axis=j;n=d[j]>0?-1:1}exit=Math.min(exit,mx)}}
    if(ok&&enter>=-1e-7&&enter<=best&&exit>=Math.max(0,enter)){best=Math.max(0,enter);ax=axis;sign=n}
   }
   if(!sign){x+=dx;z+=dz;break}hits++;const retreat=Math.min(best,1e-5/Math.max(Math.hypot(dx,dz),1e-6));const q=Math.max(0,best-retreat);x+=dx*q;z+=dz*q;dx*=1-best;dz*=1-best;if(ax===0)dx=0;else dz=0;
  }return {x:clamp(x,bounds[0]+rad,bounds[2]-rad),z:clamp(z,bounds[1]+rad,bounds[3]-rad),hits};}
 function tick(ix,iz){const l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l}const tx=ix*speed,tz=iz*speed;const approach=(v,t)=>v+clamp(t-v,-(l?accel:brake)*step,(l?accel:brake)*step);state.vx=approach(state.vx,tx);state.vz=approach(state.vz,tz);const oldX=state.x,oldZ=state.z;
  const q=sweep(oldX,oldZ,state.vx*step,state.vz*step,state.y);state.x=q.x;state.z=q.z;state.y=support(q.x,q.z);state.contacts+=q.hits;
  const dx=q.x-oldX,dz=q.z-oldZ,dist=Math.hypot(dx,dz);state.vx=dx/step;state.vz=dz/step;state.dist+=dist;state.phase=(state.phase+dist/(opts.stride??.66))%1;state.moving=dist>1e-5;
  if(state.moving)state.dir=Math.abs(dx)>Math.abs(dz)?(dx>0?1:-1):(dz>0?2:-2);
 }
 state.y=support(state.x,state.z);return {state,advance(dt,x,z){acc=Math.min(.1,acc+Math.max(0,dt));while(acc>=step){tick(x,z);acc-=step}return state},sweep,step};
}
