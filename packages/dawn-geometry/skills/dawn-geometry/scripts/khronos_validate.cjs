'use strict';
// Official npm API only. No substitute validator; run on offline CPU worker.
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const VERSION='2.0.0-dev.3.10', LIMIT=128*1024*1024;
async function main(){
 const [file,root]=process.argv.slice(2);
 if(!file||!root)throw Error('GLB and installed gltf-validator package directory required');
 const pkg=path.resolve(root), meta=JSON.parse(fs.readFileSync(path.join(pkg,'package.json'),'utf8'));
 if(meta.name!=='gltf-validator'||meta.version!==VERSION)throw Error('pinned official package required: '+VERSION);
 const api=require(pkg);if(typeof api.validateBytes!=='function')throw Error('official validateBytes unavailable');
 const stat=fs.statSync(file);if(!stat.isFile()||stat.size<20||stat.size>LIMIT)throw Error('GLB size');
 const b=fs.readFileSync(file);
 if(b.toString('ascii',0,4)!=='glTF'||b.readUInt32LE(4)!==2||b.readUInt32LE(8)!==b.length||b.toString('ascii',16,20)!=='JSON')throw Error('GLB header');
 const n=b.readUInt32LE(12);if(n%4||n+20>b.length)throw Error('JSON chunk bounds');
 const j=JSON.parse(b.toString('utf8',20,20+n));
 if([...(j.buffers||[]),...(j.images||[])].some(x=>Object.hasOwn(x,'uri')))throw Error('external or URI resource not allowed in Dawn GLB');
 const result=await api.validateBytes(new Uint8Array(b),{uri:'model.glb',format:'glb',maxIssues:0,externalResourceFunction:async()=>{throw Error('external resources disabled');}});
 const i=result.issues;
 if(result.validatorVersion!==VERSION||!i||!Array.isArray(i.messages)||i.truncated!==false)throw Error('invalid/truncated validator result');
 for(const key of ['numErrors','numWarnings','numInfos','numHints'])if(!Number.isSafeInteger(i[key])||i[key]<0)throw Error('invalid issue counts');
 if(i.messages.length!==i.numErrors+i.numWarnings+i.numInfos+i.numHints)throw Error('incomplete issue list');
 if(i.numErrors||i.messages.some(m=>/UNSUPPORTED_EXTENSION|UNRESOLVED_REFERENCE|IO_ERROR/.test(m.code)))throw Error('Khronos rejected GLB: '+i.messages.filter(m=>m.severity===0||/UNSUPPORTED_EXTENSION|UNRESOLVED_REFERENCE|IO_ERROR/.test(m.code)).slice(0,8).map(m=>m.code+' '+(m.pointer||'')).join('; '));
 console.log(JSON.stringify({schema:'dawn-khronos-v1',validatorVersion:result.validatorVersion,sha256:crypto.createHash('sha256').update(b).digest('hex'),errors:i.numErrors,warnings:i.messages.filter(m=>m.severity===1).map(m=>[m.code,m.pointer||'']),warningCount:i.numWarnings}));
}
main().catch(e=>{console.error(String(e.message||e));process.exitCode=1;});
