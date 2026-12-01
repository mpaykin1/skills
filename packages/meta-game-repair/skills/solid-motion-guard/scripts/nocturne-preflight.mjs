// NOCTURNE A2: dependency-free preflight. A pass is NOT a runtime or animation certificate.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {spawnSync} from "node:child_process";
import {pathToFileURL} from "node:url";
export const REQUIRED_CLIPS = Object.freeze(["idle","walk","run","start","stop","turn","jump_anticipation","jump_takeoff","jump_air","jump_land","stairs_up","stairs_down","interact","repair","hit","attack","shutdown","recovery"]);
export function auditActors(doc,required){
 const errors=[],seenActor=new Set(),seenModel=new Set(),assets=new Map();
 const fail=(s)=>errors.push(s);
 if(!Array.isArray(doc?.expected_actor_ids)||!doc.expected_actor_ids.length||!Array.isArray(doc.actors)||!Array.isArray(doc.manifest?.assets))return ["A2.1/3: missing independent actor inventory, actor bindings or asset manifest"];
 for(const a of doc.manifest.assets){if(typeof a?.id!=="string"||!a.id.trim()||assets.has(a.id))fail("A2.1: invalid/duplicate asset ID");else assets.set(a.id,a)}
 const expected=new Set(doc.expected_actor_ids);
 if(expected.size!==doc.expected_actor_ids.length||[...expected].some(x=>typeof x!=="string"||!x.trim()))fail("A2.1: invalid actor census");
 for(const a of doc.actors){
  if(!a||typeof a.actor_id!=="string"||!a.actor_id.trim()||seenActor.has(a.actor_id)){fail("A2.1: invalid/duplicate actor ID");continue}
  seenActor.add(a.actor_id);
  if(!expected.has(a.actor_id))fail("A2.1: actor absent from independent census: "+a.actor_id);
  if(typeof a.model_id!=="string"||!a.model_id.trim()||seenModel.has(a.model_id)){fail("A2.1: missing/shared model: "+a.actor_id);continue}
  seenModel.add(a.model_id);const asset=assets.get(a.model_id);
  if(!asset||!Array.isArray(asset.clips)){fail("A2.3: no clip manifest for "+a.actor_id);continue}
  const ids=asset.clips.map(c=>c?.clip_id),set=new Set(ids);
  if(set.size!==ids.length||ids.some(x=>typeof x!=="string"||!x.trim()))fail("A2.3: invalid/duplicate clip ID for "+a.actor_id);
  for(const id of required)if(!set.has(id))fail("A2.3: "+a.actor_id+" missing "+id);
 }
 for(const id of expected)if(!seenActor.has(id))fail("A2.1: unbound actor "+id);
 return errors;
}
export function auditAnchors(source,anchors){
 if(typeof source!=="string"||!Array.isArray(anchors)||!anchors.length)return ["A2.11: missing source/anchors"];
 return anchors.flatMap(a=>{
  if(typeof a!=="string"||!a.length)return ["A2.11: empty anchor"];
  let n=0,i=0;while((i=source.indexOf(a,i))!==-1){n++;i++}
  return n===1?[]:["A2.11: anchor count "+n+": "+a.slice(0,100)];
 });
}
export function verifyBuild(spec){
 const errors=[];
 if(!spec?.baseline_path||!spec?.baseline_sha256||!Array.isArray(spec.assembled_scripts)||!spec.assembled_scripts.length)return ["A2.10/11: missing baseline or assembled JS paths"];
 const bytes=readFileSync(spec.baseline_path),hash=createHash("sha256").update(bytes).digest("hex");
 if(hash!==spec.baseline_sha256)errors.push("A2.11: baseline SHA256 mismatch");
 for(const e of auditAnchors(bytes.toString("utf8"),spec.anchors))errors.push(e);
 for(const path of spec.assembled_scripts){
  const p=spawnSync(process.execPath,["--check",path],{encoding:"utf8"});
  if(p.error||p.status!==0)errors.push("A2.10: "+path+": "+(p.error||p.stderr||p.status));
 }
 return errors;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const mode=process.argv[2],doc=JSON.parse(readFileSync(process.argv[3],"utf8"));
  const errors=mode==="actors"?auditActors(doc,REQUIRED_CLIPS):mode==="build"?verifyBuild(doc):["Usage: node nocturne-preflight.mjs actors|build input.json"];
  console.log(JSON.stringify({scope:mode,errors,pass:errors.length===0},null,2));
  process.exitCode=errors.length?1:0;
 }catch(e){console.error(e.message);process.exitCode=1}
}
