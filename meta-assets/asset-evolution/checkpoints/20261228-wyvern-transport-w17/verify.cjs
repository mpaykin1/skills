const fs=require('fs'),vm=require('vm'),crypto=require('crypto'),zlib=require('zlib'),assert=require('assert');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const names=['Ironback','Needlewing','Crownback','Reedclaw'];let receipts=[];
for(const name of names){
 const old=fs.readFileSync('../w16/offline/'+name+'-W16-Exact-Corrections.html','utf8'),newer=fs.readFileSync('offline/'+name+'-W17-Exact-Packed.html','utf8');
 const get=(s,marker)=>s.slice(s.indexOf(marker)+marker.length,s.indexOf(';let q="',s.indexOf(marker)));const oldData=JSON.parse(get(old,'window.EMBEDDED_MODEL='));
 const js=newer.slice(newer.indexOf('<script>')+8,newer.indexOf(';(async()=>'));const ctx={window:{},btoa:s=>Buffer.from(s,'binary').toString('base64')};vm.createContext(ctx);vm.runInContext(js+';window.runtime=checked91(q,checks.runtime[0]);window.decoder=checked91;window.checks=checks;window.packedReleased=packed===null;window.alphabet=alphabet91;',ctx);
 assert.equal(JSON.stringify(ctx.window.EMBEDDED_MODEL),JSON.stringify(oldData));const oldQ=old.match(/;let q="([^"]+)"/)[1];assert(Buffer.from(ctx.window.runtime).equals(Buffer.from(oldQ,'base64')));
 assert(zlib.gunzipSync(Buffer.from(ctx.window.runtime)).equals(zlib.gunzipSync(Buffer.from(oldQ,'base64'))));
 assert(ctx.window.packedReleased);const p=JSON.parse(fs.readFileSync('offline/'+name+'-size.json'));let oldBytes=0;for(const s of p.segments){const v=s.key==='runtime'?oldQ:Array.isArray(oldData[s.key])?oldData[s.key][s.index]:oldData[s.key];const b=Buffer.from(v,'base64');assert.equal(sha(b),s.sha256);oldBytes+=b.length}
 assert.equal(ctx.window.packReceipt.segments,26);assert.equal(ctx.window.packReceipt.bytes,oldBytes);
 let negative=[];const packed=JSON.parse(newer.slice(newer.indexOf(';let packed=')+12,newer.indexOf(';const checks=')));const s=packed.geometryZstd,c=ctx.window.checks.geometryZstd[0],f=ctx.window.decoder;
 for(const [label,a,b] of [['truncated',s.slice(1),c],['extra',s+'!',c],['invalid alphabet','<'+s.slice(1),c],['invalid unicode','ü'+s.slice(1),c],['invalid length',s,[c[0],c[1]-1,c[2]]],['invalid checksum',s,[c[0],c[1],c[2]^1]],['valid character bitflip',(s[0]===ctx.window.alphabet[0]?ctx.window.alphabet[1]:ctx.window.alphabet[0])+s.slice(1),c],['bad check',s,null]]){let ok=false;try{f(a,b)}catch(e){ok=true}assert(ok,label);negative.push(label)}
 receipts.push({name,segments:26,allBase64JSONExact:true,runtimeGzipExact:true,runtimeScriptExact:true,packedObjectReleased:true,rawPayloadBytes:oldBytes,rawRecipeSHA:p.recipesSHA,base64Chars:p.segments.reduce((a,v)=>a+v.base64Chars,0),packedChars:p.segments.reduce((a,v)=>a+v.packedChars,0),sourceBytes:p.sourceBytes,candidateBytes:p.candidateBytes,sourceSHA:p.sourceSHA,candidateSHA:p.candidateSHA,negative});console.log(receipts.at(-1))
}
fs.writeFileSync('packing-proof.json',JSON.stringify(receipts,null,2))
