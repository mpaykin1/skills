import fs from 'node:fs';import crypto from 'node:crypto';import {fixture,height,ROOT_LEVELS} from './fixture.mjs';
function hashNet(n){let x=crypto.createHash('sha256');for(let a of [...Object.values(n.position),n.radius,n.plant,n.from,n.along,n.buried])x.update(Buffer.from(a.buffer));x.update(JSON.stringify(n.runs)).update(JSON.stringify(n.links));return x.digest('hex')}
const report=[];
for(let seed of [17,27,83]){
 const f=fixture(seed),n=f.network,h=hashNet(n),h2=hashNet(fixture(seed).network);if(h!==h2)throw Error('seed not deterministic');
 const p=n.position;let finite=0,belowGround=0,aboveGround=0,rockCenterIntersections=0,footError=0,maxEdge=0,buriedMin=1,buriedMax=0;
 for(let i=0;i<n.count;i++){let vv=[p.x[i],p.y[i],p.z[i],n.radius[i],n.buried[i]];if(vv.every(Number.isFinite))finite++;else throw Error('nonfinite node');if(n.radius[i]<=0)throw Error('bad radius');let b=n.buried[i],g=height(p.x[i],p.z[i]);buriedMin=Math.min(buriedMin,b);buriedMax=Math.max(buriedMax,b);if(p.y[i]<g)belowGround++;else aboveGround++;
  for(let k of f.rocks){let q=((p.x[i]-k.x)**2+(p.z[i]-k.z)**2)/(k.r*k.r);if(q<1&&p.y[i]>k.y&&p.y[i]<k.y+k.h*Math.sqrt(1-q))rockCenterIntersections++}
  let a=n.from[i];if(a>=0){if(a>=i)throw Error('invalid growth ancestry');maxEdge=Math.max(maxEdge,Math.hypot(p.x[i]-p.x[a],p.y[i]-p.y[a],p.z[i]-p.z[a]))}}
 for(let i of n.heart)footError=Math.max(footError,Math.abs(p.y[i]-height(p.x[i],p.z[i])));
 let L=[];for(let level=0;level<3;level++){let mesh=n.meshes({level,chunk:3}),tris=0,verts=0,bytes=0,maxNorm=0,bad=0,degenerate=0;for(let m of mesh){tris+=m.triangles;verts+=m.position.length/3;for(let k of ['position','normal','colour','glow','uv','node','index'])bytes+=m[k].byteLength;for(let i=0;i<m.normal.length;i+=3)maxNorm=Math.max(maxNorm,Math.abs(Math.hypot(m.normal[i],m.normal[i+1],m.normal[i+2])-1));for(let i of m.index)if(i>=m.position.length/3)bad++;for(let j=0;j<m.index.length;j+=3){let [a,b,c]=Array.from(m.index.slice(j,j+3),i=>Array.from(m.position.slice(i*3,i*3+3))),u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]),area=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]);if(area<1e-10)degenerate++}}
  if(bad)throw Error('index overrun');L.push({level,tris,verts,bytes,maxNorm,bad,degenerate,bins:mesh.length});}
 const pulse=n.pulse(0),delay=pulse.events.map(e=>({plant:e.plant,delay:e.delay}));report.push({seed,hash:h,deterministic:true,nodes:n.count,runs:n.runs.length,links:n.links.length,finite,footError,belowGround,aboveGround,buriedMin,buriedMax,rockCenterIntersections,maxEdge,L,pulseReach:delay});
}
if(new Set(report.map(x=>x.hash)).size!==report.length)throw Error('seed collision');
fs.writeFileSync('audit.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
