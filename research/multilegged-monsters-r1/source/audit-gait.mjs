import {profiles,footPath,solveIK} from './gait.mjs';
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const result=[];
for(const c of [4,6])for(const mode of ['idle','walk','run']){
 const pr=profiles[c],idle=mode==='idle',fast=mode==='run',duration=fast?.62:1.22,duty=fast?.55:pr.walkDuty,stride=idle?0:fast?.32:.22,lift=fast?.1:.075;
 let prev=[],err=0,slide=0,minSupport=c,maxLift=0,minReach=10,minDistance=10,angles=[10,-10];
 for(let f=0;f<=1000;f++){
  const t=f/500*duration,cycle=idle?0:t/duration,height=.365+(idle?.006:.013)*Math.sin(t*2*Math.PI/duration*2),rz=idle?0:.022*Math.sin(cycle*Math.PI*2);
  let current=[];
  for(let row=0;row<pr.rows.length;row++)for(let s=0;s<2;s++){
   const side=s?1:-1,scale=pr.scales[row],phase=c===4&&fast?((row+s)%2)*.5:pr.phases[row][s];
   const l1=Math.hypot(.01,.192,.006)*scale,l2=Math.hypot(.001,.225,.058)*scale;
   const p=idle?{z:0,y:0,stance:true}:footPath(cycle,phase,duty,stride,lift);
   const hip=[side*pr.widths[row]*Math.cos(rz)+.013*Math.sin(rz), side*pr.widths[row]*Math.sin(rz)-.013*Math.cos(rz)+height,pr.rows[row]];
   const ankle=[side*pr.feet[row],.065*scale+p.y,pr.rows[row]+p.z+(row===0?.045:row===pr.rows.length-1?-.035:0)];
   const knee=solveIK(hip,ankle,l1,l2,[side,.26,row===0?.38:row===pr.rows.length-1?-.40:0]);
   err=Math.max(err,Math.abs(dist(hip,knee)-l1),Math.abs(dist(knee,ankle)-l2));minReach=Math.min(minReach,l1+l2-dist(hip,ankle),dist(hip,ankle)-Math.abs(l1-l2));maxLift=Math.max(maxLift,p.y);
   let ang=Math.acos(Math.max(-1,Math.min(1,(l1*l1+l2*l2-dist(hip,ankle)**2)/(2*l1*l2))));angles=[Math.min(angles[0],ang),Math.max(angles[1],ang)];
   const w=ankle.slice();w[2]+=cycle*stride;let old=prev[current.length];if(old?.stance&&p.stance)slide=Math.max(slide,dist(old.world,w));
   current.push({stance:p.stance,world:w,knee,ankle});
  }
  for(let i=0;i<current.length;i++)for(let j=i+1;j<current.length;j++)minDistance=Math.min(minDistance,dist(current[i].ankle,current[j].ankle),dist(current[i].knee,current[j].knee));
  minSupport=Math.min(minSupport,current.filter(x=>x.stance).length);prev=current;
 }
 result.push({count:c,mode,samples:1001,err,slide,minSupport,maxLift,minReach,minDistance,kneeAnglesDeg:angles.map(a=>a*180/Math.PI)});
}
console.log(JSON.stringify(result,null,2));
