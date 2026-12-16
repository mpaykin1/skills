// Original browser locomotion adapter; no learned inference or synthetic frames.
// Distances must be the actual collision-resolved physical displacement.
export function createPhaseGait({walkSpeed,runSpeed,walkStride,runStride,frames=12,hysteresis=.16,minDwell=.12,canSwitch=()=>true}){
  if(typeof canSwitch!=='function'||![walkSpeed,runSpeed,walkStride,runStride,frames,hysteresis,minDwell].every(Number.isFinite)||!(walkSpeed>0&&runSpeed>walkSpeed&&walkStride>0&&runStride>0&&Number.isInteger(frames)&&frames>0&&hysteresis>=0&&2*hysteresis<runSpeed-walkSpeed&&minDwell>=0))throw Error('Invalid gait profile');
  const midpoint=(walkSpeed+runSpeed)/2;
  let clip=null,changedAt=-Infinity;
  return {
    step({distance,dt,phase,now,previousAction}){
      if(![distance,dt,phase,now].every(Number.isFinite)||distance<0||dt<=0||phase<0||phase>=1)throw Error('Invalid gait step');
      const speed=distance/dt;
      if(distance<=1e-6){clip=null;return {action:'idle',phase};}
      if(!clip||!['walk','run'].includes(previousAction)){clip=speed>=midpoint?'run':'walk';changedAt=now;}
      const stride=clip==='run'?runStride:walkStride;
      const next=phase+distance/stride;
      const boundary=Math.floor(next*frames)>Math.floor(phase*frames);
      const desired=clip==='walk'?(speed>=midpoint+hysteresis?'run':'walk'):(speed<=midpoint-hysteresis?'walk':'run');
      const wrapped=next-Math.floor(next);
      if(desired!==clip&&boundary&&now-changedAt>=minDwell&&canSwitch(clip,desired,phase,wrapped)){clip=desired;changedAt=now;}
      return {action:clip,phase:wrapped,frame:Math.min(frames-1,Math.floor(wrapped*frames))};
    },
    reset(){clip=null;changedAt=-Infinity;}
  };
}
