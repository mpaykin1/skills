import {fixture,height,ROOT_LEVELS} from './fixture.mjs';
import {rootMeshes} from './src/ground/roots.js';
import {sweep,section} from './blood-sweep.mjs';
export const rockTop=(k,x,z)=>{let q=((x-k.x)**2+(z-k.z)**2)/(k.r*k.r);return q<1?k.y+k.h*Math.sqrt(1-q):-Infinity};
const vertex=(m,i)=>[m.position[i*3],m.position[i*3+1],m.position[i*3+2]];
const area=(a,b,c)=>{let u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);return Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])};
function correctedNet(f){
 const n=f.network,p={x:n.position.x.slice(),y:n.position.y.slice(),z:n.position.z.slice()};let corrections=0,maxLift=0;
 for(let i=0;i<n.count;i++)for(let k of f.rocks){
  let top=rockTop(k,p.x[i],p.z[i]);if(top===-Infinity)continue;
  if(p.y[i]>=k.y-.01&&p.y[i]<top+n.radius[i]*.6+.002){let dy=top+n.radius[i]*.6+.002-p.y[i];p.y[i]+=dy;corrections++;maxLift=Math.max(maxLift,dy)}
 }
 return {visual:{...n,position:p},corrections,maxLift};
}
// Same graph topology, but metric follows the corrected rendered path rather than stale original closure.
export function distances(net,source){let n=net.count,p=net.position,e=Array.from({length:n},()=>[]),tie=(a,b,w)=>{e[a].push([b,w]);e[b].push([a,w])};
 for(let i=0;i<n;i++)if(net.from[i]>=0){let a=net.from[i];tie(i,a,Math.hypot(p.x[i]-p.x[a],p.y[i]-p.y[a],p.z[i]-p.z[a]))}
 for(let [a,b,h] of net.links)tie(a,b,h?.4:.05);
 let d=new Float64Array(n).fill(Infinity),seen=new Uint8Array(n);d[net.heart[source]]=0;
 for(let j=0;j<n;j++){let a=-1,best=Infinity;for(let i=0;i<n;i++)if(!seen[i]&&d[i]<best){best=d[i];a=i}if(a<0)break;seen[a]=1;for(let [b,w] of e[a])if(d[b]>d[a]+w)d[b]=d[a]+w}
 return d;
}
function selectedRuns(n,rocks){
 let out=[];for(let p=0;p<n.feet.length;p++){let list=n.runs.filter(r=>r.plant===p&&r.level===0&&r.nodes.length>=6&&r.joined<0);
 list.sort((a,b)=>b.nodes.length-a.nodes.length);
 let r=list.find(r=>r.nodes.every(i=>rocks.every(k=>Math.hypot(n.position.x[i]-k.x,n.position.z[i]-k.z)>k.r+n.radius[i]+.04)));if(r)out.push(r)}
 return out;
}
function bloodRoot(n,run,level){
 let {sides,skip}=ROOT_LEVELS[level],nodes=run.nodes.filter((_,i)=>i%skip===0||i===run.nodes.length-1),p=n.position;
 nodes=nodes.filter((i,k)=>k===0||Math.hypot(p.x[i]-p.x[nodes[k-1]],p.y[i]-p.y[nodes[k-1]],p.z[i]-p.z[nodes[k-1]])>1e-6);
 if(nodes.length<2)return null;
 let knots=nodes.map((i,j)=>section([p.x[i],p.y[i],p.z[i]],Math.max(.001,n.radius[i]*(j===nodes.length-1?.15:1)),Math.max(.001,n.radius[i]*.76*(j===nodes.length-1?.15:1))));
 let g=sweep(knots,[1,.02,0],Math.max(4,sides),1),N=g.positions.length,colour=[],glow=[],node=[];
 for(let i=0;i<N;i++){let k=i>=N-2?(i===N-2?0:nodes.length-1):Math.floor(i/g.sides);node.push(nodes[k]);let t=k/Math.max(1,nodes.length-1);colour.push(145-20*t,115-10*t,93+20*t,255);glow.push(40,180,198,100+90*t)}
 return {position:Float32Array.from(g.positions.flat()),normal:Float32Array.from(g.normals.flat()),colour:Uint8Array.from(colour),glow:Uint8Array.from(glow),uv:Float32Array.from(g.uvs.flat()),node:Float32Array.from(node),index:Uint32Array.from(g.indices),triangles:g.indices.length/3,blood:true};
}
function clean(m){let out=[],removed=0;for(let k=0;k<m.index.length;k+=3){let [a,b,c]=m.index.slice(k,k+3);if(area(vertex(m,a),vertex(m,b),vertex(m,c))<1e-10){removed++;continue}out.push(a,b,c)}
 const changed=removed>0;if(changed)m.index=Uint32Array.from(out);m.triangles=m.index.length/3;return removed;}
const bary=[];for(let i=0;i<=4;i++)for(let j=0;j<=4-i;j++)bary.push([i/4,j/4,1-(i+j)/4]);
export function rockViolations(meshes,rocks){let count=0,maxDepth=0,samples=0;for(let m of meshes)for(let k=0;k<m.index.length;k+=3){let [a,b,c]=Array.from(m.index.slice(k,k+3),i=>vertex(m,i));for(let w of bary){let p=a.map((v,i)=>v*w[0]+b[i]*w[1]+c[i]*w[2]);samples++;for(let r of rocks){if(p[1]<r.y-.002)continue;let top=rockTop(r,p[0],p[2]);if(top!==-Infinity&&p[1]<top-.00001){count++;maxDepth=Math.max(maxDepth,top-p[1])}}}}
 return {count,maxDepth,samples};}
function repairMesh(meshes,rocks){
 let moves=0,maxLift=0,changed=new Set();const pre=rockViolations(meshes,rocks);
 // All mesh vertices with a common original position share the maximum lift, including chunk seams.
 let seam=new Map(),keys=new Map();for(let m of meshes){let list=[];for(let i=0;i<m.position.length/3;i++){let p=vertex(m,i),key=p.map(v=>Math.round(v*1e6)).join(',');list.push(key);let a=seam.get(key)||[];a.push([m,i]);seam.set(key,a)}keys.set(m,list)}
 for(let round=0;round<5;round++){
  let needs=new Map();
  for(let m of meshes)for(let k=0;k<m.index.length;k+=3){let ids=Array.from(m.index.slice(k,k+3)),[a,b,c]=ids.map(i=>vertex(m,i)),needed=0;
   for(let w of bary){let p=a.map((v,i)=>v*w[0]+b[i]*w[1]+c[i]*w[2]);for(let r of rocks){if(p[1]<r.y-.002)continue;let top=rockTop(r,p[0],p[2]);if(top!==-Infinity&&p[1]<top+.001)needed=Math.max(needed,top+.003-p[1])}}
   if(needed>0)for(let i of ids){let key=keys.get(m)[i];needs.set(key,Math.max(needs.get(key)||0,needed));}
  }
  if(!needs.size)break;
  for(let [key,dy] of needs){maxLift=Math.max(maxLift,dy);for(let [m,i] of seam.get(key)){m.position[i*3+1]+=dy;moves++;changed.add(m)}}
 }
 for(let m of changed){let n=new Float64Array(m.position.length);for(let i=0;i<m.index.length;i+=3){let [a,b,c]=m.index.slice(i,i+3),p=vertex(m,a),q=vertex(m,b),r=vertex(m,c),u=q.map((x,k)=>x-p[k]),v=r.map((x,k)=>x-p[k]),w=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(let a0 of [a,b,c])for(let k=0;k<3;k++)n[a0*3+k]+=w[k]}for(let i=0;i<n.length;i+=3){let len=Math.hypot(n[i],n[i+1],n[i+2]);if(len>1e-12)for(let k=0;k<3;k++)m.normal[i+k]=n[i+k]/len}}
 return {before:pre,after:rockViolations(meshes,rocks),moves,maxLift,changedMeshes:changed.size};
}
export function build(seed=17,level=0){
 let f=fixture(seed),n=correctedNet(f),v=n.visual,runs=selectedRuns(v,f.rocks),set=new Set(runs),blood=runs.map(r=>bloodRoot(v,r,level)).filter(Boolean);
 let meshes=rootMeshes({...v,runs:v.runs.filter(r=>!set.has(r))},{level,chunk:3}).concat(blood);
 let removed=0;for(let m of meshes)removed+=clean(m);let contact=repairMesh(meshes,f.rocks);for(let m of meshes)removed+=clean(m);
 return {...f,visual:v,meshes,contact,removed,selected:runs.length,centerCorrections:n.corrections,maxCenterLift:n.maxLift};
}
