const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const base=fs.readFileSync(process.argv[2],'utf8'),cand=fs.readFileSync(process.argv[3],'utf8'),dir=process.argv[4],N=Number(process.argv[5]??2),B=JSON.parse(fs.readFileSync(dir+'/build.json','utf8'));assert([2,6].includes(N));
assert.equal(sha(base),B.sourceSHA256);assert.equal(sha(cand),B.candidateSHA256);
const sl=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b));
assert.equal(sl(base,'// Contact bottom follows','let ruinGroundCell='),sl(cand,'// Contact bottom follows','let ruinGroundCell='));
assert.equal(sl(base,'// Conservative source orb envelope','function draw(mesh,world)'),sl(cand,'// Conservative source orb envelope','function draw(mesh,world)'));
assert.equal(sl(base,'const meshFS=','const meshP='),sl(cand,'const meshFS=','const meshP='));
const oldVS=sl(base,'const meshVS=','const meshFS='),newVS=sl(cand,'const meshVS=','const meshFS=');assert(oldVS.includes('vGroundSide=abs(n.y-.2)<.00001?'));assert.equal(newVS,oldVS.replace('vGroundSide=abs(n.y-.2)<.00001?','vGroundSide=gl_VertexID<54&&abs(n.y-.2)<.00001?'));
assert.equal(sl(base,'function sourceUpperPillarGeometry(){','const ruinUpperMesh='),sl(cand,'function sourceUpperPillarGeometry(){','const ruinUpperArray='));
function make(s){
 const init="let p={x:0,z:0};let seq=0,created=0,deleted=0,live=new Map;const gl={deleteBuffer(b){assert(live.delete(b.id));deleted++;}};function makeBuffer(a){const data=Float32Array.from(a),b={id:++seq,data};live.set(b.id,b);created++;return {buffer:b,count:data.length/9}};";
 const expose="return {site:pcSite,cell:(x,z)=>{p.x=x*9+.1;p.z=z*9+.1},get:(s)=>groundedPillarMesh(s.x,s.g,s.z,s.s,s.i),upper:()=>Float32Array.from(sourceUpperPillarGeometry()),old:()=>ruinMesh.buffer.data,cache:()=>({entries:ruinGroundCache.size,created,deleted,live:live.size,bytes:[...live.values()].reduce((a,b)=>a+b.data.byteLength,0)})};";
 return new Function('assert',sl(s,'const V3=Float32Array','function shader(')+';const STEP=1.5;'+init+sl(s,'function vertex(','function makeBuffer(')+sl(s,'function pillar(){','function orb(){')+sl(s,'function pcSite(','function pcSites(')+expose)(assert);
}
const A=make(base),C=make(cand),upper=A.upper();assert.equal(upper.length,54*9);
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength),eq=(a,b)=>assert(bytes(a).equals(bytes(b)));
eq(A.upper(),C.upper());eq(A.old(),C.old());assert.equal(A.old().length,648);
fs.writeFileSync(dir+'/source-buffer.json',JSON.stringify({old:Array.from(A.old()),oldSHA256:sha(bytes(A.old())),oldLength:A.old().length,upper:Array.from(upper),upperSHA256:sha(bytes(upper)),upperLength:upper.length}));
let sites=0,combined=0,unsupported=0,upperVertices=0,lowerVertices=0,lowerSideVertices=0,maxCombined=0,profileChecks=0,repeatCacheHits=0,peakOldBytes=0,peakNewBytes=0,peakOldLive=0,peakNewLive=0,peakAddedBytes=0,maxSiteCount=0,wrongCutoffWitnesses=0,negativePrefixRejected=false;
for(let gx=-N;gx<=N;gx++)for(let gz=-N;gz<=N;gz++){
 A.cell(gx,gz);C.cell(gx,gz);let count=0;
 for(let i=0;i<24;i++){
  const a=A.site(gx,gz,i),b=C.site(gx,gz,i);assert.deepEqual(a,b);if(!a)continue;sites++;
  const old=A.get(a),newM=C.get(b);assert.equal(!!old,!!newM);
  if(!old){unsupported++;continue}
  combined++;count++;
  const U=upper,L=old.lower.buffer.data,M=newM.mesh.buffer.data;assert.equal(M.length,U.length+L.length);eq(M.subarray(0,U.length),U);eq(M.subarray(U.length),L);eq(old.profile,newM.profile);profileChecks+=old.profile.length;
  assert.equal(newM.mesh.count,54+old.lower.count);maxCombined=Math.max(maxCombined,newM.mesh.count);assert(newM.mesh.count<=318);
  for(let v=0;v<newM.mesh.count;v++){
   const side=Math.abs(M[v*9+4]-.2)<.00001,oldMode=v<54?1:0,oldSide=side?0:-1,newMode=1,newSide=v<54&&side?0:-1;const oldClipped=oldMode===1&&oldSide>=0,newClipped=newMode===1&&newSide>=0;assert.equal(oldClipped,newClipped);
   if(v<54)upperVertices++;else{lowerVertices++;if(side)lowerSideVertices++}
  }
  if(Math.abs(M[54*9+4]-.2)<.00001)wrongCutoffWitnesses++;
  if(!negativePrefixRejected){
   const wrong=new Float32Array(M);wrong[0]+= .01;
   negativePrefixRejected=!bytes(wrong.subarray(0,U.length)).equals(bytes(U));assert(negativePrefixRejected);
  }
  const a0=A.cache(),c0=C.cache();assert.strictEqual(A.get(a),old);assert.strictEqual(C.get(b),newM);assert.deepEqual(A.cache(),a0);assert.deepEqual(C.cache(),c0);repeatCacheHits++;
 }
 const a=A.cache(),c=C.cache();assert(a.entries<=24&&c.entries<=24&&a.live<=26&&c.live<=25);
 assert.equal(a.created-a.deleted,a.live);assert.equal(c.created-c.deleted,c.live);
 assert.equal(c.bytes-a.bytes,(count-1)*upper.byteLength);
 peakOldBytes=Math.max(peakOldBytes,a.bytes);peakNewBytes=Math.max(peakNewBytes,c.bytes);peakOldLive=Math.max(peakOldLive,a.live);peakNewLive=Math.max(peakNewLive,c.live);peakAddedBytes=Math.max(peakAddedBytes,c.bytes-a.bytes);maxSiteCount=Math.max(maxSiteCount,count);
}
assert(negativePrefixRejected&&wrongCutoffWitnesses>0&&lowerSideVertices>0);
console.log(JSON.stringify({status:'PASS_CPU_EXACT_SOURCE_BATCH',source:B.sourceSHA256,candidate:B.candidateSHA256,sampledCellOrigins:(2*N+1)**2,actualSites:sites,actualCombinedSites:combined,unsupportedFallbackUnchanged:unsupported,upperVerticesExact:upperVertices,lowerVerticesExact:lowerVertices,profileFloatsExact:profileChecks,sourceUpperCount:54,sourceUpperBytes:upper.byteLength,lowerSideVerticesExcludedFromClip:lowerSideVertices,wrongCutoffWitnesses,negativePrefixRejected,repeatCacheHits,maxCombinedVertices:maxCombined,maxSiteCount,peakOldBytes,peakNewBytes,peakAddedBytes,peakOldLive,peakNewLive,oldCacheEnd:A.cache(),newCacheEnd:C.cache(),sourcePhysicalGeometryExact:true,sourceCollisionAndMoveExact:true,sourceFragmentShaderExact:true,scope:'Actual old/new cache functions with source-generated data; GPU gain requires native proof.'},null,2));
