import {createCreature} from './creator.mjs';
const results=[];
for(let count of [4,6])for(let big of [false,true]){
 let m=createCreature(count,big);let r={count,big,sourceCount:m.sourceCount,sourcePieces:m.sourcePieces,instances:m.visibleInstances,draws:m.instances.length,triangles:m.renderTriangles,actions:{}};
 for(let action of ['idle','walk','run','attack']){
 let lo=1e9,hi=-1e9,minSupport=count,maxErr=0,maxSlide=0,maxFlex=0,minReach=1e9,previous=[],meshMin=Infinity,stanceGap=0;
 const dur=action==='attack'?1.30:action==='run'?.76:1.45;
 for(let f=0;f<=180;f++){
  const s=m.pose(f/180*dur,action);
  for(let i=0;i<s.length;i++){const x=s[i],distance=(a,b)=>Math.hypot(...a.map((v,j)=>v-b[j]));maxErr=Math.max(maxErr,Math.abs(distance(x.hip,x.knee)-x.l1),Math.abs(distance(x.knee,x.ankle)-x.l2));minReach=Math.min(minReach,x.l1+x.l2-distance(x.hip,x.ankle));const old=previous[i];const world=[...x.ankle];world[2]+=x.rootZ;if(old?.stance&&x.stance)maxSlide=Math.max(maxSlide,distance(world,old.world));x.world=world;maxFlex=Math.max(maxFlex,x.flex)}
  previous=s;minSupport=Math.min(minSupport,s.filter(x=>x.stance).length);
  if(f%15===0){let feet=m.auditFeet();for(let i=0;i<feet.length;i++){meshMin=Math.min(meshMin,feet[i].minY);if(s[i].stance)stanceGap=Math.max(stanceGap,Math.abs(feet[i].minY))}}
 }
 r.actions[action]={samples:181,minSupport,maxErr,maxSlide,maxFlex,minReach,meshMin,stanceGap}; 
 }results.push(r);console.log(JSON.stringify(r));
}
