/* Bounded actor-clock playback of real source poses. No world writes or event duplication. */
function createEchoTape(maxFrames=360,maxSeconds=6){
 let mode='idle',t=0,frames=[],index=0,recordTime=0,serial=0;
 const finite=a=>Array.isArray(a)&&a.every(Number.isFinite);
 function toggle(){
  if(mode==='idle'){mode='record';frames=[];t=recordTime=0;index=0;serial++;return mode;}
  if(mode==='record'){if(frames.length<2){mode='idle';frames=[];return mode;}mode='replay';t=0;index=0;return mode;}
  mode='idle';frames=[];t=0;index=0;return mode;
 }
 function tick(dt,sample){
  if(!Number.isFinite(dt)||dt<0||dt>.12)return null;
  if(mode==='record'){
   recordTime+=dt;
   if(!sample||!finite(sample.invView)||sample.invView.length!==16||!finite(sample.pose)||sample.pose.length!==7||!Number.isFinite(sample.aspect)||sample.aspect<=0)return null;
   if(!frames.length||recordTime-frames.at(-1).time>=1/30-1e-7){
    if(frames.length<maxFrames&&recordTime<=maxSeconds)frames.push({time:recordTime,invView:sample.invView.slice(),pose:sample.pose.slice(),aspect:sample.aspect,eye:sample.invView.slice(12,15)});
   }
   if(recordTime>=maxSeconds||frames.length>=maxFrames){if(frames.length>=2){mode='replay';t=0;index=0;}else{mode='idle';frames=[];}}
   return null;
  }
  if(mode!=='replay')return null;
  t+=dt;const target=t+frames[0].time;
  if(target>frames.at(-1).time+1/30){mode='idle';frames=[];index=0;t=0;return null;}
  while(index+1<frames.length&&frames[index+1].time<=target+1e-7)index++;
  const f=frames[index];return {time:f.time,invView:f.invView.slice(),pose:f.pose.slice(),aspect:f.aspect,eye:f.eye.slice(),index};
 }
 return {toggle,tick,stats:()=>({mode,frames:frames.length,index,elapsed:mode==='record'?recordTime:t,serial,first:frames[0]?.eye??null,last:frames.at(-1)?.eye??null,bytes:frames.length*28*8}),stop:()=>{mode='idle';frames=[];t=0;index=0;}};
}
