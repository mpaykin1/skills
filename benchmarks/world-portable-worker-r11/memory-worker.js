/* In-memory Worker facade for verified, self-contained owner texture worker.
   No network, Blob, object URL, Worker, or reconstruction of missing source. */
(function(g){'use strict';
function makeMemoryWorker(source,{expectedLength=7747,schedule=fn=>setTimeout(fn,0),cancel=id=>clearTimeout(id)}={}){
 if(typeof source!=='string'||source.length!==expectedLength||!source.includes('self.onmessage')||!source.includes('self.postMessage')||/\b(?:importScripts|fetch|XMLHttpRequest|Worker|Blob)\s*\(/.test(source))throw Error('verified self-contained worker source required');
 let ended=false,busy=false,pending=null,timer=null;
 const worker={onmessage:null,onerror:null,postMessage(job){
  if(ended)throw Error('memory worker terminated');if(busy)throw Error('memory worker accepts one queued job');
  if(!job||typeof job.role!=='string'||!Number.isInteger(job.seed)||!Number.isInteger(job.size)||job.size<2||job.size>768)throw Error('invalid material job');
  busy=true;
  timer=schedule(()=>{timer=null;if(ended)return;pending=job;try{scope.onmessage({data:job})}catch(e){busy=false;pending=null;if(!ended)worker.onerror?.({message:String(e.message??e)})}});
 },terminate(){ended=true;busy=false;pending=null;if(timer!==null)cancel(timer);timer=null;worker.onmessage=null;worker.onerror=null;}};
 const scope={onmessage:null,postMessage(result,transfer=[]){
  if(ended)return;if(!busy||!pending)throw Error('unexpected worker result');const job=pending;pending=null;busy=false;
  if(result?.job&&(result.job.role!==job.role||result.job.seed!==job.seed||result.job.size!==job.size))throw Error('worker job drift');
  if(!result?.error){const a=result?.arrays,n=job.size*job.size;if(!a||!(a.C instanceof Uint8Array)||!(a.R instanceof Uint8Array)||!(a.M instanceof Uint8Array)||a.C.length!==4*n||a.R.length!==4*n||a.M.length!==4*n)throw Error('worker array contract');if(job.kind==='std08'){if(a.A!=null&&(!(a.A instanceof Uint8Array)||a.A.length!==4*n))throw Error('city alpha contract');}else if(!(a.H instanceof Float32Array)||a.H.length!==n)throw Error('worker height contract');}
  if(!ended)worker.onmessage?.({data:result});
 }};
 // Only existing exact authenticated source. Scope is local; no global monkeypatch.
 Function('self','"use strict";\n'+source)(scope);
 if(typeof scope.onmessage!=='function')throw Error('worker did not initialize');
 return {worker,release(){worker.terminate()}};
}
g.META_MEMORY_MATERIAL_WORKER_R1={makeMemoryWorker};
})(globalThis);
