const fs=require('fs'),F=require('../src/forest-core'),D=require('../src/source-forest.json');let samples=0,violations=0,maxClearance=-Infinity,anchorsChecked=0,unreferenced=0,branchesChecked=0,freeBranches=0;
function mix(a,b,t){return a.map((v,i)=>v*(1-t)+b[i]*t)}
function dseg(p,a,b){const ab=b.map((v,i)=>v-a[i]),q=p.map((v,i)=>v-a[i]),t=Math.max(0,Math.min(1,q.reduce((s,v,i)=>s+v*ab[i],0)/ab.reduce((s,v)=>s+v*v,0)));return Math.hypot(...q.map((v,i)=>v-t*ab[i]))}
for(let i=0;i<6;i++){
 let p=i?[13*Math.cos(i*Math.PI/3),13*Math.sin(i*Math.PI/3)]:[0,0],m=F.build(42871+i*79,i%4,D,{position:p,giant:i===0,inwardAngle:i*Math.PI/3+Math.PI*.5});let used=new Set(m.wood.indices);
 for(const s of m.stats.sockets){if(s.type==='vine'||s.type==='leaf'){anchorsChecked++;if(!used.has(s.vertex))unreferenced++}else if(s.type==='vine-bridge'){for(let v of s.vertices){anchorsChecked++;if(!used.has(v))unreferenced++}}}
 for(const root of m.wood.paths.filter(x=>x.kind==='root'))for(let k=0;k<21;k++){const t=k/20,u=t*(root.points.length-1),j=Math.min(root.points.length-2,Math.floor(u)),v=u-j,q=mix(root.points[j],root.points[j+1],v),rad=root.rs[j]*(1-v)+root.rs[j+1]*v,g=F.ground(p[0]+q[0],p[1]+q[2])-m.position[1],clearance=q[1]-rad-g;maxClearance=Math.max(maxClearance,clearance);if(clearance>.02)violations++;samples++}
 for(const b of m.wood.paths.filter(x=>x.kind==='branch'&&!x.anchor)){
  branchesChecked++;let best=Infinity;for(const w of m.wood.paths){if(w===b)continue;for(let j=0;j<w.points.length-1;j++)best=Math.min(best,dseg(b.points[0],w.points[j],w.points[j+1])-Math.max(w.rs[j],w.rs[j+1]))}if(best>.02)freeBranches++
 }
}
const result={rootSamples:samples,rootFloatingSamples:violations,maxRootCenterMinusRadiusAboveTerrain:maxClearance,vineLeafAnchorsOnWoodTriangles:anchorsChecked,unreferencedAnchors:unreferenced,sourceBranchesChecked:branchesChecked,freeSourceBranches:freeBranches};if(violations||unreferenced||freeBranches){console.error(result);process.exit(1)}fs.writeFileSync('sol05/evidence/geometry-gates.json',JSON.stringify(result,null,2));console.log(result);
