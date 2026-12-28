import fs from 'node:fs';import crypto from 'node:crypto';import vm from 'node:vm';import zlib from 'node:zlib';import assert from 'node:assert/strict';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),names=['Ironback','Needlewing','Crownback','Reedclaw'];
const root=process.env.WYVERN_RECOVERY_ROOT,loader=fs.readFileSync(root+'/w20/bootstrap.bundle.js','utf8'),source=fs.readFileSync(root+'/w19/offline/runtime.bundle.js','utf8'),proof=JSON.parse(fs.readFileSync(new URL('packing-proof.json',import.meta.url)));
const script=s=>s.slice(s.indexOf('<script>')+8,s.lastIndexOf('</script>'));
async function run(html,mut=null){const ctx={window:{},btoa:s=>Buffer.from(s,'binary').toString('base64'),Blob,Response,DecompressionStream,TextDecoder,console:{error:()=>{}},document:{body:{dataset:{}},createElement:()=>({textContent:''}),head:{appendChild(node){if(node.textContent===loader){vm.runInContext(node.textContent,ctx);return}ctx.captured=node.textContent}}}};vm.createContext(ctx);let code=script(html);if(mut)code=mut(code);try{await vm.runInContext(code,ctx)}catch(e){ctx.syncError=e.message}return ctx}
const decomp=async(b,kind)=>Buffer.from(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream(kind==='g'?'gzip':'deflate'))).arrayBuffer());
const modifyJobs=(fn)=>s=>s.replace(/;const jobs=(\[\[.*?\]\]);const runtimeCheck=/,(m,j)=>';const jobs='+JSON.stringify(fn(JSON.parse(j)))+';const runtimeCheck=');
const neg=[
['joint alphabet',s=>s.replace(/;let q="([^"])/,';let q="<')],
['bootstrap alphabet',s=>s.replace(/;let boot="([^"])/,';let boot="<')],
['joint checksum',s=>s.replace(/"runtime":\[\[(\d+),(\d+),\d+\]\]/,'"runtime":[[$1,$2,0]]')],
['job CRC',modifyJobs(j=>{j[0][4]^=1;return j})],
['job bounds',modifyJobs(j=>{j[0][3]=100000000;return j})],
['job duplicate',modifyJobs(j=>{j[1]=[...j[0]];return j})],
['job bad wrapper',modifyJobs(j=>{j[0][2]='z';return j})],
['job invalid slot',modifyJobs(j=>{j[0][1]=999;return j})],
['runtime CRC',s=>s.replace(/const runtimeCheck=\[(\d+),\d+\]/,'const runtimeCheck=[$1,0]')],
['runtime decoded length',s=>s.replace(/const runtimeCheck=\[\d+,(\d+)\]/,'const runtimeCheck=[1,$1]')]];
let rows=[];
for(const name of names){
 const old=fs.readFileSync('/tmp/w21-candidate/'+name+'-W21-Exact-Armor.html','utf8'),candidate=fs.readFileSync('/tmp/w22-candidate/'+name+'-W22-Exact-Joint-Source.html','utf8'),p=proof.find(r=>r.name===name);assert.equal(sha(Buffer.from(old)),p.sourceSHA);assert.equal(sha(Buffer.from(candidate)),p.candidateSHA);
 const a=await run(old),b=await run(candidate);assert.equal(a.syncError,undefined);assert.equal(b.syncError,undefined);assert.equal(a.document.body.dataset.error,undefined);assert.equal(b.document.body.dataset.error,undefined);assert.equal(a.captured,source);assert.equal(b.captured,source);assert.equal(sha(Buffer.from(b.captured)),p.runtimeRawSHA);assert.equal(b.window.W20decompress,undefined);
 const x=a.window.EMBEDDED_MODEL,y=b.window.EMBEDDED_MODEL;assert.equal(JSON.stringify(Object.keys(x)),JSON.stringify(Object.keys(y)));assert.equal(JSON.stringify(x.recipes),JSON.stringify(y.recipes));let decoded=[];
 for(const [key,v] of Object.entries(x)){if(key==='recipes')continue;for(const [ii,s] of (Array.isArray(v)?v:[v]).entries()){const index=Array.isArray(v)?ii:-1,original=Buffer.from(s,'base64'),next=Buffer.from(Array.isArray(v)?y[key][ii]:y[key],'base64'),job=p.jobs.find(j=>j.key===key&&j.index===index);
 if(job){const aa=await decomp(original,job.kind),bb=await decomp(next,job.kind);assert(aa.equals(bb));assert.equal(sha(bb),job.rawSHA);assert.equal(bb.length,job.rawBytes);if(job.kind==='g')assert(zlib.gunzipSync(next).equals(bb));else assert(zlib.inflateSync(next).equals(bb));decoded.push({key,index,decodedRawBytes:bb.length,sha256:sha(bb),originalWrappedBytes:original.length,restoredWrappedBytes:next.length,wrapper:'stored-'+job.kind})}
 else {assert(original.equals(next));assert.equal(sha(next),p.untouched.find(j=>j.key===key&&j.index===index).sha256);decoded.push({key,index,retainedPackedBytes:next.length,sha256:sha(next)})}}}
 assert.equal(b.window.packReceipt.restoredJobs,16);assert.equal(b.window.packReceipt.restoredRawBytes,p.jointRawBytes-613723);assert.equal(b.window.packReceipt.segments,p.untouched.length+2);
 let negatives=[];for(const [name,fn] of neg){assert.notEqual(fn(script(candidate)),script(candidate));const bad=await run(candidate,fn);const error=bad.syncError||bad.document.body.dataset.error;assert(error&&!bad.captured,'negative accepted: '+name);negatives.push({case:name,error});}
 const row={name,oldAndCandidateRuntimeExact:true,originalRecipesExact:true,allCanonicalModelSegmentsExact:true,sourceReceipt:a.window.packReceipt,candidateReceipt:b.window.packReceipt,segments:decoded,negative:negatives};rows.push(row);console.log(name,'exact all',decoded.length,'segments,',negatives.length,'negatives',JSON.stringify(b.window.packReceipt));
}
fs.writeFileSync(new URL('decoded-proof.json',import.meta.url),JSON.stringify(rows,null,2))
