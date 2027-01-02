#!/usr/bin/env node
// Read-only workflow guard and durable local journal adapter; no tool execution/publishing.
import fs from "node:fs";import path from "node:path";import crypto from "node:crypto";import {spawnSync} from "node:child_process";
import {makeJournal,replay,append,approval,canonical,sha256Bytes} from "./core.mjs";
const read=p=>JSON.parse(fs.readFileSync(p,"utf8"));
export function checkedPath(root,target){
 const base=fs.realpathSync(root),abs=path.resolve(base,target),rel=path.relative(base,abs);
 if(!rel||rel===".."||rel.startsWith(".."+path.sep)||path.isAbsolute(rel)||rel.split(path.sep).some(x=>[".git",".codex",".agents",".aws"].includes(x)))throw Error("Protected/out-of-scope path");
 const existing=fs.existsSync(abs),real=fs.realpathSync(existing?abs:path.dirname(abs)),canonicalPath=existing?real:path.join(real,path.basename(abs));
 const r=path.relative(base,canonicalPath);if(!r||r===".."||r.startsWith(".."+path.sep)||path.isAbsolute(r)||r.split(path.sep).some(x=>[".git",".codex",".agents",".aws"].includes(x)))throw Error("Symlink/path escapes scope");return canonicalPath;
}
export function preflight(j,project,stage,root,target){
 const {state}=replay(j),p=state.projects[project],s=p?.stages.find(x=>x.id===stage);
 if(!p||p.status!=="active"||s?.status!=="running")throw Error("No active authorized local stage");
 const safe=checkedPath(root,target);
 const g=spawnSync("git",["-C",root,"symbolic-ref","--short","HEAD"],{encoding:"utf8",timeout:3000});
 const branch=g.status===0?g.stdout.trim():null;
 if(branch&&["main","master","meta6"].includes(branch))throw Error("Protected Git branch");
 return {ok:true,project,stage,target:path.relative(fs.realpathSync(root),safe),branch,scope:"local preflight; not host permission"};
}
export function hashFile(root,target){
 const p=checkedPath(root,target);const fd=fs.openSync(p,fs.constants.O_RDONLY|(fs.constants.O_NOFOLLOW||0));try{const st=fs.fstatSync(fd);if(!st.isFile()||st.size>512*1024*1024)throw Error("Not a bounded regular file");const h=crypto.createHash("sha256"),b=Buffer.alloc(65536);let n,total=0;while((n=fs.readSync(fd,b,0,b.length,null))>0){total+=n;h.update(b.subarray(0,n));if(total>512*1024*1024)throw Error("File grew beyond cap")}const after=fs.fstatSync(fd);if(total!==st.size||after.size!==st.size||after.mtimeMs!==st.mtimeMs||after.ctimeMs!==st.ctimeMs)throw Error("File changed during hash");return {path:path.relative(fs.realpathSync(root),p),bytes:total,sha:h.digest("hex")}}finally{fs.closeSync(fd)}
}
export function verifiedStop(j,project,stage,root,artifactPath,proofPath){
 const r=approval(j,project,stage);if(!r.ok)throw Error("Recorded stage is not PASS");
 const p=replay(j).state.projects[project],a=p.artifacts.find(x=>x.id===r.artifact);if(!a||!artifactPath||!proofPath)throw Error("Actual artifact and proof file required");
 const actual=hashFile(root,artifactPath),proof=hashFile(root,proofPath);
 if(actual.sha!==a.sha||actual.bytes!==a.bytes||proof.sha!==a.proofSha)throw Error("Artifact or proof byte mismatch");
 return {...r,actual,proof,scope:"local file readback plus recorded gates; not domain test execution"};
}
function atomicWrite(file,value,expectedHead=null){
 const dest=path.resolve(file),lock=dest+".lock",tmp=dest+".tmp-"+process.pid;let handle=null;
 try{
  handle=fs.openSync(lock,"wx");if(expectedHead!==null&&replay(read(dest)).head!==expectedHead)throw Error("Journal changed, reload");
  if(expectedHead===null&&fs.existsSync(dest))throw Error("Journal exists, do not overwrite");
  const fd=fs.openSync(tmp,"wx");try{fs.writeFileSync(fd,canonical(value)+"\n");fs.fsyncSync(fd)}finally{fs.closeSync(fd)}fs.renameSync(tmp,dest);
  try{const d=fs.openSync(path.dirname(dest),"r");try{fs.fsyncSync(d)}finally{fs.closeSync(d)}}catch{}
 }finally{if(fs.existsSync(tmp))fs.rmSync(tmp);if(handle!==null){fs.closeSync(handle);fs.unlinkSync(lock)}}
}
function main(){
 const [cmd,...a]=process.argv.slice(2);let r;
 switch(cmd){
 case "init":{const j=makeJournal(read(a[0]));atomicWrite(a[1],j);r={ok:true,head:j.seedHash};break}
 case "append":{const j=read(a[0]),head=replay(j).head,n=append(j,a[1],read(a[2]));atomicWrite(a[0],n,head);r={ok:true,seq:n.entries.length,head:replay(n).head};break}
 case "verify":{const j=read(a[0]);const s=replay(j);r={ok:true,head:s.head,seq:s.seq,projects:Object.keys(s.state.projects).length};break}
 case "pre":r=preflight(read(a[0]),a[1],a[2],a[3],a[4]);break;
 case "hash":r=hashFile(a[0],a[1]);break;
 case "stop-gate":r=verifiedStop(read(a[0]),a[1],a[2],a[3],a[4],a[5]);break;
 default:throw Error("init SEED JOURNAL | append JOURNAL TYPE PAYLOAD | verify JOURNAL | pre JOURNAL PROJECT STAGE ROOT TARGET | hash ROOT TARGET | stop-gate JOURNAL PROJECT STAGE ROOT ARTIFACT PROOF");
 }console.log(JSON.stringify(r));
}
if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(new URL(import.meta.url).pathname))try{main()}catch(e){console.error(JSON.stringify({ok:false,error:e.message}));process.exitCode=2}
