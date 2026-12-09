// META Animation Execution Guard 1.1 — non-blocking diagnostic, not a production render loop.
// A project adapter must instrument the actual renderer/draws, not an independent animation demo.
export const VERSION='1.1.0';
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const distinct=a=>new Set(a).size===a.length;
const key=(id,context)=>JSON.stringify([id,context]);
export const DEFAULT_CONTEXTS=['normal-portrait','normal-landscape','close','far-lod','lod-transition','idle-camera','low-quality','chunk-reload'];
function evaluateInternal({inventory,probes,previous,contexts=DEFAULT_CONTEXTS,buildHash,referenceHash,requireGrowth=false}={}){
 const errors=[],verified=[],details=[];
 const baselineKnown=Array.isArray(previous?.verifiedIds)&&distinct(previous.verifiedIds)&&previous.verifiedIds.every(x=>typeof x==='string'&&x.length>0);
 if(previous&&!baselineKnown)errors.push('Invalid previous baseline');
 const validHashes=typeof buildHash==='string'&&/^[0-9a-f]{64}$/i.test(buildHash)&&typeof referenceHash==='string'&&/^[0-9a-f]{64}$/i.test(referenceHash);
 if(!validHashes)errors.push('Missing actual build/reference hash');
 if(!Array.isArray(inventory)||!inventory.length||!distinct(inventory.map(x=>x?.id))||inventory.some(x=>!x?.id||!x.role||!['geometry','material','rigid','particle'].includes(x.kind)))throw Error('Invalid stable semantic inventory');
 if(!Array.isArray(probes)||!Array.isArray(contexts)||!contexts.length||!distinct(contexts))throw Error('Invalid diagnostic input');
 const index=new Map(),duplicate=new Set();for(const p of probes){if(!p||typeof p.id!=='string'||typeof p.context!=='string'){errors.push('Invalid probe entry');continue;}const k=key(p.id,p.context);if(index.has(k)){errors.push('Duplicate probe '+k);duplicate.add(k);}else index.set(k,p);}
 for(const item of inventory){if(item.applicable===false)continue;const required=item.contexts??contexts;let pass=true;
  if(!Array.isArray(required)||!required.length||!distinct(required))throw Error('Missing contexts '+item.id);
  for(const context of required){const p=index.get(key(item.id,context));const reason=[];
   if(duplicate.has(key(item.id,context))){reason.push('ambiguous duplicate probe');}else if(!p){reason.push('missing probe');}else{
    if(p.buildHash!==buildHash||p.referenceHash!==referenceHash||p.source!=='production-draw'||p.method!==(item.kind==='material'?'gpu-material-probe':'gpu-transform-probe'))reason.push('unverified provenance/method');
    if(!Array.isArray(p.samples)||p.samples.length<5||!p.samples.every(x=>finite(x.t)&&finite(x.value)&&finite(x.motionPx)&&finite(x.draws)&&x.draws>0&&finite(x.visibleSamples)&&x.visibleSamples>0)||!p.samples.every((x,i,a)=>i===0||x.t>a[i-1].t))reason.push('missing timed visible draw samples');
    else{const values=p.samples.map(x=>x.value),delta=Math.max(...values)-Math.min(...values),motion=Math.max(...p.samples.map(x=>Math.abs(x.motionPx)));
     if(!finite(p.referenceDelta)||p.referenceDelta<=0||!finite(p.referenceMotionPx)||p.referenceMotionPx<=0||!finite(p.minimumDelta)||p.minimumDelta<=0||!finite(p.minimumMotionPx)||p.minimumMotionPx<=0)reason.push('no calibrated reference floor');
     else{if(delta<Math.max(p.minimumDelta,p.referenceDelta*.8))reason.push('weak/nonexistent signal');if(motion<Math.max(p.minimumMotionPx,p.referenceMotionPx*.8))reason.push('subvisible motion');}
     if(p.samples.at(-1).t-p.samples[0].t<Math.max(2,item.cycleSeconds??2))reason.push('insufficient cycle coverage');
    }
    if(p.clockAdvanced!==true||p.dynamicPath!==true||p.fixedCamera!==true||p.lodConsistent!==true||p.cacheSafe!==true)reason.push('clock/cache/LOD contract');
    if(item.kind==='geometry'&&p.anchorStable!==true)reason.push('attachment drift');
    if(item.kind==='rigid'&&p.rigidPreserved!==true)reason.push('rigid geometry deformation');
    if(item.kind==='material'&&p.spatialAdvection!==true)reason.push('brightness-only or unverified flow');
    if(item.kind==='particle'&&p.lifecycleVerified!==true)reason.push('particle lifecycle unverified');
    if(item.role==='water-surface'&&item.kind==='geometry'&&p.surfaceHeightChanged!==true)reason.push('water surface height unverified');
    if(item.role==='water-flow'&&item.kind==='material'&&p.flowDirectionVerified!==true)reason.push('water flow direction unverified');
   }
   if(reason.length){pass=false;details.push({id:item.id,context,reason});}
  }
  if(pass&&validHashes)verified.push(item.id);
 }
 const now=new Set(verified),prior=new Set(baselineKnown?previous.verifiedIds:[]);const added=baselineKnown?verified.filter(x=>!prior.has(x)):[],lost=[...prior].filter(x=>!now.has(x));
 const retained=verified.filter(x=>prior.has(x));
 if(lost.length)errors.push('Previously confirmed IDs no longer confirmed: '+lost.join(', '));
 if(requireGrowth&&(!baselineKnown||!added.length))errors.push('Growth not demonstrated: measured baseline and newly verified ID required');
 const eligible=inventory.filter(x=>x.applicable!==false).length;
 const executionComplete=errors.length===0&&details.length===0&&eligible===verified.length;
 return {version:VERSION,status:executionComplete?'numeric-execution-pass':'findings',executionComplete,visualAcceptance:'unverified',verifiedIds:verified,eligible,verified:verified.length,added,lost,retained,delta:baselineKnown?verified.length-prior.size:null,remaining:eligible-verified.length,baseline:baselineKnown?'compared':'not-established',nonBlocking:true,errors,details};
}
export function evaluateExecution(input){
 try{return evaluateInternal(input);}catch(error){return {version:VERSION,status:'diagnostic-unavailable',executionComplete:false,visualAcceptance:'unverified',verifiedIds:[],eligible:null,verified:null,added:[],lost:[],retained:[],delta:null,remaining:null,baseline:'not-established',nonBlocking:true,errors:[String(error?.message??error)],details:[]};}
}
// Backwards-compatible name: diagnostics only, never throws or gates delivery.
export const requireExecution=evaluateExecution;
export const inspectExecution=evaluateExecution;
// Actual production vertex shader must be linked with varyings via transformFeedbackVaryings before link.
// Caller binds the production VAO, shader uniforms, textures and representative visible instance range.
// Readback outside the live loop; do not run while another transform feedback is active.
function captureRaw(gl,{program,components,vertexCount,instanceCount=1,mode=gl.POINTS,draw}){
 if(!Number.isInteger(components)||components<1||!Number.isInteger(vertexCount)||vertexCount<1||!Number.isInteger(instanceCount)||instanceCount<1||typeof draw!=='function')throw Error('Invalid TF configuration');
 const oldProgram=gl.getParameter(gl.CURRENT_PROGRAM),oldTf=gl.getParameter(gl.TRANSFORM_FEEDBACK_BINDING),oldBuffer=gl.getParameter(gl.TRANSFORM_FEEDBACK_BUFFER_BINDING),oldDiscard=gl.isEnabled(gl.RASTERIZER_DISCARD);
 if(gl.getParameter(gl.TRANSFORM_FEEDBACK_ACTIVE))throw Error('Transform feedback active');
 const result=new Float32Array(components*vertexCount*instanceCount),tf=gl.createTransformFeedback(),buf=gl.createBuffer();let active=false;
 try{gl.useProgram(program);gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,tf);gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,buf);gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER,result.byteLength,gl.STREAM_READ);gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER,0,buf);gl.enable(gl.RASTERIZER_DISCARD);gl.beginTransformFeedback(mode);active=true;draw();gl.endTransformFeedback();active=false;gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER,0,result);return result;}
 finally{if(active)gl.endTransformFeedback();gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK,oldTf);gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER,oldBuffer);gl.deleteBuffer(buf);gl.deleteTransformFeedback(tf);if(!oldDiscard)gl.disable(gl.RASTERIZER_DISCARD);gl.useProgram(oldProgram);}
}

// Diagnostic errors are returned separately; no render-loop exception is propagated.
export function inspectTransformFeedback(gl,options){try{return {status:'captured',data:captureRaw(gl,options),error:null};}catch(error){return {status:'unavailable',data:null,error:String(error?.message??error)};}}
// Legacy callers get typed array on success, null on failure; prefer inspectTransformFeedback.
export function captureTransformFeedback(gl,options){return inspectTransformFeedback(gl,options).data;}
