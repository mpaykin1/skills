// Adapter to the existing META AI MODEL ROUTER. No requests, billing or scheduler.
// Separate static transport proof from whole-scene visual/FPS metrics.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const integer=x=>Number.isSafeInteger(x)&&x>0;
function safeName(n){check(typeof n==='string'&&/^[a-z0-9-]+$/.test(n),'invalid source id');return n}
function read(root,n){const p=path.resolve(root,n);check(p.startsWith(path.resolve(root)+path.sep), 'outside authorized directory');return fs.readFileSync(p)}
export function selectExactTransport(receipt,{masterDir,decodedDir,packedDir}){
 const P=receipt.packing,models=receipt.models;
 check(Array.isArray(models)&&models.length>0&&Array.isArray(P.models)&&P.models.length===models.length,'missing proof');
 let original=0,packed=0;const ids=new Set();
 for(const m of models){
  const n=safeName(m.id);check(!ids.has(n),'duplicate models');ids.add(n);
  const source=read(masterDir,n+'-high.glb'),decoded=read(decodedDir,n+'-high.glb');
  const row=P.models.find(r=>r.name===n);
  check(row&&sha(source)===row.source_sha256&&m.game_asset_modeling.source_sha256===row.source_sha256&&source.equals(decoded),'master identity mismatch');
  check(m.native_checks.source_sha256===row.source_sha256&&m.native_checks.candidate_sha256===row.source_sha256,'native evidence mismatch');
  check(m.native_checks.source.dim_gate.passed===true&&m.native_checks.decoded.dim_gate.passed===true&&m.native_checks.decoded.dim_gate.depth_pass===true&&m.native_checks.decoded.dim_gate.base_pass===true,'dimensions');
  check(Object.keys(m.native_checks.decoded_views).length===3&&Object.values(m.native_checks.decoded_views).every(x=>x.iou===1),'multiview gate');
  check(row.source_restored_exact===true&&row.all_material_params_exact===true&&row.source_validator_errors===0&&row.shared_validator_errors===0,'packed validation');
  const b=read(packedDir,n+'.bin'),j=read(packedDir,n+'.gltf');
  check(source.length===row.source_bytes&&b.length===row.packed_geometry_bin&&j.length===row.packed_gltf_json,'size receipt mismatch');
  original+=source.length;packed+=b.length+j.length;
 }
 const mapNames=['albedo','orm','normal'];check(P.sharedMapHashes?.length===3,'maps');
 for(let i=0;i<3;i++){const b=read(packedDir,'shared-'+mapNames[i]+'.png');check(sha(b)===P.sharedMapHashes[i],'map digest');packed+=b.length}
 check(original===P.originalGLBsBytes&&packed===P.exactSharedBytes&&integer(original)&&integer(packed),'totals');
 const selected=packed<original?'atlas-lossless-shared':'source-glb';
 return {status:'selected_asset_transport',selected,original_bytes:original,packed_bytes:packed,reduction_pct:100*(1-packed/original),verified_models:ids.size,identity:'exact source restoration, native silhouette IoU 1 for every checked view',whole_scene_quality:null,hardware_fps:null,cost_usd:null,scope:'asset transport only; no model-ranking or game-release claim'};
}
// Only pass actual context-matched, physical-device scene evidence to the original router.
// This strict wrapper does not convert asset silhouette IoU into game-art quality.
export function routeComparableScene(originalRoute,input){
 check(typeof originalRoute==='function','existing owner router required');
 const context=input.context;
 check(context&&typeof context.id==='string'&&context.id.length>0&&context.hardware===true,'physical-device context required');
 const candidates=(input.candidates||[]).map(c=>({...c,
   comparable:c.comparable===true&&c.context_id===context.id&&c.hardware_measured===true&&c.scope==='whole_scene'
 }));
 return originalRoute({...input,candidates});
}
// For existing WebGLRenderer only (r160 and r188 compatible info API check).
// The host must supply the render call(s) and measured frame intervals; CPU submission
// duration is not GPU timing or FPS. No scene mutations or overrides.
export function measureWebGLFrame(renderer,renderFrame,now=()=>performance.now()){
 const info=renderer?.info;
 check(renderer?.isWebGLRenderer===true&&info&&typeof info.reset==='function'&&typeof info.autoReset==='boolean','unsupported renderer');
 const prior=info.autoReset;info.autoReset=false;
 try{info.reset();const start=now();renderFrame();const cpu_ms=now()-start;
  check([cpu_ms,info.render.calls,info.render.triangles,info.memory.geometries,info.memory.textures].every(Number.isFinite),'counter unavailable');
  return {cpu_ms,draw_calls:info.render.calls,triangles:info.render.triangles,geometry_count:info.memory.geometries,texture_count:info.memory.textures,gpu_bytes:null,hardware_fps:null};
 }finally{info.autoReset=prior;info.reset()}
}
