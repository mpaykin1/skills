// Exact frame submission backpressure. This never modifies a scene, shader, camera, render target, geometry or material.
// CPU worker installation may continue in live mode; actual texture uploads only occur in the next full draw after the outstanding fence.
// QA can hold one sequential worker install while both identical-time shadow-settlement draws complete.
export function makeMaterialCommitGate(){let depth=0,queue=[];function run(fn){if(depth){queue.push(fn);return false;}fn();return true;}function hold(){depth++;let released=false;return ()=>{if(released)return;released=true;if(--depth===0){const pending=queue;queue=[];for(const fn of pending)run(fn);}};}return{run,hold,held:()=>depth>0,probe:()=>({holdDepth:depth,pendingCommits:queue.length})};}
export function makeGpuFramePacer(gl,{enabled=true,now=()=>performance.now(),sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms)),deadlineMS=60000}={}){
 const supported=!!(gl&&typeof gl.fenceSync==='function'&&typeof gl.clientWaitSync==='function'&&typeof gl.deleteSync==='function'&&typeof gl.flush==='function');
 const active=enabled&&supported,state={enabled:active,supported,mode:active?'one-completed-actual-frame':'legacy',submitted:0,completed:0,failed:false,outstanding:0,maximumOutstanding:0,blocked:null,timeoutEvents:0,firstActualCompleteMS:null,firstLiveCompleteMS:null,qualityReadyLiveCompleteMS:null,qualityReadyLivePresented:false,lastSubmitted:null,lastCompleted:null,contextRestores:0};
 let pending=null,failed=false,lastPoll=-Infinity;const begun=now();const elapsed=()=>now()-begun;
 function clearSync(){if(!pending)return;try{gl.deleteSync(pending.sync);}catch{}pending=null;state.outstanding=0;}
 function fail(reason){failed=true;state.failed=true;state.blocked=reason;clearSync();}
 function poll(force=false){if(!active)return true;if(failed)return false;if(!pending)return true;const t=now();if(!force&&state.blocked==='GPU_QUEUE_TIMEOUT'&&t-lastPoll<250)return false;lastPoll=t;
  let r;try{r=gl.clientWaitSync(pending.sync,0,0);}catch(e){fail('GPU_FENCE_WAIT_EXCEPTION');return false;}
  if(r===gl.ALREADY_SIGNALED||r===gl.CONDITION_SATISFIED){const m=pending.meta,ms=elapsed(),delay=t-pending.at;clearSync();state.completed++;state.lastCompleted={...m,completedMS:ms,fenceDelayMS:delay};if(state.firstActualCompleteMS===null)state.firstActualCompleteMS=ms;if(m.kind==='live'&&state.firstLiveCompleteMS===null)state.firstLiveCompleteMS=ms;if(m.kind==='live'&&m.ready&&!state.qualityReadyLivePresented){state.qualityReadyLivePresented=true;state.qualityReadyLiveCompleteMS=ms;}state.blocked=null;return true;}
  if(r===gl.WAIT_FAILED){fail('GPU_FENCE_WAIT_FAILED');return false;}
  if(t-pending.at>=deadlineMS&&state.blocked!=='GPU_QUEUE_TIMEOUT'){state.blocked='GPU_QUEUE_TIMEOUT';state.timeoutEvents++;}return false;
 }
 function canSubmit(){return !active||poll();}
 function submit(draw,meta={}){if(!active)return draw();if(!canSubmit())throw Error('GPU outstanding actual frame; no second submission');const result=draw(),at=now();let sync;try{sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);}catch(e){fail('GPU_FENCE_CREATE_EXCEPTION');throw Error(state.blocked);}if(!sync){fail('GPU_FENCE_CREATE_FAILED');throw Error(state.blocked);}pending={sync,meta:{...meta},at};state.submitted++;state.outstanding=1;state.maximumOutstanding=Math.max(state.maximumOutstanding,state.outstanding);state.lastSubmitted={...meta,submittedMS:elapsed()};try{gl.flush();}catch(e){fail('GPU_FLUSH_FAILED');throw Error(state.blocked);}return result;}
 async function settle(){if(!active)return true;while(!poll(true)){if(failed||state.blocked==='GPU_QUEUE_TIMEOUT')throw Error(state.blocked||'GPU_FRAME_SETTLE_FAILED');await sleep(16);}return true;}
 function contextRestored(){if(!active)return;clearSync();failed=false;state.failed=false;state.blocked=null;state.contextRestores++;state.firstActualCompleteMS=null;state.firstLiveCompleteMS=null;state.qualityReadyLiveCompleteMS=null;state.qualityReadyLivePresented=false;lastPoll=-Infinity;}
 return{enabled:active,state,canSubmit,submit,settle,contextRestored,probe:()=>({...state,lastSubmitted:state.lastSubmitted?{...state.lastSubmitted}:null,lastCompleted:state.lastCompleted?{...state.lastCompleted}:null})};
}
