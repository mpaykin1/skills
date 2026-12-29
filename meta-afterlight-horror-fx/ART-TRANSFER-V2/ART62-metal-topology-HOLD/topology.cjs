const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const src=fs.readFileSync(process.argv[2],'utf8'),sha=crypto.createHash('sha256').update(src).digest('hex');assert.equal(sha,'640d15284c569baf8578f19f0815af7fa97a8221721290a1266bdf85935eb26a');
const names=['pillar','crystal','orb'];const result={};
for(const name of names){
 const i=src.indexOf('function '+name+'(){'),j=src.indexOf('}const ',i)+1;
 assert(i>0&&j>i);const fn=src.slice(i,j);
 const mesh=new Function('const TAU=Math.PI*2;function tri(a,p,q,r,n,c){a.push({p,q,r,n,c})}function makeBuffer(a){return a}'+fn+';return '+name+'();')();
 const V=new Map(),E=new Map();let inward=0,outward=0,degenerate=0;
 const vk=p=>p.map(v=>Math.round(v*1e9)).join(',');
 function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
 for(const t of mesh){
  const pts=[t.p,t.q,t.r],ids=pts.map(vk);
  for(let k=0;k<3;k++){V.set(ids[k],pts[k]);const a=ids[k],b=ids[(k+1)%3],key=[a,b].sort().join('|');let old=E.get(key)||[];old.push([a,b]);E.set(key,old)}
  const n=cross(sub(t.q,t.p),sub(t.r,t.p)),len=Math.hypot(...n);
  if(len<1e-10)degenerate++;
  if(dot(n,t.n)<0)inward++;else outward++;
 }
 const e=[...E.values()],boundary=e.filter(x=>x.length===1).length,nonmanifold=e.filter(x=>x.length>2).length;
 result[name]={triangles:mesh.length,weldedVertices:V.size,uniqueEdges:E.size,boundaryEdges:boundary,nonmanifoldEdges:nonmanifold,degenerate,inwardVersusAuthoredNormal:inward,outwardVersusAuthoredNormal:outward,closed:boundary===0&&nonmanifold===0};
}
assert(!result.pillar.closed&&result.pillar.boundaryEdges===12&&result.pillar.inwardVersusAuthoredNormal===12);
assert(src.includes('gl.uniform1i(u.artClass,1);for(let i=0;i<24;i++)')&&src.includes('draw(ruinMesh,model'));
const movement=src.slice(src.indexOf('function move(dt)'),src.indexOf('function drawFallback'));
assert(movement.includes('surface(x,z)')&&!movement.includes('ruinMesh')&&!movement.includes('pillar('));
console.log(JSON.stringify({status:'HOLD_ART62_EXISTING_METAL_SOURCE_NOT_CLOSED',sourceSHA256:sha,meshes:result,scope:'Exact source pillar open-ended, geometric winding inward relative to authored face normals; no authored ruin collider in actual terrain motion. Cannot claim closed mesh bevel / collider preservation. Crystal and orb non-metal classes, not substitution. No candidate produced.'},null,2));

