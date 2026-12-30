const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const base=fs.readFileSync(process.argv[2],'utf8'),candidate=fs.readFileSync(process.argv[3],'utf8'),dir=process.argv[4],sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const root=JSON.parse(fs.readFileSync(dir+'/build.json','utf8'));assert.equal(sha(base),root.sourceSHA256);assert.equal(sha(candidate),root.candidateSHA256);assert(root.sourceReversalExact);
const sourceFns=base.slice(base.indexOf('const V3=Float32Array'),base.indexOf('function perspective('));
const pillar=base.slice(base.indexOf('function pillar(){'),base.indexOf('const ruinMesh='));
const code=candidate.slice(candidate.indexOf('// Contact bottom follows'),candidate.indexOf("let ruinGroundCell="));
const upperFn=candidate.slice(candidate.indexOf('function sourceUpperPillarGeometry(){'),candidate.indexOf('const ruinUpperMesh='));
const F=new Function(sourceFns+';const STEP=1.5;function tri(a,p,q,r,n,c){a.push({p,q,r,n,c})}function makeBuffer(a){return a}'+pillar+upperFn+code+';return{height,surface,hash,pillar,groundedPillarGeometry,sourceUpperPillarGeometry};')();
const old=F.pillar(),oldCaps=old.filter(t=>t.n[1]===1);
assert.equal(oldCaps.length,6);const sourceUpper=F.sourceUpperPillarGeometry();assert.deepEqual(sourceUpper,old.filter(t=>t.n[1]>=0));
// Actual source upper vertex shader face-ID/tangent endpoint assignments.
let shaderSideEndpointChecks=0;for(let i=0;i<6;i++)for(const t of sourceUpper.slice(i*2,i*2+2)){
 const n=t.n.map(Math.fround),side=Math.floor((Math.atan2(n[2],n[0])+6.28318531)/1.04719755)%6;assert(side===i&&Math.abs(n[1]-.2)<1e-5);
 const A=[Math.cos(i*Math.PI/3)*.35,Math.sin(i*Math.PI/3)*.35],B=[Math.cos((i+1)*Math.PI/3)*.35,Math.sin((i+1)*Math.PI/3)*.35];
 for(const v of [t.p,t.q,t.r]){const f=v.map(Math.fround),u=f[0]*(-n[2])+f[2]*n[0]>0?1:0,expected=Math.hypot(v[0]-A[0],v[2]-A[1])<1e-8?0:1;assert(u===expected&&Math.hypot(v[0]-(expected?B:A)[0],v[2]-(expected?B:A)[1])<1e-8);shaderSideEndpointChecks++}
}
assert.equal(shaderSideEndpointChecks,36);
const r1=fs.readFileSync(process.argv[6],'utf8');assert.equal(sha(r1),'f759c17014fa30800a2bdccd02891e55c115375b1cdb2577bfe6cd2b9546d2a9');const r1fn=r1.slice(r1.indexOf('// Contact bottom follows'),r1.indexOf('let ruinGroundCell='));const G1=new Function(sourceFns+';const STEP=1.5;function tri(a,p,q,r,n,c){a.push({p,q,r,n,c})}'+r1fn+';return groundedPillarGeometry;')();
const vk=p=>p.map(v=>Math.round(Math.fround(v)*1e8)).join(','),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],pts=t=>[t.p,t.q,t.r],flat=m=>Float32Array.from(m.flatMap(t=>pts(t).flatMap(p=>[...p,...t.n,...t.c])));
function topology(m){
 const V=new Map(),E=new Map();let inward=0,degen=0,volume=0,minDoubleArea=Infinity;
 for(const t of m){
  const ps=pts(t).map(p=>p.map(Math.fround)),ids=ps.map(vk);
  for(let k=0;k<3;k++){V.set(ids[k],ps[k]);const a=ids[k],b=ids[(k+1)%3],id=[a,b].sort().join('|');let e=E.get(id)||[];e.push([a,b]);E.set(id,e)}
  const n=cross(sub(ps[1],ps[0]),sub(ps[2],ps[0])),len=Math.hypot(...n);minDoubleArea=Math.min(minDoubleArea,len);
  if(len<1e-10)degen++;if(dot(n,t.n)<=0)inward++;volume+=dot(ps[0],cross(ps[1],ps[2]))/6;
 }
 const edges=[...E.values()],boundary=edges.filter(e=>e.length===1).length,nonmanifold=edges.filter(e=>e.length>2).length,orientation=edges.filter(e=>e.length===2&&!(e[0][0]===e[1][1]&&e[0][1]===e[1][0])).length;
 const A=new Map([...V.keys()].map(k=>[k,[]]));for(const e of edges){const [a,b]=e[0];A.get(a).push(b);A.get(b).push(a)}
 const seen=new Set(),queue=[[...V.keys()][0]];while(queue.length){const k=queue.pop();if(seen.has(k))continue;seen.add(k);queue.push(...A.get(k))}
 return {triangles:m.length,boundary,nonmanifold,orientation,degen,inward,volume,minDoubleArea,euler:V.size-E.size+m.length,connected:seen.size===V.size};
}
const oldBuffer=flat(old),upperBuffer=flat(sourceUpper);fs.writeFileSync(dir+'/source-buffer.json',JSON.stringify({old:Array.from(oldBuffer),oldSHA256:sha(Buffer.from(oldBuffer.buffer)),oldLength:oldBuffer.length,upper:Array.from(upperBuffer),upperSHA256:sha(Buffer.from(upperBuffer.buffer)),upperLength:upperBuffer.length}));
const testRadius=Number(process.argv[5]??2);assert([2,6].includes(testRadius));const weights=[[1/3,1/3,1/3],[.8,.1,.1],[.1,.8,.1],[.1,.1,.8],[.45,.45,.1],[.1,.45,.45],[.45,.1,.45]];
let checkedExcessNegative=false;let G={sites:0,grounded:0,partial:0,unsupported:0,deformationHolds:0,otherHolds:0,badTopology:0,sourceGapSites:0,sourcePenetrationSites:0,sourceHoleSamples:0,sourceGapSamples:0,sourcePenetrationSamples:0,sourceValidSamples:0,newGapSites:0,newPenetrationSites:0,newGapSamples:0,newPenetrationSamples:0,newSupportSamples:0,actualUnsupportedSamples:0,capPlaneChecks:0,capHoleSamples:0,capGapSamples:0,capPenetrationSamples:0,capMaxAbs:0,gpuPlaneChecks:0,gpuHoleSamples:0,gpuMaxAbs:0,gpuGapSamples:0,gpuPenetrationSamples:0,topExact:0,totalTriangles:0,maxTriangles:0,maxDeformMeters:0,maxRelativeHeightDeform:0,maxSharedDeltaMeters:0,minDoubleArea:Infinity,minVolume:Infinity,maxOldGap:0,maxOldPenetration:0,maxNewGap:0,maxNewPenetration:0,unsupportedArea:0,totalArea:0,validArea:0,floatsExactOutside:0,physicalMeshR1Exact:0,visualProfiles:0,maxProfilePoints:0,maxProfileClipError:0,lowerGeometryExactBottomCaps:0,lowerSideTriangles:0,maxLowerVertices:0,maxLowerAreaError:0,maxCombinedAreaError:0,visualEquivalentSites:0,profileSamples:0};
const errors=[],statuses={},siteData=[];
function inside(p,t){const a=t.p,b=t.q,c=t.r;const det=(u,v,w)=>(v[0]-u[0])*(w[1]-u[1])-(v[1]-u[1])*(w[0]-u[0]),A=[a[0],a[2]],B=[b[0],b[2]],C=[c[0],c[2]],den=det(A,B,C);let w1=det(A,p,C)/den,w2=det(A,B,p)/den;return w1>=-1e-7&&w2>=-1e-7&&w1+w2<=1+1e-7?[1-w1-w2,w1,w2]:null}
for(let gx=-testRadius;gx<=testRadius;gx++)for(let gz=-testRadius;gz<=testRadius;gz++)for(let i=0;i<24;i++){
 const radius=((i%6)+1)*9,x=gx*9+Math.cos(i*2.39996)*radius,z=gz*9+Math.sin(i*2.39996)*radius,g=F.height(x,z);
 if(g===null)continue;
 const s=.7+F.hash(i,2)*.5,C=Math.cos(i),S=Math.sin(i),world=p=>[x+s*(C*p[0]+S*p[2]),g+s*p[1],z+s*(-S*p[0]+C*p[2])];
 const f=Math.fround,mc=f(C*s),ms=f(S*s),mv=f(s),worldGPU=p=>[f(f(f(mc*f(p[0]))+f(ms*f(p[2])))+f(x)),f(f(mv*f(p[1]))+f(g)),f(f(f(-ms*f(p[0]))+f(mc*f(p[2])))+f(z))];
 const res=F.groundedPillarGeometry(x,g,z,s,i);if(!checkedExcessNegative&&res.status==='GROUNDED'){const wrong=F.groundedPillarGeometry(x,g+1.2,z,s,i);assert.equal(wrong.status,'HOLD_EXCESS_SURFACE_DEFORMATION');assert.equal(wrong.array,null);checkedExcessNegative=true}G.sites++;statuses[res.status]=(statuses[res.status]||0)+1;
 if(res.status==='GROUNDED')G.grounded++;else if(res.status==='HOLD_PARTIAL_SUPPORT')G.partial++;else if(res.status==='HOLD_NO_SUPPORTED_FOOTPRINT')G.unsupported++;else if(res.status==='HOLD_EXCESS_SURFACE_DEFORMATION')G.deformationHolds++;else G.otherHolds++;
 // The actual closed physical mesh remains exactly R1; visual surfaces form
 // the same mathematical boundary but retain original interpolation above y=0.
 const oldPhys=G1(x,g,z,s,i);assert.equal(res.status,oldPhys.status);assert.deepEqual(res.array,oldPhys.array);G.physicalMeshR1Exact++;
 if(res.array){
  assert.deepEqual(res.lower.filter(t=>t.n[1]<0),res.array.filter(t=>t.n[1]<0));G.lowerGeometryExactBottomCaps++;
  const lowerSide=res.lower.filter(t=>t.n[1]>=0);assert(lowerSide.every(t=>pts(t).every(v=>v[1]<=1e-12)));
  G.lowerSideTriangles+=lowerSide.length;G.maxLowerVertices=Math.max(G.maxLowerVertices,res.lower.length*3);
  const triArea=t=>Math.hypot(...cross(sub(t.q,t.p),sub(t.r,t.p)))/2;
  const lowerActual=lowerSide.reduce((a,t)=>a+triArea(t),0),physActual=res.array.filter(t=>t.n[1]===.2).reduce((a,t)=>a+triArea(t),0);
  let lowerExpected=0,upperExpected=0,physExpected=0;
  const negInt=(a,b)=>a>=0&&b>=0?0:a<=0&&b<=0?-(a+b)/2:a<0?(-a)*(-a)/(2*(b-a)):(-b)*(-b)/(2*(a-b));
  for(let f=0;f<6;f++){
   const P=res.profiles[f];assert(P.length>=2&&P.length<=8&&Math.abs(P[0][0])<1e-8&&Math.abs(P[P.length-1][0]-1)<1e-8);
   G.visualProfiles++;G.maxProfilePoints=Math.max(G.maxProfilePoints,P.length);
   for(let k=0;k<P.length-1;k++){
    const [a,u]=P[k],[b,v]=P[k+1];assert(b>a);
    const w=.35*(b-a),N=negInt(u,v),pos=(u+v)/2+N;
    lowerExpected+=w*N;upperExpected+=w*(2.5-pos);physExpected+=w*(2.5-(u+v)/2);
    for(let j=0;j<=10;j++){
     const t=a+(b-a)*j/10,y=u+(v-u)*j/10,Q=res.profile;let pred=Q[f*16+1];
     for(let m=0;m<7;m++){const l=Q[f*16+m*2],r=Q[f*16+m*2+2];if(r>l&&t>=l-1e-7&&t<=r+1e-7){pred=Q[f*16+m*2+1]+(Q[f*16+m*2+3]-Q[f*16+m*2+1])*Math.max(0,Math.min(1,(t-l)/(r-l)));break}}
     G.maxProfileClipError=Math.max(G.maxProfileClipError,Math.abs(pred-y));G.profileSamples++;
    }
   }
  }
  const e1=Math.abs(lowerActual-lowerExpected),e2=Math.max(Math.abs(physActual-physExpected),Math.abs(upperExpected+lowerActual-physActual));assert(e1<1e-9&&e2<1e-9,[gx,gz,i,e1,e2]);
  G.maxLowerAreaError=Math.max(G.maxLowerAreaError,e1);G.maxCombinedAreaError=Math.max(G.maxCombinedAreaError,e2);G.visualEquivalentSites++;
 }
 let A=res.array||old;const topo=topology(A),top=A.filter(t=>t.n[1]===1&&pts(t).every(p=>p[1]===2.5)),bottom=A.filter(t=>t.n[1]<0);
 const bad=topo.boundary||topo.nonmanifold||topo.orientation||topo.degen||topo.inward||!topo.connected||topo.euler!==2||topo.volume<=0;
 if(bad){G.badTopology++;errors.push({site:[gx,gz,i],status:res.status,topo})}
 assert.deepEqual(top,oldCaps);G.topExact++;
 const bound=Math.max(...A.flatMap(pts).map(p=>p[1]))===2.5&&Math.abs(Math.max(...A.flatMap(pts).map(p=>p[0]))-.35)<1e-12;assert(bound);
 G.totalTriangles+=A.length;G.maxTriangles=Math.max(G.maxTriangles,A.length);G.minDoubleArea=Math.min(G.minDoubleArea,topo.minDoubleArea);G.minVolume=Math.min(G.minVolume,topo.volume);
 G.maxDeformMeters=Math.max(G.maxDeformMeters,res.maxDelta||0);G.maxRelativeHeightDeform=Math.max(G.maxRelativeHeightDeform,(res.maxDelta||0)/(s*2.5));G.maxSharedDeltaMeters=Math.max(G.maxSharedDeltaMeters,res.maxShared||0);
 G.unsupportedArea+=res.unsupported*s*s;G.validArea+=res.supported*s*s;G.totalArea+=res.groundArea*s*s;
 let oldGap=false,oldPen=false,newGap=false,newPen=false;
 const ring=[[0,0,0],...Array.from({length:6},(_,q)=>[.35*Math.cos(q*Math.PI/3),0,.35*Math.sin(q*Math.PI/3)])];
 for(const p of ring){
  const W=world(p),h=F.surface(W[0],W[2]);if(h===null){G.sourceHoleSamples++;G.actualUnsupportedSamples++;continue}G.sourceValidSamples++;
  const ori=g-h;if(ori>.03){oldGap=true;G.sourceGapSamples++;G.maxOldGap=Math.max(G.maxOldGap,ori)}if(ori<-.03){oldPen=true;G.sourcePenetrationSamples++;G.maxOldPenetration=Math.max(G.maxOldPenetration,-ori)}
  const hit=bottom.map(t=>[t,inside([p[0],p[2]],t)]).find(q=>q[1]);if(!hit){errors.push({site:[gx,gz,i],missingBottomProbe:true});continue}
  const yp=hit[1].reduce((a,w,j)=>a+w*pts(hit[0])[j][1],0),delta=g+yp*s-h;G.newSupportSamples++;
  if(delta>.03){newGap=true;G.newGapSamples++;G.maxNewGap=Math.max(G.maxNewGap,delta)}if(delta<-.03){newPen=true;G.newPenetrationSamples++;G.maxNewPenetration=Math.max(G.maxNewPenetration,-delta)}
 }
 G.sourceGapSites+=Number(oldGap);G.sourcePenetrationSites+=Number(oldPen);G.newGapSites+=Number(newGap);G.newPenetrationSites+=Number(newPen);
 for(const t of bottom)for(const w of weights){
  const L=[0,1,2].map(axis=>w.reduce((a,v,j)=>a+v*Math.fround(pts(t)[j][axis]),0)),W=world(L),h=F.surface(W[0],W[2]);
  if(h===null){G.capHoleSamples++;continue}G.capPlaneChecks++;
  const error=W[1]-h;G.capMaxAbs=Math.max(G.capMaxAbs,Math.abs(error));
  if(error>.03)G.capGapSamples++;if(error<-.03)G.capPenetrationSamples++;
  const Gw=pts(t).map(worldGPU),Gpos=[0,1,2].map(j=>w.reduce((a,v,k)=>a+v*Gw[k][j],0)),Gh=F.surface(Gpos[0],Gpos[2]);if(Gh===null){G.gpuHoleSamples++;continue}
  const ge=Gpos[1]-Gh;G.gpuPlaneChecks++;G.gpuMaxAbs=Math.max(G.gpuMaxAbs,Math.abs(ge));if(ge>.03)G.gpuGapSamples++;if(ge<-.03)G.gpuPenetrationSamples++;
 }
 siteData.push({site:[gx,gz,i],status:res.status,topo,maxDelta:res.maxDelta,unsupportedFraction:res.unsupported/res.groundArea});
}
assert(G.maxProfileClipError<1e-6);console.log(JSON.stringify({status:'PENDING_NATIVE',source:sha(base),candidate:sha(candidate),mesh:G,statuses,errors:errors.slice(0,25),errorCount:errors.length,deformationNegativeRejected:checkedExcessNegative,shaderSideEndpointChecks,scope:'Exact real source '+((testRadius*2+1)**2)+' cell origins / '+G.sites+' sites. Top and world transform unchanged. Source gameplay collider separate HOLD. Partial/unsupported footprints and excessive deformation explicitly retained.'},null,2));
fs.writeFileSync(dir+'/private-site-audit.json',JSON.stringify(siteData));
