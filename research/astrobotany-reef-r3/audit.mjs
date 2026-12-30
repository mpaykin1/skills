import fs from 'node:fs';import {createHash} from 'node:crypto';
import {build} from './coral.mjs';import {cleanMesh} from './clean-mesh.mjs';import {climbSurface} from './src/climb-surface.js';import {parseGLB,topFaces,topAt,seat} from './substrate.mjs';import {pose,deform} from './motion.mjs';
const sha=a=>createHash('sha256').update(a).digest('hex'),assert=(v,m)=>{if(!v)throw Error(m)},bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const source=fs.readFileSync('whale-source-private.glb'),S=parseGLB(source),foot=seat(S,.055),top=topFaces(S);
assert(sha(source)==='21ff5247155de0b47c421246e8347912fa0c32d06757d6512595acf3dbd6a08e','owner source changed');
function qhash(m){let h=createHash('sha256');for(let k of ['position','normal','color','glow','motion','index'])h.update(bytes(m[k]));return h.digest('hex')}
const skeleton=x=>JSON.stringify(x.sk.limbs.map(l=>({depth:l.depth,nodes:l.nodes.map(n=>({p:n.p,r:n.r,phase:n.phase,u:n.u,len:n.len}))})));
function area(P,a,b,c){a*=3;b*=3;c*=3;let ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];return Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)}
function point(P,i){return Array.from(P.slice(i*3,i*3+3))}
function test(s,v,l){
 let x=build(s,v,l),m=cleanMesh(x.m),body=m.parts[0],I=m.index.slice(0,body.indexCount),bodyP=m.position.slice(0,body.count*3),bv=climbSurface({position:bodyP,index:I});
 let nodeMiss=0,sourceNodes=0;
 for(let L of x.sk.limbs)for(let q of L.nodes){sourceNodes++;if(!bv.inside(q.p)&&!(bv.nearest(q.p)?.d<.00005))nodeMiss++}
 let heads=[],seen=new Set(),spicules=[];for(let p of m.parts.slice(1)){if(p.tip<0)spicules.push(p);else if(!seen.has(p.tip)){seen.add(p.tip);heads.push(p)}}
 assert(nodeMiss===0&&heads.length===x.nheads,'lost source branch/head');
 let bodySeat=[],maxR=0,seatPairs=0,maxGap=0;
 for(let i=0;i<body.count;i++)if(m.position[i*3+1]===0){let p=point(m.position,i);bodySeat.push(i);maxR=Math.max(maxR,Math.hypot(p[0],p[2]));let h=topAt(top,p[0]+foot.point[0],p[2]+foot.point[2]);assert(h&&Math.abs(h.y-foot.point[1])<1e-6,'unsupported foot vertex');maxGap=Math.max(maxGap,Math.abs(h.y-foot.point[1]));seatPairs++;}
 for(let i=0;i<I.length;i+=3){let q=Array.from(I.slice(i,i+3),k=>point(m.position,k));if(q.every(a=>a[1]===0)){let p=q.reduce((a,b)=>a.map((v,k)=>v+b[k]/3),[0,0,0]);let h=topAt(top,p[0]+foot.point[0],p[2]+foot.point[2]);assert(h&&Math.abs(h.y-foot.point[1])<1e-6,'unsupported foot face');seatPairs++;}}
 assert(bodySeat.length>=20&&maxR<=foot.radius,'inadequate actual seat');
 function attached(parts,B,P){let detached=0,nearest=0,checked=0;for(let p of parts){let inside=false,best=Infinity;for(let i=p.base;i<p.base+p.count;i++){let q=point(P,i);if(B.inside(q)){inside=true;checked++;break;}let z=B.nearest(q,.01);if(z)best=Math.min(best,z.d);}
 if(!inside){detached++;nearest=Math.max(nearest,best);}}return {parts:parts.length,inside:checked,detached,maxGap:nearest};}
 let anchor0=attached(spicules,bv,m.position);assert(anchor0.detached===0,'detached source spicule');
 let knot0=attached(heads,bv,m.position);assert(knot0.detached===0,'detached source knot');
 const phases=[],times=[0,.4,.8,1.2,1.6];let p0=null;
 for(let t of times){let P=pose(m,t,s);if(!p0)p0=P;let minY=Infinity,maxMotion=0,maxFromRest=0,maxLocalHeight=0,minArea=Infinity,degenerate=0;
  for(let i=0;i<P.length;i+=3){minY=Math.min(minY,P[i+1]);maxLocalHeight=Math.max(maxLocalHeight,P[i+1]);maxMotion=Math.max(maxMotion,Math.hypot(P[i]-p0[i],P[i+1]-p0[i+1],P[i+2]-p0[i+2]));maxFromRest=Math.max(maxFromRest,Math.hypot(P[i]-m.position[i],P[i+1]-m.position[i+1],P[i+2]-m.position[i+2]));}
  for(let k of bodySeat)assert(P[k*3]===m.position[k*3]&&P[k*3+1]===0&&P[k*3+2]===m.position[k*3+2],'moving foot');
  for(let i=0;i<m.index.length;i+=3){let a=area(P,m.index[i],m.index[i+1],m.index[i+2]);minArea=Math.min(minArea,a);if(!(a>1e-14))degenerate++}
  assert(minY>=-1e-7&&!degenerate,'phase terrain/degenerate');
  let B=climbSurface({position:P.slice(0,body.count*3),index:I}),miss=0;for(let h of heads){let pivot=deform(h.pivot,h.pivot,0,0,t,s);if(!B.inside(pivot))miss++}
  let kn=attached(heads,B,P),sp=attached(spicules,B,P);
  assert(miss===0&&!kn.detached&&!sp.detached,'phase attachment');
  phases.push({t,minY,maxMotion,maxFromRest,maxLocalHeight,minArea,degenerate,headMiss:miss,attachedKnots:kn.inside,attachedSpicules:sp.inside,seatVertices:bodySeat.length});
 }
 assert(Math.max(...phases.map(p=>p.maxMotion))>.005,'no real nonrigid motion');
 let r={seed:s,variant:v,lod:l,plan:x.plan,sourceSkeletonSHA:sha(skeleton(x)),sourceLimbs:x.sk.limbs.length,sourceNodes,sourceTips:x.sk.tips.length,sourceHeads:heads.length,allNodesSupported:nodeMiss===0,meshSHA:qhash(m),stats:m.stats,bodyRepair:x.m.extractReport,bodyVertices:body.count,bodyTriangles:body.indexCount/3,sourceSeatSamples:seatPairs,seatVertices:bodySeat.length,seatMaxR:maxR,seatMaxGap:maxGap,staticHeadKnots:knot0,staticSpicules:anchor0,phases,gpuBytes:['position','normal','color','glow','motion','index'].reduce((n,k)=>n+m[k].byteLength,0)};
 console.log(s,v,l,r.stats.triangles,'seat',seatPairs,'heads',heads.length,'spicules',spicules.length,'maxMotion',Math.max(...phases.map(p=>p.maxMotion)));
 return r;
}
let rows=[];for(let s of [17,27,83])for(let v of [0,1])for(let l of [0,1,2]){try{rows.push(test(s,v,l));console.log('PASS',s,v,l)}catch(e){console.error('FAIL',s,v,l,e.message);process.exitCode=1;break;}}
let det=[];for(let s of [17,27,83])for(let v of [0,1]){let a=rows.filter(x=>x.seed===s&&x.variant===v);if(a.length!==3)continue;assert(new Set(a.map(x=>x.sourceSkeletonSHA)).size===1,'source skeleton changed with LOD');let p=cleanMesh(build(s,v,1).m);assert(qhash(p)===a[1].meshSHA,'seed not deterministic');det.push({seed:s,variant:v,exactRepeat:true,sourceSkeletonExactAllLOD:true,nearFarTriangleReduction:1-a[2].stats.triangles/a[0].stats.triangles,nearFarGPUByteReduction:1-a[2].gpuBytes/a[0].gpuBytes});}
assert(rows.length===18,'incomplete CPU matrix');assert(new Set(rows.map(x=>x.meshSHA)).size===18,'seed variations not distinct');
fs.writeFileSync('cpu-receipt.json',JSON.stringify({status:'CPU_SCOPED_PASS',sourceGLBSHA:sha(source),sourceTriangles:S.triangles,sourceMeshes:S.meshes.length,sourceSeatSamples:foot.samples,rows,det},null,2));console.log('ALL18 PASS');
