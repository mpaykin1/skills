'use strict';
// Candidate: remove ONLY branch tube prefix wholly buried inside its existing connected parent branch/trunk.
// Every retained source side triangle and all visible original position/grain/motion bytes unchanged.
// Preserve dependent branch center rings, vine exact surface sockets and every order-3 leaf branch.
const T=require('three'),{MeshBVH}=require('three-mesh-bvh'),{triangleContactWitness}=require('./triangle-contact-witness.cjs');
const identity=new T.Matrix4(),dirs=[[1,.317,.193],[-.293,1,.471],[.411,-.563,1]].map(a=>new T.Vector3(...a).normalize());
function meshOf(batch,span,from=0,to=span.steps){
 const sides=span.sides,first=span.first+from*sides,count=(to-from+1)*sides;
 const pos=new Float32Array(batch.position.slice(first*3,(first+count)*3)),orig=batch.index;const ind=[];
 // Exact original side faces for all retained rings.
 for(let j=from;j<to;j++)for(let i=0;i<sides*6;i++)ind.push(orig[span.start+j*sides*6+i]-first);
 // The original fan orientation at the cut; visible far cap is byte-for-byte original indices after remap.
 for(let k=1;k<sides-1;k++){const tip=(to-from)*sides;ind.push(0,k+1,k,tip,tip+k,tip+k+1);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setIndex(ind);
 const tree=new MeshBVH(geo,{indirect:true});return {geo,tree,pos,ind};
}
function allInternalRing(batch,span,k,trunk,probe){
 const i=(span.first+k*span.sides)*3;
 for(let j=0;j<span.sides;j++){
  const p=new T.Vector3(Math.fround(batch.position[i+j*3]),Math.fround(batch.position[i+j*3+1]),Math.fround(batch.position[i+j*3+2]));
  // Three independent ray parities. If points approach the boundary or rays disagree, do not trim.
  for(const d of dirs){
   const hits=trunk.tree.raycast(new T.Ray(p,d),T.DoubleSide).map(h=>h.distance).filter(Number.isFinite).sort((a,b)=>a-b);
   probe.rays++;const distinct=[];
   for(const t of hits)if(t>=0&&(!distinct.length||Math.abs(t-distinct.at(-1))>1e-6))distinct.push(t);
   if(!distinct.length||distinct[0]<.002||distinct.length%2!==1){probe.rejectedRays++;return false;}
  }
 }
 return true;
}
function hasBoundaryIntersection(a,b,probe){
 return a.tree.bvhcast(b.tree,identity,{intersectsTriangles(t1,t2){
  probe.triangleWitnessCalls++;const q=triangleContactWitness(t1,t2);
  if(q.kind==='unresolved'){probe.uncertainTriangleWitness++;return true;}
  return q.kind!=='none';
 }});
}
function newStartCapHasUnintendedSelf(remaining,span,cut,probe){
 const sideCount=(span.steps-cut)*span.sides*2,indices=remaining.geo.index.array,tree=remaining.tree;
 const isNewCap=i=>i>=sideCount&&(i-sideCount)%2===0;
 return tree.bvhcast(tree,identity,{intersectsTriangles(t1,t2,i,j){
  if(i>=j)return false;i=tree.resolveTriangleIndex(i);j=tree.resolveTriangleIndex(j);
  if(!isNewCap(i)&&!isNewCap(j))return false;
  const a=[indices[3*i],indices[3*i+1],indices[3*i+2]];
  if(a.includes(indices[3*j])||a.includes(indices[3*j+1])||a.includes(indices[3*j+2]))return false;
  probe.newCapSelfOracleCalls++;const w=triangleContactWitness(t1,t2);
  if(w.kind==='unresolved'){probe.newCapUncertain++;return true;}
  return w.kind!=='none';
 }});
}
function planPrefix(batch,span,trunk,probe,maxCut){
 let max=-1;
 for(let k=0;k<=maxCut&&k<span.steps;k++){
  if(!allInternalRing(batch,span,k,trunk,probe))break;
  max=k;
 }
 for(let k=max;k>=1;k--){
  const hidden=meshOf(batch,span,0,k);
  // All prefix ring vertices have passed three strict interior checks.
  // Verify actual prefix surface and future hidden cap do not hit the real trunk boundary.
  if(hasBoundaryIntersection(hidden,trunk,probe)){probe.prefixBoundaryReject++;continue;}
  const remaining=meshOf(batch,span,k,span.steps),contact=hasBoundaryIntersection(remaining,trunk,probe);
  if(!contact){probe.detachedReject++;continue;}
  if(newStartCapHasUnintendedSelf(remaining,span,k,probe)){probe.newCapSelfReject++;continue;}
  return k;
 }
 return 0;
}

function vertexPoint(batch,span,j,k){let a=(span.first+j*span.sides+k)*3;return new T.Vector3(...batch.position.slice(a,a+3));}
function nearestRing(span,p){let d=Infinity,i=-1;span.rings.forEach((q,j)=>{const a=q.distanceToSquared(p);if(a<d){d=a;i=j;}});return {i,d};}
function exactSocket(batch,span,p){
 let d=Infinity,ring=-1,side=-1;
 for(let j=0;j<=span.steps;j++)for(let k=0;k<span.sides;k++){const e=vertexPoint(batch,span,j,k).distanceToSquared(p);if(e<d){d=e;ring=j;side=k;}}
 return {ring,side,d};
}
function trimHiddenBranchPrefixes(world){
 const receipt={method:'actual Float32 branch prefix wholly within existing parent, triple interior parity/boundary/retained parent-contact/new-cap oracle; exclude leaf order3 and retain prior ring for every original child/vine source anchor',trees:[],rays:0,rejectedRays:0,triangleWitnessCalls:0,uncertainTriangleWitness:0,prefixBoundaryReject:0,detachedReject:0,newCapSelfOracleCalls:0,newCapUncertain:0,newCapSelfReject:0,dependencyHold:0,leafBranchUnchanged:0,childAnchorsVerified:0,vineSocketsVerified:0,vineEndSocketsVerified:0,trimmedBranches:0,removedHiddenSourceRings:0,removedHiddenSourceVertices:0,removedHiddenSourceTriangles:0,retainedBranchSideTriangles:0,exactRetainedArrays:true,allDependentAnchorsExact:true,allVineAndLeafArraysUnchanged:true};
 const vineBefore=[world.vines.position,world.vines.grain,world.vines.motion,world.vines.index].map(a=>a.slice()),leafBefore=[world.leaves.position,world.leaves.grain,world.leaves.motion,world.leaves.index].map(a=>a.slice());
 for(const t of world.grove){
  const b=t.wood,plans=new Map(),parentCache=new Map(),anchors=[],r={id:t.id,cuts:[]};
  for(let j=0;j<b.spans.length;j++){
   const s=b.spans[j];if(s.kind!=='branch')continue;
   let maxCut=s.steps-1,uncertain=false;
   // Record every original dependent source attachment even while leaves remain untouched.
   for(const child of b.spans.filter(x=>x.parent===s)){
    const p=child.rings[0].clone(),a=nearestRing(s,p);
    if(a.i<0||a.d>1e-12){uncertain=true;continue;}
    anchors.push({kind:'child-center',span:s,ring:a.i,point:p});maxCut=Math.min(maxCut,a.i-1);
   }
   for(const vine of world.vines.spans.filter(x=>x.parent===s)){
    for(const [key,which] of [['socket','vine-socket'],['endSocket','vine-end-socket']]){
     if(!vine[key])continue;
     const p=vine[key].clone(),a=exactSocket(b,s,p);if(a.ring<0||a.d>1e-12){uncertain=true;continue;}
     anchors.push({kind:which,span:s,ring:a.ring,side:a.side,point:p});maxCut=Math.min(maxCut,a.ring-1);
    }
   }
   if(s.order===3){receipt.leafBranchUnchanged++;plans.set(s,0);continue;}
   if(uncertain||!s.parent||maxCut<1){receipt.dependencyHold++;plans.set(s,0);continue;}
   // The parent may already have a hidden trim plan. Test against the geometry that will ACTUALLY remain.
   let parent=parentCache.get(s.parent);
   if(!parent){parent=meshOf(b,s.parent,plans.get(s.parent)||0,s.parent.steps);parentCache.set(s.parent,parent);}
   const cut=planPrefix(b,s,parent,receipt,maxCut);plans.set(s,cut);
   if(cut){r.cuts.push({span:j,order:s.order,cut,originalSteps:s.steps,remainingSteps:s.steps-cut,sides:s.sides});receipt.trimmedBranches++;receipt.removedHiddenSourceRings+=cut;receipt.removedHiddenSourceVertices+=cut*s.sides;receipt.removedHiddenSourceTriangles+=cut*s.sides*2;}
  }
  receipt.trees.push(r);const P=[],G=[],M=[],I=[];
  for(const s of b.spans){
   const cut=plans.get(s)||0,oldFirst=s.first,oldSteps=s.steps,newFirst=P.length/3,newStart=I.length,oldStart=s.start,rem=oldSteps-cut,num=(rem+1)*s.sides,offset=(oldFirst+cut*s.sides)*3;
   const oldP=b.position.slice(offset,offset+num*3),oldG=b.grain.slice(offset,offset+num*3),oldM=b.motion.slice(offset,offset+num*3);
   P.push(...oldP);G.push(...oldG);M.push(...oldM);
   if(!cut){for(let i=s.start;i<s.end;i++)I.push(b.index[i]-oldFirst+newFirst);}
   else{
    for(let j=cut;j<oldSteps;j++)for(let k=0;k<s.sides*6;k++){const oi=b.index[oldStart+j*s.sides*6+k],ni=oi-(oldFirst+cut*s.sides)+newFirst;if(ni<newFirst||ni>=newFirst+num)throw Error('retained source index mapping');I.push(ni);}
    receipt.retainedBranchSideTriangles+=rem*s.sides*2;
    for(let k=1;k<s.sides-1;k++){const tip=newFirst+rem*s.sides;I.push(newFirst,newFirst+k+1,newFirst+k,tip,tip+k,tip+k+1);}
   }
   if(P.slice(newFirst*3,(newFirst+num)*3).some((v,k)=>v!==oldP[k])||G.slice(newFirst*3,(newFirst+num)*3).some((v,k)=>v!==oldG[k])||M.slice(newFirst*3,(newFirst+num)*3).some((v,k)=>v!==oldM[k]))throw Error('retained source array mismatch');
   s.first=newFirst;s.start=newStart;s.end=I.length;s.steps=rem;if(cut)s.rings=s.rings.slice(cut);
  }
  b.position=P;b.grain=G;b.motion=M;b.index=I;
  // Exact original parent anchor location and preceding source ring must remain.
  for(const a of anchors){
   const cut=plans.get(a.span)||0,j=a.ring-cut;if(j<=0||j>a.span.steps)throw Error('dependent anchor/transition ring removed');
   const q=a.kind==='child-center'?a.span.rings[j]:vertexPoint(b,a.span,j,a.side);if(!q.equals(a.point))throw Error('dependent source anchor changed');
   if(a.kind==='child-center')receipt.childAnchorsVerified++;else if(a.kind==='vine-socket')receipt.vineSocketsVerified++;else receipt.vineEndSocketsVerified++;
  }
 }
 for(const [group,saved] of [[world.vines,vineBefore],[world.leaves,leafBefore]]){
  for(const [i,key] of ['position','grain','motion','index'].entries())if(group[key].length!==saved[i].length||group[key].some((v,j)=>v!==saved[i][j]))throw Error('vine/leaf source arrays changed');
 }
 return receipt;
}
module.exports={trimHiddenBranchPrefixes};
