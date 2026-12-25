// All planetary tree instances use the same foliage factory; vitality remains a pure ledger view.
 let foliageStamp=null,windValue=1;const foliageWind=[.8,.6];
 function foliageInitial(){
  const latest=lastTreeTransition(cached,'tree');
  return latest && state.pending.some(p=>p.id.startsWith(latest.eventId+':'))?latest.from:treeVitality(cached,'tree');
 }
 function syncTreeFoliage(){
  const latest=lastTreeTransition(cached,'tree'),eventId=latest?.eventId;
  const pending=eventId&&state.pending.some(p=>p.id.startsWith(eventId+':'));
  const playing=Boolean(pending&&clip&&clip.job.id.startsWith(eventId+':'));
  const tag=(eventId??'initial')+(playing?':playing':pending?':queued':':settled');
  if(tag===foliageStamp)return;
  if(playing)forest.setVitality('tree',latest.to,{from:latest.from,seconds:clip.duration});
  else if(eventId&&foliageStamp===eventId+':playing'){
   // The same rendered clip just settled. Its suspended falling leaves still need to land.
  }else forest.setVitality('tree',pending?latest.from:(latest?.to??treeVitality(cached,'tree')));
  foliageStamp=tag;
 }
 function stepTreeFoliage(dt,t){
  const gust=clip?.key==='inspect_tree'||clip?.key==='stone_near_tree'?1.42:1;
  if(Math.abs(windValue-gust)>.005){
   windValue+=(gust-windValue)*(1-Math.exp(-dt*4));forest.setWind(foliageWind,windValue);
  }
  forest.frame(dt,t,camera);
 }
