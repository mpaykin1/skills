// NPC-02 four-step facing transition. No translation or instant facing flip while turning.
const turnDuration22=(N['NPC-02'].clips.turn22.n-1)/N['NPC-02'].clips.turn22.fps;
function drawPatrol22(t){
 const a=patrol,p=[a.x,a.y,a.z];
 if(a.state==='turn22'){
  const elapsed=clamp(t-a.since,0,turnDuration22);
  animated('NPC-02','turn22',p,a.dir>0?elapsed:turnDuration22-elapsed,.64,false,0);return;
 }
 const mode=gaitModes20[a.state]||a.state,clip=N['NPC-02'].clips[mode];if(!clip)return;
 const phase=MOTION20[mode]?a.phase*clip.n/clip.fps:((mode==='stop'||mode==='land15'||mode==='capture')?Math.min(clip.n/clip.fps-1e-5,t-a.since):t-a.since);
 animated('NPC-02',mode,p,phase,.64,a.dir<0,0);
}
// When a capture interrupts a turn the grounded transition is restarted after landing.
function advanceTurn22(a,t,hold,mode){
 if(!a.turnPending||Math.abs(a.vx)>=.005)return false;
 a.vx=0;
 if(a.state==='turn22'){
  if(t-a.since<turnDuration22)return true;
  a.dir*=-1;a.turnPending=false;mode('idle');return true;
 }
 if(t>=a.turnAt&&!hold){mode('turn22');return true;}
 if(a.state!=='land15')mode('idle');return true;
}
