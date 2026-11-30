// Route one resolved physics state into the existing single-clip hybrid binders.
// No RAF, physics mutation, secondary mixer, interpolated sprite or root translation.
export function createFelinePoseClock(assetId,rigSha256,clips,review){
 const names=['idle','walk','trot','gallop','crouch','flight','land'];
 if(review?.assetId!==assetId||review.rigSha256!==rigSha256||review.rootLocalReviewed!==true||review.seamsReviewed!==true||review.sameIdentityReviewed!==true||![60,120].includes(review.hz))throw Error('reviewed root-local clips and seams required');
 for(const name of names){const c=clips[name];if(c?.manifest?.assetId!==assetId||c.manifest.source_sha256!==rigSha256||c.manifest.clips?.length!==1||!c.manifest.feline||c.manifest.clips[0].name!==name||c.manifest.clips[0].loop!==['idle','walk','trot','gallop'].includes(name)||typeof c.binder?.sample!=='function'||typeof c.setVisible!=='function'||!(c.manifest.clips[0].duration>0)||review.clipRootLocal?.[name]!==true)throw Error('missing verified clip: '+name);}
 let last=-1,active=null,start=0;
 return {sample(state){if(!Number.isSafeInteger(state?.tick)||state.tick<=last)throw Error('consume each resolved physics state once');last=state.tick;
  const name=state.stage==='ground'?state.gait:state.stage,c=clips[name];if(!names.includes(name)||!c)throw Error('unmapped action');
  if(active!==name){for(const n of names)clips[n].setVisible(n===name);active=name;start=state.tick;}
  const cl=c.manifest.clips[0],t=state.stage==='ground'?(name==='idle'?(state.tick-start)/review.hz:state.phase*cl.duration):Math.min(cl.duration,state.stageElapsedS);
  if(![60,120].includes(review.hz)||!Number.isFinite(t)||t<0)throw Error('invalid shared pose time');
  return {name,pose:c.binder.sample(t),events:state.events};
 },reset(){last=-1;active=null;for(const n of names)clips[n].setVisible(false);}};
}
