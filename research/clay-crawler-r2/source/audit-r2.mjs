import fs from 'node:fs';import assert from 'node:assert/strict';import {createCreature,T} from './creator.mjs';import {createCreature as oldCreature} from '../clay-multilegged-r1/creator.mjs';import {jumpTiming} from './gait.mjs';
const D=(a,b)=>Math.hypot(...a.map((v,j)=>v-b[j])),acts=['idle','walk','run','attack','jump'],dur={idle:1.45,walk:1.45,run:.76,attack:1.3,jump:jumpTiming.duration};
const report=[];
for(let c of [4,6]){
 let m=createCreature(c,false),old=oldCreature(c,false),r={count:c,sourcePieces:m.sourcePieces,sourceTotal:m.sourceCount,instances:m.visibleInstances,triangles:m.renderTriangles,oldLimbPosesExact:0,allInstanceMatrices:0,maxInstancingMatrixDelta:0,actions:{},fingerMotions:[]};
 const v=new T.Vector3(),M=new T.Matrix4(),oldHead=new T.Box3(),newHead=new T.Box3(),body=new T.Box3();
 old.pose(0,'idle');m.pose(0,'idle');oldHead.setFromObject(old.neck,true);newHead.setFromObject(m.neck,true);body.setFromObject(m.body.getObjectByName('source cuirass horizontal'),true);
 r.head={oldMin:oldHead.min.toArray(),oldMax:oldHead.max.toArray(),newMin:newHead.min.toArray(),newMax:newHead.max.toArray(),torsoMax:body.max.toArray(),raised:newHead.max.y-oldHead.max.y,forward:newHead.max.z-oldHead.max.z};
 assert(r.head.raised>.1&&r.head.forward>.03&&newHead.max.y>body.max.y+.2);
 let baseFinger=m.legs.filter(x=>x.arm).flatMap(x=>x.fingers.map(f=>f.f.rotation.x));
 for(let mode of acts){
  let res={samples:0,fullMeshSamples:0,vertexChecks:0,minAllMeshY:Infinity,groundContactError:0,airClearance:Infinity,minSupport:c,airFrames:0,groundFrames:0,maxIK:0,maxSlide:0,minReach:Infinity,maxFlex:0,fullMeshMaxHeight:0};
  let previous=[];
  for(let i=0;i<=180;i++){
   let t=dur[mode]*i/180,p=m.pose(t,mode);
   if(mode!=='jump'){let o=old.pose(t,mode);for(let j=0;j<c;j++){let a=p[j],b=o[j];for(let k of ['row','side','arm','hip','knee','ankle','l1','l2','stance','ground','rootZ','flex'])assert.deepEqual(a[k],b[k]);r.oldLimbPosesExact++}}
   let support=p.filter(x=>x.stance).length;res.minSupport=Math.min(res.minSupport,support);
   for(let j=0;j<c;j++){let a=p[j];res.maxIK=Math.max(res.maxIK,Math.abs(D(a.hip,a.knee)-a.l1),Math.abs(D(a.knee,a.ankle)-a.l2));res.minReach=Math.min(res.minReach,a.l1+a.l2-D(a.hip,a.ankle));let world=[...a.ankle];world[2]+=a.rootZ;if(previous[j]?.stance&&a.stance)res.maxSlide=Math.max(res.maxSlide,D(world,previous[j].world));a.world=world;res.maxFlex=Math.max(res.maxFlex,a.flex)}
   previous=p;res.samples++;
  }
  const phaseSet=[...new Set([...Array.from({length:21},(_,i)=>i/20),...(mode==='jump'?[.16,.31999,.32,.32001,.45,.55,.70,.77999,.78,.78001,.88]:[])])].sort((a,b)=>a-b);
  for(let q of phaseSet){
   const p=m.pose(q*dur[mode],mode),feet=m.auditFeet(),support=p.filter(s=>s.stance).length;
   if(mode==='jump'){if(p[0].flight){assert(support===0);res.airFrames++}else{assert(support===c);res.groundFrames++}}
   for(let j=0;j<c;j++){if(p[j].stance)res.groundContactError=Math.max(res.groundContactError,Math.abs(feet[j].minY));else res.airClearance=Math.min(res.airClearance,feet[j].minY)}
   let lo=Infinity,hi=-Infinity;
   for(let {im,list} of m.instances){let pa=im.geometry.attributes.position;for(let j=0;j<list.length;j++){im.getMatrixAt(j,M);M.premultiply(m.root.matrixWorld);for(let k=0;k<16;k++)r.maxInstancingMatrixDelta=Math.max(r.maxInstancingMatrixDelta,Math.abs(M.elements[k]-list[j].matrixWorld.elements[k]));assert(im.geometry===list[j].geometry&&im.material===list[j].material);r.allInstanceMatrices++;for(let k=0;k<pa.count;k++){v.fromBufferAttribute(pa,k).applyMatrix4(M);lo=Math.min(lo,v.y);hi=Math.max(hi,v.y);res.vertexChecks++}}}
   res.minAllMeshY=Math.min(res.minAllMeshY,lo);res.fullMeshMaxHeight=Math.max(res.fullMeshMaxHeight,hi);res.fullMeshSamples++;
  }
  assert(res.maxIK<1e-8&&res.maxSlide<1e-8&&res.minAllMeshY>=-1e-6&&res.groundContactError<1e-6&&res.minReach>0);
  if(mode==='jump')assert(res.airFrames>0&&res.groundFrames>0&&res.airClearance>0);
  if(!Number.isFinite(res.airClearance))res.airClearance=null;
  r.actions[mode]=res;
 }
 const p=m.pose(.55*dur.jump,'jump');const apexFinger=m.legs.filter(x=>x.arm).flatMap(x=>x.fingers.map(f=>f.f.rotation.x));r.fingerMotions=apexFinger.map((a,i)=>a-baseFinger[i]);assert(r.fingerMotions.length===8&&r.fingerMotions.every(x=>x>.15)&&new Set(r.fingerMotions.map(x=>x.toFixed(6))).size>=4);
 r.apex={states:p.map(x=>({row:x.row,side:x.side,stance:x.stance,flight:x.flight,rootZ:x.rootZ,flex:x.flex})),feet:m.auditFeet()};report.push(r);console.log(JSON.stringify({count:c,head:r.head.raised,oldLimbPosesExact:r.oldLimbPosesExact,meshVertices:Object.values(r.actions).reduce((a,x)=>a+x.vertexChecks,0),jump:r.actions.jump,fingers:r.fingerMotions,instancingError:r.maxInstancingMatrixDelta}));
}
fs.writeFileSync('audit-r2.json',JSON.stringify(report,null,2));
