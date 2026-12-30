import {initialize,createMaterials,build,animate} from './models.mjs';import {jumpTiming,distance} from './gait.mjs';import * as T from 'three';await initialize();
let checks=0,flightFrames=0,groundFrames=0,minAir=Infinity,minY=Infinity,maxContact=0,maxBone=0,maxGroundSlide=0,proof=[];
for(let c of [4,6]){let m=build(c,createMaterials(null));let phaseList=[...Array.from({length:61},(_,i)=>i/60),0.16,.32,.32001,.45,.55,.70,.77999,.78,.88,1.0].sort((a,b)=>a-b);let rows=[],prev=null;
for(let q of phaseList){let p=animate(m,'jump',q*jumpTiming.duration),f=p.jump.flight,tally=p.legs.filter(l=>l.stance).length;let v=new T.Vector3(),mins=[];
 if(f){if(tally!==0)throw Error('flight feet planted');flightFrames++}else{if(tally!==c)throw Error('ground feet unplanted');groundFrames++}
 for(let leg of m.legs){let y=Infinity;for(let {sk} of leg.parts)for(let i=0;i<sk.geometry.attributes.position.count;i++){sk.getVertexPosition(i,v);v.applyMatrix4(sk.matrixWorld);y=Math.min(y,v.y);checks++}mins.push(y);minY=Math.min(minY,y);if(f)minAir=Math.min(minAir,y);else maxContact=Math.max(maxContact,Math.abs(y))}
 for(let l of p.legs)maxBone=Math.max(maxBone,Math.abs(distance(l.hip,l.knee)-l.l1),Math.abs(distance(l.knee,l.ankle)-l.l2));
 if(prev&&!f&&!prev.jump.flight&&p.jump.phase===prev.jump.phase){for(let k=0;k<c;k++)maxGroundSlide=Math.max(maxGroundSlide,Math.abs(p.legs[k].ankle[2]+p.rootZ-prev.legs[k].ankle[2]-prev.rootZ))}prev=p;
 if([0,.16,.32,.45,.55,.70,.78,.88,1].includes(q))rows.push({q,phase:p.jump.phase,bodyY:p.body.y,rootZ:p.rootZ,support:tally,minFoot:Math.min(...mins)});
}
 proof.push({count:c,poses:rows})}
let r={checks,flightFrames,groundFrames,minAir,minY,maxContact,maxBone,maxGroundSlide,proof};
console.log(JSON.stringify(r,null,2));if(minY<-.000001||minAir<=0||maxContact>.000001||maxBone>1e-7||maxGroundSlide>1e-7)process.exitCode=1;
