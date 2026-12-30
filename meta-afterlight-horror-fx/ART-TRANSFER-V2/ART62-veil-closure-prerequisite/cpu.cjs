const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const base=fs.readFileSync(process.argv[2],'utf8'),cand=fs.readFileSync(process.argv[3],'utf8'),dir=process.argv[4],sha=s=>crypto.createHash('sha256').update(s).digest('hex');
assert.equal(sha(base),'640d15284c569baf8578f19f0815af7fa97a8221721290a1266bdf85935eb26a');assert.equal(sha(cand),'a8b078d5c27db49e996c59c9255bd6ded9c374da5bf5b496c906142b1db05dc4');
function extract(s){return s.slice(s.indexOf('function pillar(){'),s.indexOf('const ruinMesh='))}
function mesh(s){return new Function('const TAU=Math.PI*2;function tri(a,p,q,r,n,c){a.push({p,q,r,n,c})}function makeBuffer(a){return a}'+extract(s)+';return pillar();')()}
const old=mesh(base),newM=mesh(cand);assert.equal(cand.replace(extract(cand),extract(base)),base);
const vk=p=>p.map(v=>Math.round(v*1e9)).join(','),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const pts=t=>[t.p,t.q,t.r],flat=m=>Float32Array.from(m.flatMap(t=>pts(t).flatMap(p=>[...p,...t.n,...t.c])));
function audit(m){
 const V=new Map(),E=new Map();let inward=0,outward=0,degen=0,volume=0,minDoubleArea=Infinity,minNormalAgreement=Infinity;
 for(const t of m){const ps=pts(t),ids=ps.map(vk);
  for(let k=0;k<3;k++){V.set(ids[k],ps[k]);const a=ids[k],b=ids[(k+1)%3],id=[a,b].sort().join('|');let arr=E.get(id)||[];arr.push([a,b]);E.set(id,arr)}
  const n=cross(sub(t.q,t.p),sub(t.r,t.p)),len=Math.hypot(...n);minDoubleArea=Math.min(minDoubleArea,len);if(len<1e-10)degen++;
  let agree=dot(n,t.n)/(len*Math.hypot(...t.n));minNormalAgreement=Math.min(minNormalAgreement,agree);if(agree<0)inward++;else outward++;volume+=dot(t.p,cross(t.q,t.r))/6;
 }
 const edges=[...E.values()],boundaryEdges=edges.filter(e=>e.length===1).length,nonmanifoldEdges=edges.filter(e=>e.length>2).length,orientationMismatch=edges.filter(e=>e.length===2&&!(e[0][0]===e[1][1]&&e[0][1]===e[1][0])).length;
 const all=[...V.values()],aabb=[0,1,2].map(i=>[Math.min(...all.map(p=>p[i])),Math.max(...all.map(p=>p[i]))]);
 const adjacency=new Map([...V.keys()].map(k=>[k,[]]));for(const e of edges){const [a,b]=e[0];adjacency.get(a).push(b);adjacency.get(b).push(a)}
 const seen=new Set(),queue=[[...V.keys()][0]];while(queue.length){const k=queue.pop();if(seen.has(k))continue;seen.add(k);queue.push(...adjacency.get(k))}
 return {triangles:m.length,weldedVertices:V.size,uniqueEdges:E.size,boundaryEdges,nonmanifoldEdges,orientationMismatch,degenerate:degen,inward,outward,signedVolume:volume,minDoubleArea,minNormalAgreement,aabb,euler:V.size-E.size+m.length,connected:seen.size===V.size};
}
const prev=audit(old),next=audit(newM);assert.equal(prev.boundaryEdges,12);assert.equal(prev.inward,12);assert.equal(next.triangles,24);assert.equal(next.boundaryEdges,0);assert.equal(next.nonmanifoldEdges,0);assert.equal(next.orientationMismatch,0);assert.equal(next.degenerate,0);assert.equal(next.inward,0);assert(next.connected);assert.equal(next.euler,2);
assert(Math.abs(next.signedVolume-(3*Math.sqrt(3)/2*.35**2*2.5))<1e-12);
// Fail closed on actual candidate topology mutations without changing the game.
const missing=audit(newM.filter((_,i)=>i!==12));assert(missing.boundaryEdges===3);
const flipped=audit(newM.map((t,i)=>i===13?{...t,q:t.r,r:t.q}:t));assert(flipped.orientationMismatch===3&&flipped.inward===1);
const duplicate=audit([...newM,newM[12]]);assert(duplicate.nonmanifoldEdges===3);
const shifted=audit(newM.map((t,i)=>i===13?{...t,p:[t.p[0]+.01,t.p[1],t.p[2]]}:t));assert(shifted.boundaryEdges>0);
const negativeControls={removedCapBoundaryEdges:missing.boundaryEdges,flippedCapOrientationMismatches:flipped.orientationMismatch,duplicatedCapNonmanifoldEdges:duplicate.nonmanifoldEdges,brokenWeldBoundaryEdges:shifted.boundaryEdges};
let maxPos=0,exactSides=0;for(let i=0;i<old.length;i++){
 const a=old[i],b=newM[i];assert.deepEqual(a.n,b.n);assert.deepEqual(a.c,b.c);
 const pa=pts(a),pb=pts(b);assert.deepEqual(pa.map(vk).sort(),pb.map(vk).sort());
 for(const p of pa){const q=pb.find(v=>vk(v)===vk(p));const err=Math.hypot(...sub(p,q));if(err===0)exactSides++;maxPos=Math.max(maxPos,err)}
}
assert(maxPos<1e-15);assert.deepEqual(prev.aabb,next.aabb);
let rimMatches=0,convexConstraints=0,minPlane=0;for(let j=0;j<6;j++){
 const s=old[j*2],cap0=newM[12+j*2],cap1=newM[13+j*2];
 assert.deepEqual(s.c,cap0.c);assert.deepEqual(s.c,cap1.c);
 assert(pts(cap0).every(p=>p[1]===0));assert(pts(cap1).every(p=>p[1]===2.5));
 for(const p of pts(cap0).slice(1))assert(pts(s).some(v=>vk(p)===vk(v)));for(const p of pts(cap1).slice(1))assert(pts(old[j*2+1]).some(v=>vk(p)===vk(v)));rimMatches+=2
}
for(const t of newM){let n=cross(sub(t.q,t.p),sub(t.r,t.p));for(const u of newM.flatMap(pts)){let v=dot(n,sub(u,t.p));assert(v<1e-12);minPlane=Math.min(minPlane,v);convexConstraints++}}
const B=flat(old),C=flat(newM);fs.writeFileSync(dir+'/source-buffer.json',JSON.stringify({old:Array.from(B),repaired:Array.from(C),oldSHA256:sha(Buffer.from(B.buffer)),newSHA256:sha(Buffer.from(C.buffer)),oldLength:B.length,newLength:C.length}));
const sourceFns=base.slice(base.indexOf('const V3=Float32Array'),base.indexOf('function perspective('));
const moveSrc=base.slice(base.indexOf('function move(dt)'),base.indexOf('function draw(mesh,world)'));
const terrain=new Function(sourceFns+';const STEP=1.5;return {height,surface,hash};')();
assert(moveSrc.includes('surface(x,z)')&&!moveSrc.includes('ruinMesh')&&!moveSrc.includes('pillar('));
const sim=new Function(sourceFns+';const STEP=1.5;let active=true,keys=new Set(["d"]),touch={mx:0,my:0},yaw=0,jumpQueued=false,p={x:0,y:surface(0,0)+.35,z:0,vx:0,vz:0,vy:0,ground:true},targets=[],lastSafe={x:0,z:0};'+moveSrc+';return ()=>{move(1/60);return {...p}}')();
let inside=0,minDist=Infinity,approach=[];const r=.35*(.7+terrain.hash(0,2)*.5),h=terrain.height(9,0),top=h+2.5*r/.35;
for(let i=0;i<128;i++){const p=sim();if(p.x>=0&&p.x<9&&p.z>=0&&p.z<9&&h!==null){const dx=p.x-9,dz=p.z;minDist=Math.min(minDist,Math.hypot(dx,dz));const within=Math.abs(dz)<=r*Math.sqrt(3)/2&&Math.abs(dx)+Math.abs(dz)/Math.sqrt(3)<=r&&p.y+.4>h&&p.y+.4<top;if(within){inside++;approach.push({frame:i+1,centerInside:true})}}}
assert(inside>0&&minDist<r);
// Source ground contact remains an independent HOLD: original draw uses quantized
// height(center), not surface() for its real triangulated terrain footprint.
let siteCount=0,footSamples=0,above=0,below=0,holes=0,maxGap=0,maxPen=0,aboveSites=0,belowSites=0;
for(let gx=-2;gx<=2;gx++)for(let gz=-2;gz<=2;gz++)for(let i=0;i<24;i++){
 const radius=((i%6)+1)*9,x=gx*9+Math.cos(i*2.39996)*radius,z=gz*9+Math.sin(i*2.39996)*radius,g=terrain.height(x,z);
 if(g===null)continue;siteCount++;let siteAbove=false,siteBelow=false;
 const scale=.7+terrain.hash(i,2)*.5,local=.35*scale;
 const sample=[[x,z],...Array.from({length:6},(_,j)=>{let a=j*Math.PI/3;return[x+local*Math.cos(a-i),z+local*Math.sin(a-i)]})];
 for(const [u,v] of sample){
  const h=terrain.surface(u,v);if(h===null){holes++;continue}footSamples++;
  const delta=g-h;if(delta>.03){above++;siteAbove=true;maxGap=Math.max(maxGap,delta)}else if(delta<-.03){below++;siteBelow=true;maxPen=Math.max(maxPen,-delta)}
 }
 aboveSites+=Number(siteAbove);belowSites+=Number(siteBelow)
}
assert(aboveSites>0&&belowSites>0);
const sourceGroundContact={testedSourceCellOrigins:25,drawnSiteCount:siteCount,validFootprintSamples:footSamples,terrainHoleSamples:holes,aboveToleranceSamples:above,belowToleranceSamples:below,aboveToleranceSites:aboveSites,belowToleranceSites:belowSites,toleranceMeters:.03,maxExistingGroundGapMeters:maxGap,maxExistingGroundPenetrationMeters:maxPen,status:'HOLD_ORIGINAL_PLACEMENT_UNCHANGED'};
const oldRefs=base.slice(base.indexOf('gl.uniform1i(u.artClass,1);'),base.indexOf('gl.uniform1i(u.artClass,2);'));assert(cand.includes(oldRefs));
console.log(JSON.stringify({status:'PASS_CPU_GEOMETRY_PREREQUISITE_CONTACT_HOLD',sourceSHA256:sha(base),candidateSHA256:sha(cand),old:prev,repaired:next,sideAttributesExact:12,sideVerticesExact:exactSides,sideVerticesTotal:36,maxSideSeamPositionDeltaMeters:maxPos,capRimMatches:rimMatches,convexHalfspaceTests:convexConstraints,signedVolumeAnalytic:3*Math.sqrt(3)/2*.35**2*2.5,geometryBufferBytes:[B.byteLength,C.byteLength],negativeControls,sourceGeometryAndPlacementUnchangedOutsidePillar:true,sourceMovementUnchanged:true,sourceTerrainOnlyPhysics:true,sourceGroundContact,actualSourceMoveControlledContact:{simulatedSteps:128,insideFrames:inside,approachFrames:approach,minCenterDistanceMeters:minDist,pillarRadiusMeters:r,contactStatus:'HOLD_ORIGINAL_REACHABLE_PILLAR_WITHOUT_COLLIDER'},noBevel:true},null,2))
