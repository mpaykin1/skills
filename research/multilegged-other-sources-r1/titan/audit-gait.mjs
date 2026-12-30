import * as T from 'three';import {restRaw,mobProfile,solveIK,footPath,attackFoot,attackBody} from './gait.mjs';const V=(x,y,z)=>new T.Vector3(x,y,z);
const output=[];for(const count of [4,6])for(const key of ['base','siege','scout'])for(const act of ['idle','walk','run','attack']){
 const p=mobProfile(count,key),v=p.v,fast=act==='run',attacking=act==='attack',idle=act==='idle',duration=attacking?1.48:(fast?.77:1.48)/v.speed,duty=fast?.65:p.walkDuty,stride=idle||attacking?0:(fast?.225:.16)*v.speed;
 let minReach=1e9,minStretch=1e9,maxLenErr=0,minSupport=count,maxStanceDrift=0,prior=new Map();
 for(let k=0;k<=600;k++){let t=k/600*duration,cycle=idle?0:t/duration,ab=attacking?attackBody(cycle,v):null,height=ab?ab.y:v.height+(idle?.004:.009)*Math.sin(t*2*Math.PI/duration*2),rotation=new T.Euler(ab?ab.pitch:0,0,ab?ab.weight:idle?0:.012*Math.sin(cycle*Math.PI*2));let support=0;
 for(let row=0;row<p.rows.length;row++)for(let s=0;s<2;s++){let side=s?1:-1,scale=p.scales[row],sc=V(1.07*(key==='siege'?1.08:1),scale,1.22*(key==='siege'?1.08:1)),rest=restRaw[side].map(x=>V(x[0],x[1]-(side===-1?.008819580078125:0),x[2]).multiply(sc)),L1=rest[0].distanceTo(rest[1]),L2=rest[1].distanceTo(rest[2]),phase=count===4&&fast?((row+s)%2)*.5:p.phases[row][s],path=idle?{z:0,y:0,stance:true}:attacking?attackFoot(cycle,row,s,count):footPath(cycle,phase,duty,stride,fast?.082:.057),hip=V(side*p.widths[row],-.008,p.rows[row]).applyEuler(rotation).add(V(0,height,ab?ab.z:0)),ankle=V(side*(p.feet[row]+(path.x||0)),rest[2].y+path.y,p.rows[row]+path.z+(row===0?.028:row===p.rows.length-1?-.029:0));let d=hip.distanceTo(ankle);
 if(d>=L1+L2||d<=Math.abs(L1-L2)){console.error(count,key,act,k,row,side,'d',d,L1+L2);process.exit(1)}
 let knee=V(...solveIK(hip.toArray(),ankle.toArray(),L1,L2,[side,.38,row===0?.32:row===p.rows.length-1?-.32:0]));maxLenErr=Math.max(maxLenErr,Math.abs(hip.distanceTo(knee)-L1),Math.abs(knee.distanceTo(ankle)-L2));minReach=Math.min(minReach,(L1+L2)-d);minStretch=Math.min(minStretch,d-Math.abs(L1-L2));
 if(path.stance)support++;let world=ankle.clone().add(V(0,0,cycle*stride));let tag=row+':'+side,old=prior.get(tag);if(old?.stance&&path.stance)maxStanceDrift=Math.max(maxStanceDrift,world.distanceTo(old.world));prior.set(tag,{world,stance:path.stance});}
 minSupport=Math.min(minSupport,support);}
 output.push({count,key,act,samples:601,minReach,minStretch,maxLenErr,minSupport,maxStanceDrift});
}
console.log(JSON.stringify(output,null,2))
