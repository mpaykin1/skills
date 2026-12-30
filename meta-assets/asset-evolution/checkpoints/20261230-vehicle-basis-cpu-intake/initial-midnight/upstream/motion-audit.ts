import fs from 'node:fs';
import {Quaternion,Vector3} from 'three';
import {poseArms,restingArm,steeringRotation} from './src/render/articulation';
import {cars} from './src/sim/cars';
import {seat} from './src/sim/seat';
import {clamp,smooth,damp} from './src/sim/math';
// Original source controller animate extension/gear-lever equations, exercised
// with a designated numeric steering/shift input, not a recorded gameplay clip.
function move(d:Float32Array,a:number,p:Vector3){return p.clone().applyQuaternion(new Quaternion(d[a],d[a+1],d[a+2],d[a+3])).add(new Vector3(d[a+4],d[a+5],d[a+6]))}
let rows=[];
for(let spec of cars){
 let eyes=seat(spec),dt=1/120,actionTime=0,extension=0,leverX=-.034,leverZ=-.049,leverGear=1,peakUpper=0,peakLower=0,peakElbowGap=0,peakWristGap=0,invalid=0,active=0,above=0;
 const out=new Float32Array(48);
 for(let j=0;j<=1200;j++){
  const t=j*dt,gear=1+(Math.floor(t/1.4)%spec.gears.length);
  if(leverGear!==gear){leverGear=gear;actionTime=.282}
  actionTime=Math.max(0,actionTime-dt);
  const onStick=actionTime>.051;extension=clamp(extension+dt*(onStick?8.986:-6.14));const reach=smooth(0,1,extension);
  const slot=gear<0?spec.gears.length+1:gear,aimX=.034*(Math.floor((slot-1)/2)-1),aimZ=slot%2?-.049:.049;
  if(actionTime<.189){const same=Math.abs(leverX-aimX)<.004;if(Math.abs(leverZ)<.008||same)leverX=damp(leverX,aimX,62,dt);leverZ=damp(leverZ,same?aimZ:0,58,dt)}
  const steer=.5*Math.sin(t*1.25);poseArms(out,0,{steer,reach,leverX,leverZ} as any,eyes);
  if(reach>.03)active++;
  if(!out.every(Number.isFinite))invalid++;
  for(let i=0;i<2;i++){let at=i*24,rest=restingArm(i===0?-1:1);
    let shoulder=move(out,at+16,rest.shoulder),elbowU=move(out,at+16,rest.elbow),wristL=move(out,at+8,rest.wrist),elbowL=move(out,at+8,rest.elbow),wristH=move(out,at,rest.wrist);
    peakUpper=Math.max(peakUpper,Math.abs(shoulder.distanceTo(elbowU)-rest.upper));peakLower=Math.max(peakLower,Math.abs(wristL.distanceTo(elbowL)-rest.lower));
    let gap=elbowU.distanceTo(elbowL);peakElbowGap=Math.max(peakElbowGap,gap);peakWristGap=Math.max(peakWristGap,wristL.distanceTo(wristH));if(gap>.001)above++;
  }
 }
 rows.push({family:spec.id,poses:1201,steeringRange:[-.5,.5],reachActive:active,upperMaxLengthErrorM:peakUpper,lowerMaxLengthErrorM:peakLower,elbowJoinGapMaxM:peakElbowGap,wristJoinGapMaxM:peakWristGap,elbowGapOver1mm:above,invalid});
}
fs.writeFileSync('motion-receipt.json',JSON.stringify({source:'Original Initial Midnight poseArms plus source gear action equations; real Three JS CPU, deterministic test input, not gameplay or source mesh motion validation',rows},null,2));
console.log(rows);
