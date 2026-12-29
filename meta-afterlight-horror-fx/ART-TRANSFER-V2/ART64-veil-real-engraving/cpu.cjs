const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const base=fs.readFileSync(process.argv[2],'utf8'),cand=fs.readFileSync(process.argv[3],'utf8'),dir=process.argv[4],N=Number(process.argv[5]??2),B=JSON.parse(fs.readFileSync(dir+'/build.json','utf8'));assert([2,6].includes(N));
assert.equal(sha(base),B.sourceSHA256);assert.equal(sha(cand),B.candidateSHA256);
const sl=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b));
assert.equal(sl(base,'// Conservative source orb envelope','function draw(mesh,world)'),sl(cand,'// Conservative source orb envelope','function draw(mesh,world)').replace('const A=actual.lower;for(let k=0;k<A.length;k+=27)if(A[k+4]<0)','const A=actual.array;for(let k=0;k<A.length;k+=27)if(A[k+4]<0)'));
assert.equal(sl(base,'function model(','function shader('),sl(cand,'function model(','function shader('));
const isNew=s=>s.includes('const PILLAR_BEVEL_H=');
function make(s){
 const init="let p={x:0,z:0};let seq=0,created=0,deleted=0,live=new Map;const gl={deleteBuffer(b){assert(live.delete(b.id));deleted++;}};function makeBuffer(a){const data=Float32Array.from(a),b={id:++seq,data};live.set(b.id,b);created++;return {buffer:b,count:data.length/9}};";
 const extra=isNew(s)?"bevel:()=>{const a=[];appendPillarBevel(a);return a},physicalFallback:()=>bevelFallbackPhysicalGeometry(),bottom:()=>sourceBottomPillarGeometry(),":"physicalFallback:()=>Array.from(ruinMesh.buffer.data),";
 const expose="return {site:pcSite,collider:pcCollider,cell:(x,z)=>{p.x=x*9+.1;p.z=z*9+.1},get:(s)=>groundedPillarMesh(s.x,s.g,s.z,s.s,s.i),ground:(s)=>groundedPillarGeometry(s.x,s.g,s.z,s.s,s.i),upper:()=>Float32Array.from(sourceUpperPillarGeometry()),fallback:()=>ruinMesh.buffer.data,model,"+extra+"cache:()=>({entries:ruinGroundCache.size,created,deleted,live:live.size,bytes:[...live.values()].reduce((a,b)=>a+b.data.byteLength,0)})};";
 return new Function('assert',sl(s,'const V3=Float32Array','function shader(')+';const STEP=1.5;'+init+sl(s,'function vertex(','function makeBuffer(')+sl(s,'function pillar(){','function orb(){')+sl(s,'function pcSite(','function pcSites(')+';const pcCache=new Map;'+sl(s,'function pcCollider(','function pcClosest(')+expose)(assert);
}
const A=make(base),C=make(cand),U=A.upper(),V=C.upper(),oldFallback=A.fallback(),newFallback=C.fallback(),bevel=Float32Array.from(C.bevel()),newBottom=Float32Array.from(C.bottom());
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength),eq=(a,b)=>assert(bytes(a).equals(bytes(b))),F=x=>Float32Array.from(x),raw=x=>Array.from(x);

assert.equal(U.length,90*9);assert.equal(V.length,252*9);assert.equal(newFallback.length,270*9);assert.equal(oldFallback.length,108*9);
eq(U,V.subarray(0,U.length));eq(newFallback.subarray(0,V.length),V);eq(newFallback.subarray(V.length),newBottom);
const bottom=A=>{let r=[];for(let i=0;i<A.length;i+=27)if(A[i+4]<0&&Math.max(A[i+1],A[i+10],A[i+19])<1.1)r.push(...A.slice(i,i+27));return F(r)};
eq(bottom(oldFallback),newBottom);
const newActual=V.subarray(U.length);assert.equal(newActual.length,54*27);
fs.writeFileSync(dir+'/source-buffer.json',JSON.stringify({old:Array.from(oldFallback),oldSHA256:sha(bytes(oldFallback)),oldLength:oldFallback.length,upper:Array.from(U),upperSHA256:sha(bytes(U)),upperLength:U.length,newFallback:Array.from(newFallback),newFallbackSHA256:sha(bytes(newFallback)),newFallbackLength:newFallback.length,newUpper:Array.from(V),newUpperSHA256:sha(bytes(V)),newUpperLength:V.length}));
const vk=p=>p.map(v=>Math.round(v*1e8)).join(','),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function topology(arr){
 const a=F(arr),V=new Map(),E=new Map(),faces=[];let inward=0,degen=0,volume=0,minArea=Infinity;
 for(let i=0;i<a.length;i+=27){
  const pts=[0,9,18].map(j=>raw(a.slice(i+j,i+j+3))),n=raw(a.slice(i+3,i+6)),c=raw(a.slice(i+6,i+9)),ids=pts.map(vk);
  for(let k=0;k<3;k++){V.set(ids[k],pts[k]);const u=ids[k],v=ids[(k+1)%3],id=[u,v].sort().join('|');let e=E.get(id)||[];e.push([u,v]);E.set(id,e)}
  const nn=cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])),L=Math.hypot(...nn);minArea=Math.min(minArea,L);
  if(L<1e-10)degen++;if(dot(nn,n)<=0)inward++;volume+=dot(pts[0],cross(pts[1],pts[2]))/6;faces.push({pts,n,c,raw:a.slice(i,i+27)});
 }
 const ed=[...E.values()],boundary=ed.filter(e=>e.length===1).length,nonmanifold=ed.filter(e=>e.length>2).length,orientation=ed.filter(e=>e.length===2&&!(e[0][0]===e[1][1]&&e[0][1]===e[1][0])).length;
 const A=new Map([...V.keys()].map(k=>[k,[]]));for(const e of ed){const [a,b]=e[0];A.get(a).push(b);A.get(b).push(a)}
 const seen=new Set(),q=[[...V.keys()][0]];while(q.length){const k=q.pop();if(seen.has(k))continue;seen.add(k);q.push(...A.get(k))}
 const vv=[...V.values()],bounds=[0,1,2].map(k=>[Math.min(...vv.map(x=>x[k])),Math.max(...vv.map(x=>x[k]))]);
 return {volume,minArea,boundary,nonmanifold,orientation,degen,inward,euler:V.size-E.size+faces.length,connected:seen.size===V.size,bounds,faces};
}

const G={sites:0,supported:0,partial:0,unsupported:0,badTopology:0,physicalBottomExact:0,renderLowerExact:0,profilesExact:0,originalUpperPrefixExact:0,topBevelExact:0,topHeightAndBoundsExact:0,colliderExact:0,wrongOldCapSelectorWitnessFaces:0,conservativeHullVertexChecks:0,maxHullExcess:0,maxVolumeRemovalError:0,actualEngravingFaces:0,minEngraveNormalAgreement:1,minDoubleArea:Infinity,minVolume:Infinity,maxWorldDepth:0,minWorldDepth:Infinity,maxWorldMouthWidth:0,minWorldMouthWidth:Infinity,newLightPositive:0,newLightNegative:0,maxLightIncrease:0,maxLightDecrease:0,cacheOldPeak:0,cacheNewPeak:0,cacheAddedPeak:0,maxCombinedVertices:0,cacheRepeats:0,physicalRecessGeometryExact:0};
const H=2.5,cuff=H-.091,R=.35,D=.022105263157894737,SR=.72,ridge=.01,area=.21*(.23+.215),removed=3*(D*area*(1+SR+SR*SR)/3-area*SR*SR*(D-ridge)/3);
const light=[-.4,.85,.25],lightL=Math.hypot(...light),L=light.map(v=>v/lightL);
for(let gx=-N;gx<=N;gx++)for(let gz=-N;gz<=N;gz++){
 A.cell(gx,gz);C.cell(gx,gz);let count=0;
 for(let i=0;i<24;i++){
  const a=A.site(gx,gz,i),b=C.site(gx,gz,i);assert.deepEqual(a,b);if(!a)continue;G.sites++;
  const O=A.ground(a),P=C.ground(b);assert.equal(O.status,P.status);assert.equal(!!O.array,!!P.array);
  if(P.status==='GROUNDED')G.supported++;else if(P.status==='HOLD_PARTIAL_SUPPORT')G.partial++;else G.unsupported++;
  const old=O.array?F(O.array):F(A.physicalFallback()),newM=P.array?F(P.array):F(C.physicalFallback());
  eq(bottom(old),bottom(newM));G.physicalBottomExact++;
  if(P.array){eq(F(O.lower),F(P.lower));eq(O.profile,P.profile);G.renderLowerExact++;G.profilesExact++}
  assert.deepEqual(A.collider(a),C.collider(b));G.colliderExact++;
  const T=topology(old),S=topology(newM);
  if(S.boundary||S.nonmanifold||S.orientation||S.degen||S.inward||S.euler!==2||!S.connected||S.volume<=0)throw Error(JSON.stringify({topology:{boundary:S.boundary,nonmanifold:S.nonmanifold,orientation:S.orientation,degen:S.degen,inward:S.inward,euler:S.euler,volume:S.volume},cell:[gx,gz],i}));
  assert.deepEqual(T.bounds,S.bounds);G.topHeightAndBoundsExact++;
  assert.equal(S.bounds[1][1],2.5);G.minDoubleArea=Math.min(G.minDoubleArea,S.minArea);G.minVolume=Math.min(G.minVolume,S.volume);
  const ve=Math.abs((T.volume-S.volume)-removed);G.maxVolumeRemovalError=Math.max(G.maxVolumeRemovalError,ve);assert(ve<1e-6,[T.volume,S.volume,removed,ve]);
  const top=[],relief=[];for(const f of S.faces){
   const yy=f.pts.map(p=>p[1]);for(const p of f.pts){assert(p[1]<=H+1e-7);for(let j=0;j<6;j++){const ang=(j+.5)*Math.PI/3,ex=p[0]*Math.cos(ang)+p[2]*Math.sin(ang)-R*Math.cos(Math.PI/6);G.maxHullExcess=Math.max(G.maxHullExcess,ex);assert(ex<1e-7);G.conservativeHullVertexChecks++}}
   if(f.n[1]>.25&&Math.min(...yy)>=cuff-1e-6)top.push(...f.raw);
   // The actual source engraving is the only face strictly inside its upper middle facet plane.
   if(Math.min(...yy)>1.27&&Math.max(...yy)<1.95&&f.pts.some(p=>Math.max(...Array.from({length:6},(_,j)=>p[0]*Math.cos((j+.5)*Math.PI/3)+p[2]*Math.sin((j+.5)*Math.PI/3)))<R*Math.cos(Math.PI/6)-.005)){
    relief.push(...f.raw);G.actualEngravingFaces++;if(f.n[1]<0)G.wrongOldCapSelectorWitnessFaces++;
    const nn=cross(sub(f.pts[1],f.pts[0]),sub(f.pts[2],f.pts[0])),ag=dot(nn,f.n)/(Math.hypot(...nn)*Math.hypot(...f.n));assert(ag>.999999);G.minEngraveNormalAgreement=Math.min(G.minEngraveNormalAgreement,ag);
   }
  }
  eq(F(top),bevel);G.topBevelExact++;eq(F(relief),newActual);G.physicalRecessGeometryExact++;
  const M=C.model(b.x,b.g,b.z,b.s,b.i),worldN=n=>{const q=[M[0]*n[0]+M[8]*n[2],M[5]*n[1],M[2]*n[0]+M[10]*n[2]],m=Math.hypot(...q);return q.map(v=>v/m)};
  for(let k=0;k<newActual.length;k+=27){const j=1+2*Math.floor(k/(18*27)),angle=(j+.5)*Math.PI/3,SN=[Math.cos(angle),.2,Math.sin(angle)],N=raw(newActual.subarray(k+3,k+6)),delta=Math.max(0,dot(worldN(N),L))-Math.max(0,dot(worldN(SN),L));if(delta>0)G.newLightPositive++;if(delta<0)G.newLightNegative++;G.maxLightIncrease=Math.max(G.maxLightIncrease,delta);G.maxLightDecrease=Math.min(G.maxLightDecrease,delta)}
  G.maxWorldDepth=Math.max(G.maxWorldDepth,b.s*D);G.minWorldDepth=Math.min(G.minWorldDepth,b.s*D);G.maxWorldMouthWidth=Math.max(G.maxWorldMouthWidth,b.s*.21);G.minWorldMouthWidth=Math.min(G.minWorldMouthWidth,b.s*.21);
  const oldCache=A.get(a),newCache=C.get(b);assert.equal(!!oldCache,!!newCache);
  if(oldCache){count++;const X=oldCache.mesh.buffer.data,Y=newCache.mesh.buffer.data;eq(X.subarray(0,U.length),Y.subarray(0,U.length));eq(Y.subarray(0,V.length),V);eq(X.subarray(U.length),Y.subarray(V.length));eq(oldCache.profile,newCache.profile);G.originalUpperPrefixExact++;G.maxCombinedVertices=Math.max(G.maxCombinedVertices,newCache.mesh.count);assert(newCache.mesh.count<=516);
   const a0=A.cache(),b0=C.cache();assert.strictEqual(A.get(a),oldCache);assert.strictEqual(C.get(b),newCache);assert.deepEqual(A.cache(),a0);assert.deepEqual(C.cache(),b0);G.cacheRepeats++;
  }
 }
 const a=A.cache(),b=C.cache();assert(a.entries<=24&&b.entries<=24&&a.live<=25&&b.live<=25&&a.created-a.deleted===a.live&&b.created-b.deleted===b.live);
 assert.equal(b.bytes-a.bytes,(count+1)*162*36);
 G.cacheOldPeak=Math.max(G.cacheOldPeak,a.bytes);G.cacheNewPeak=Math.max(G.cacheNewPeak,b.bytes);G.cacheAddedPeak=Math.max(G.cacheAddedPeak,b.bytes-a.bytes);
}
assert(G.newLightPositive>0&&G.newLightNegative>0&&G.topHeightAndBoundsExact===G.sites&&G.physicalBottomExact===G.sites&&G.colliderExact===G.sites&&G.actualEngravingFaces===54*G.sites);
console.log(JSON.stringify({status:'PASS_CPU_ACTUAL_RECESSED_GEOMETRY',source:B.sourceSHA256,candidate:B.candidateSHA256,sampledCellOrigins:(2*N+1)**2,mesh:G,analyticRemovedVolumeLocal:removed,sourceCollisionSemanticExact:true,sourceTransformExact:true,sourceUpperPrefixExact:true,sourceFallbackBottomExact:true,oneDrawPerSite:true,scope:'Actual closed physical carved original metal facets, no topology/ground/collider changes outside the recess.'},null,2));
