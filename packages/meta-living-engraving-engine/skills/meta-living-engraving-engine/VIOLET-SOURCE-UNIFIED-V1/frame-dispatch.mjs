// One actual frame at a time. New user input updates exactly the latest requested phase.
// No scene data, geometry, shader, asset, or animation function is changed.
export function makeVioletFrameDispatch(pacer,render,markComplete){
 let serial=0,latest=null,completed=null,pending=null;
 function report(){
  if(!pacer.enabled)return true;
  const free=pacer.canSubmit(),p=pacer.probe().lastCompleted;
  if(p&&(!completed||p.id>completed.id)){completed={id:p.id,t:p.phase};markComplete(completed);}
  return free;
 }
 function flush(){
  if(!pending||!report())return false;
  const q=pending;pending=null;
  if(pacer.enabled)pacer.submit(()=>render(q.t),{kind:'live',ready:true,id:q.id,phase:q.t});
  else {render(q.t);completed={id:q.id,t:q.t};markComplete(completed);}
  return true;
 }
 function request(t){if(!Number.isFinite(t))throw Error('INVALID_QA_INPUT: nonfinite frame time');latest={id:++serial,t};pending=latest;flush();return latest.id;}
 function hasPending(){return !!pending;}
 function contextRestored(){pacer.contextRestored();completed=null;}
 async function awaitPresented({t=null,timeout=180000}={}){
  const expected=latest;if(!expected)throw Error('no source draw requested');if(t!==null&&(!Number.isFinite(t)||t!==expected.t))throw Error('INVALID_QA_INPUT: wrong expected phase');
  const deadline=performance.now()+timeout;
  while(performance.now()<deadline){report();flush();if(completed&&completed.id>=expected.id){if(t!==null&&completed.t!==t)throw Error('requested frozen frame superseded');return {...completed};}await new Promise(resolve=>setTimeout(resolve,32));}
  throw Error('ACTUAL_GPU_PRESENTATION_TIMEOUT');
 }
 function probe(){return {latest:latest?{...latest}:null,completed:completed?{...completed}:null,pending:pending?{...pending}:null,pacer:pacer.probe()};}
 return {request,flush,report,hasPending,contextRestored,awaitPresented,probe};
}
