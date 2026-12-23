// Batch-geometry adapter for Three.js games using triangle/quad callbacks.
// The autonomous Bullet Car build embeds the same algorithm directly.
import {fieldHash} from './road-surface.mjs';
export function organicBatchTile({seed=1,tri,quadB}) {
 const P={seed};
 const bcaHash=(a,b,c)=>fieldHash(c,a,b);
 // Each map cell keeps its original walkable footprint. Shared seam samples are keyed
 // by world row/column, so neighbouring chunks do not acquire mismatched random edges.
 return function tile(B,x0,x1,z0,z1,y,col,k=1,row=0,column=0,kind=1){
  const H=(a,b,c)=>bcaHash(a*31+c*7,b*37-c*11,P.seed^0x67934a21),w=x1-x0,d=z1-z0,
   midX=(x0+x1)*.5,midZ=(z0+z1)*.5,
   chip=(a,b,c)=>.055+.12*H(a,b,c),gap=(a,b,c)=>.008+.023*H(a,b,c),
   left=x0+(H(column,row,21)-.5)*.15+gap(column,row,22),
   right=x1+(H(column+1,row,21)-.5)*.15-gap(column+1,row,22),
   front=z0+(H(column,row,23)-.5)*.14+gap(column,row,24),
   back=z1+(H(column,row-1,23)-.5)*.14-gap(column,row-1,24),
   a=chip(column,row,1),b=chip(column,row-1,2),c=chip(column+1,row-1,3),d0=chip(column+1,row,4),
   outline=[[x0+a,z0],[x0,z0+a],[left,midZ],[x0,z1-b],[x0+b,z1],
    [midX,back],[x1-c,z1],[x1,z1-c],[right,midZ],[x1,z0+d0],[x1-d0,z0],[midX,front]],
   tiltX=(H(column,row,41)-.5)*.032,tiltZ=(H(column,row,42)-.5)*.032,
   V=([x,z],lift=0)=>[x,y+tiltX*(x-midX)/w+tiltZ*(z-midZ)/d+lift,z],
   centre=[midX+(H(column,row,43)-.5)*.11,y-.003,midZ+(H(column,row,44)-.5)*.11];
  for(let i=0;i<outline.length;i++)tri(B,centre,V(outline[i]),V(outline[(i+1)%outline.length]),col,k*(.94+.10*H(column,row,60+i)));
  // A few broken vertical lips expose the slab thickness without costly full bevels.
  if((kind===1||kind===2)&&row%3===0)for(const i of [0,3,6,9]){
   const p=V(outline[i]),q=V(outline[(i+1)%outline.length]);
   quadB(B,p,q,[q[0],q[1]-.045,q[2]],[p[0],p[1]-.045,p[2]],kind===2?0x48463b:0x34312b,.86);
  }
  // Branching dark fissures start at a chipped joint, with aggregate and damp moss nearby.
  if((kind===1||kind===2)&&H(column,row,71)<(kind===1?.46:.31)){
   const start=outline[(Math.floor(H(column,row,72)*4)*3)%outline.length],dx=centre[0]-start[0],dz=centre[2]-start[1],
    joints=[[start[0],start[1]],[start[0]+dx*.27+(H(column,row,73)-.5)*.22,start[1]+dz*.31],
      [start[0]+dx*.60+(H(column,row,74)-.5)*.17,start[1]+dz*.63],[centre[0],centre[2]]];
   const fissure=(u,v,width)=>{const vx=v[0]-u[0],vz=v[1]-u[1],s=width/(Math.hypot(vx,vz)||1),nx=-vz*s,nz=vx*s;
    quadB(B,[u[0]-nx,y+.025,u[1]-nz],[v[0]-nx*.6,y+.025,v[1]-nz*.6],
      [v[0]+nx*.6,y+.025,v[1]+nz*.6],[u[0]+nx,y+.025,u[1]+nz],0x292723,.91);};
   for(let i=0;i<3;i++)fissure(joints[i],joints[i+1],.013+.008*H(column,row,80+i));
   if(H(column,row,90)>.34)fissure(joints[1],[joints[1][0]+dz*.19,joints[1][1]-dx*.23],.008);
   if(kind===2&&H(column,row,91)>.36){const p=joints[0];tri(B,[p[0]-.046,y+.027,p[1]-.04],[p[0]+.035,y+.029,p[1]],[p[0]+.018,y+.027,p[1]+.073],0x384331);}
  }
  if((row+column)%4===0){const p=outline[(row*3+column*7+12000)%outline.length];
   tri(B,[p[0]-.031,y+.018,p[1]-.014],[p[0]+.034,y+.020,p[1]+.013],[p[0]-.005,y+.019,p[1]+.047],kind===2?0xaaa18a:0x898172,.82);}
 }
}
