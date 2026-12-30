import {clipAction,distance} from './gait.mjs';
let max=0,min=100,kneeMotion=0,checks=0,stanceError=0,minSupport=10;
for(let c of [4,6])for(let a of ['idle','walk','run','attack','jump']){
 let prev;
 for(let k=0;k<=600;k++){
 let t=k/600*(a==='jump'?1.60:a==='attack'?1.46:a==='run'?.76:1.48),pose=clipAction(c,a,t),support=pose.legs.filter(l=>l.stance).length;if(a!=='jump'||!pose.jump.flight)minSupport=Math.min(minSupport,support);if(a==='jump'&&pose.jump.flight&&support!==0)throw Error('air has stance');
 for(let i=0;i<c;i++){let l=pose.legs[i];max=Math.max(max,Math.abs(distance(l.hip,l.knee)-l.l1),Math.abs(distance(l.knee,l.ankle)-l.l2));min=Math.min(min,l.sole);if(prev){let x=prev.legs[i];kneeMotion=Math.max(kneeMotion,distance(l.knee,x.knee));if(l.stance&&x.stance&&['walk','run'].includes(a))stanceError=Math.max(stanceError,Math.abs(l.ankle[2]+l.rootZ-x.ankle[2]-x.rootZ));}checks++}
 prev=pose;
 }
}
if(max>1e-7||min<-.000001||kneeMotion<.0001||stanceError>1e-7||minSupport<2)throw Error(JSON.stringify({max,min,kneeMotion,stanceError,minSupport}));
console.log(JSON.stringify({checks,maxBoneLengthError:max,minFootY:min,largestFrameKneeMovement:kneeMotion,maxPlantedFootSliding:stanceError,minSupport},null,2))
