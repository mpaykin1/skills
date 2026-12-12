// ProcSDF geometry adapter; formulas ported from primitive.fs, header.fs and constant.h (MIT).
// Geometry-only; no evaluation of imported code.
export function compileProc(doc){
const g=doc?.nodeGraphSettings;if(!g||!Array.isArray(g.nodeID)||!Array.isArray(g.nodeLink)||g.nodeID.length>128||g.nodeLink.length>512)throw Error('Invalid ProcSDF graph');
const nodes=new Map(),outs=new Map(),ins=new Set(),links=new Map(),active=new Set(),memo=new Map();
for(const id of g.nodeID){if(!Number.isInteger(id)||nodes.has(id)||!g[id])throw Error('Invalid node ID');let n=g[id];nodes.set(id,n);for(const o of n.outputIDS||[]){if(outs.has(o))throw Error('Duplicate output');outs.set(o,id)}for(const i of n.inputIDs||[]){if(ins.has(i))throw Error('Duplicate input');ins.add(i)}}
for(let pair of g.nodeLink){if(!Array.isArray(pair)||pair.length!==2||!outs.has(pair[0])||!ins.has(pair[1]))throw Error('Invalid pin link');let a=links.get(pair[1])||[];a.push(outs.get(pair[0]));links.set(pair[1],a)}
const finite=v=>{if(!Number.isFinite(v)||Math.abs(v)>1e6)throw Error('Invalid numeric parameter');return v}, pos=v=>{v=finite(v);if(v<=0)throw Error('Non-positive size');return v},vec=v=>{if(!Array.isArray(v)||v.length!==3)throw Error('Expected vec3');return v.map(finite)};
const box=(x,y,z)=>Math.hypot(Math.max(x,0),Math.max(y,0),Math.max(z,0))+Math.min(Math.max(x,y,z),0);
const make=(f,r)=>({f,r});let count=0;
function node(id,depth=0){if(depth>48||active.has(id))throw Error('Cyclic or too deep graph');if(memo.has(id))return memo.get(id);if(++count>128)throw Error('Graph budget');active.add(id);let n=nodes.get(id),name=n.nodeName,F=n.inputFloat||[],V=n.inputFloat3||[],a,b,r,k,c,s,q,fn;
const child=i=>{let ids=links.get(n.inputIDs?.[i]);if(!ids||ids.length!==1)throw Error('Invalid input: '+name);return node(ids[0],depth+1)};
switch(name){
case 'Sphere': r=pos(F[0]);fn=make((x,y,z)=>Math.hypot(x,y,z)-r,r);break;
case 'Box':case 'RoundBox':case 'BoxFrame':{let v=vec(V[0]).map(pos),h=name==='Box'?v.map(x=>x/2):v, e=name==='Box'?0:pos(F[0]);fn=make((x,y,z)=>{x=Math.abs(x)-h[0];y=Math.abs(y)-h[1];z=Math.abs(z)-h[2];if(name==='BoxFrame'){let a=Math.abs(x+e)-e,b=Math.abs(y+e)-e,c=Math.abs(z+e)-e;return Math.min(box(x,b,c),box(a,y,c),box(a,b,z))}return box(x,y,z)-e},Math.hypot(...h)+e);break}
case 'Torus':{let R=finite(F[0]),r=pos(F[1]);fn=make((x,y,z)=>Math.hypot(Math.hypot(x,z)-R,y)-r,Math.abs(R)+r);break}
case 'Capsule':case 'Cylinder':{let A=vec(V[0]),B=vec(V[1]),r=pos(F[0]),u=B.map((v,i)=>v-A[i]),l=u.reduce((s,v)=>s+v*v,0);if(l<1e-12)throw Error('Zero length segment');fn=make((x,y,z)=>{x-=A[0];y-=A[1];z-=A[2];let t=x*u[0]+y*u[1]+z*u[2];if(name==='Capsule'){let h=Math.max(0,Math.min(1,t/l));return Math.hypot(x-u[0]*h,y-u[1]*h,z-u[2]*h)-r}let a=Math.hypot(x*l-u[0]*t,y*l-u[1]*t,z*l-u[2]*t)-r*l,b=Math.abs(t-l*.5)-l*.5,d=Math.max(a,b)<0?-Math.min(a*a,b*b*l):Math.max(a,0)**2+Math.max(b,0)**2*l;return Math.sign(d)*Math.sqrt(Math.abs(d))/l},Math.max(Math.hypot(...A),Math.hypot(...B))+r);break}
case 'Cone':{let sn=finite(F[0]),cs=finite(F[1]),h=pos(F[2]);if(Math.abs(cs)<1e-8||sn/cs<=0)throw Error('Invalid cone');let qx=h*sn/cs,qy=-h,l=qx*qx+qy*qy;fn=make((x,y,z)=>{let w=Math.hypot(x,z),t=Math.max(0,Math.min(1,(w*qx+y*qy)/l)),a=(w-qx*t)**2+(y-qy*t)**2,b=(w-qx*Math.max(0,Math.min(1,w/qx)))**2+(y-qy)**2;return Math.sqrt(Math.min(a,b))*Math.sign(Math.max(-(w*qy-y*qx),-(y-qy)))},Math.hypot(qx,h));break}
case 'Object node':fn=child(0);break;
case 'Translation':{a=child(0);let v=vec(V[0]);fn=make((x,y,z)=>a.f(x-v[0],y-v[1],z-v[2]),a.r+Math.hypot(...v));break}
case 'Rotation_X':case 'Rotation_Y':case 'Rotation_Z':{a=child(0);let theta=finite(F[0])*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta);fn=make(name==='Rotation_X'?(x,y,z)=>a.f(x,c*y+s*z,-s*y+c*z):name==='Rotation_Y'?(x,y,z)=>a.f(c*x-s*z,y,s*x+c*z):(x,y,z)=>a.f(c*x+s*y,-s*x+c*y,z),a.r);break}
case 'Scale':{a=child(0);let k=pos(F[0]);fn=make((x,y,z)=>a.f(x/k,y/k,z/k)*k,a.r*k);break}
case 'Union':case 'Intersection':case 'Subtraction':a=child(0);b=child(1);fn=make(name==='Union'?(x,y,z)=>Math.min(a.f(x,y,z),b.f(x,y,z)):name==='Intersection'?(x,y,z)=>Math.max(a.f(x,y,z),b.f(x,y,z)):(x,y,z)=>Math.max(a.f(x,y,z),-b.f(x,y,z)),name==='Union'?Math.max(a.r,b.r):a.r);break;
case 'Round':case 'Onion':a=child(0);k=pos(F[0]);fn=make(name==='Round'?(x,y,z)=>a.f(x,y,z)-k:(x,y,z)=>Math.abs(a.f(x,y,z))-k,a.r+k);break;
default:throw Error('Unsupported ProcSDF node: '+name);
}
// Conservative native-space AABB; negative-major-radius tori use their actual cap extent.
let bb;
const centered=(v)=>[v.map(x=>-x),v.slice()];
const combine=(a,b)=>[a[0].map((v,i)=>Math.min(v,b[0][i])),a[1].map((v,i)=>Math.max(v,b[1][i]))];
const inflate=(b,k)=>[b[0].map(x=>x-k),b[1].map(x=>x+k)];
const move=(b,v)=>b.map(p=>p.map((x,i)=>x+v[i]));
switch(name){
case 'Sphere':bb=centered([F[0],F[0],F[0]]);break;
case 'Box':bb=centered(V[0].map(x=>x/2));break;
case 'RoundBox':bb=centered(V[0].map(x=>x+F[0]));break;
case 'BoxFrame':bb=centered(V[0].slice());break;
case 'Torus':{let R=F[0],r=F[1],h=R<0?Math.sqrt(Math.max(0,r*r-R*R)):r,e=Math.max(0,R+r);bb=centered([e,h,e]);break}
case 'Capsule':case 'Cylinder':bb=inflate(combine([V[0],V[0]],[V[1],V[1]]),F[0]);break;
case 'Cone':{let h=F[2],w=h*F[0]/F[1];bb=[[-w,-h,-w],[w,0,w]];break}
case 'Object node':bb=child(0).bounds;break;
case 'Translation':bb=move(child(0).bounds,V[0]);break;
case 'Scale':bb=child(0).bounds.map(v=>v.map(x=>x*F[0]));break;
case 'Rotation_X':case 'Rotation_Y':case 'Rotation_Z':{let b=child(0).bounds,t=F[0]*Math.PI/180,c=Math.cos(t),s=Math.sin(t),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let x of [b[0][0],b[1][0]])for(let y of [b[0][1],b[1][1]])for(let z of [b[0][2],b[1][2]]){let p=name==='Rotation_X'?[x,c*y-s*z,s*y+c*z]:name==='Rotation_Y'?[c*x+s*z,y,-s*x+c*z]:[c*x-s*y,s*x+c*y,z];for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j])}}bb=[lo,hi];break}
case 'Union':bb=combine(child(0).bounds,child(1).bounds);break;
case 'Intersection':case 'Subtraction':bb=child(0).bounds;break;
case 'Round':case 'Onion':bb=inflate(child(0).bounds,F[0]);break;
}
fn.bounds=bb;

active.delete(id);memo.set(id,fn);return fn;
}
const finals=[...nodes].filter(([i,n])=>n.nodeName==='Final node');if(finals.length!==1)throw Error('Expected one Final node');let roots=(links.get(finals[0][1].inputIDs?.[0])||[]).filter(id=>{let n=nodes.get(id);return doc.materialSettings?.[n.materialID]?.materialType!=='Light'});if(!roots.length)throw Error('No non-light geometry');let objects=roots.map(id=>node(id));let radius=Math.max(...objects.map(o=>o.r));if(!Number.isFinite(radius)||radius<=0)throw Error('Invalid bounds');let bounds=[objects[0].bounds[0].slice(),objects[0].bounds[1].slice()];for(let o of objects)for(let i=0;i<3;i++){bounds[0][i]=Math.min(bounds[0][i],o.bounds[0][i]);bounds[1][i]=Math.max(bounds[1][i],o.bounds[1][i])}return {radius,bounds,field:(x,y,z)=>{let d=Infinity;for(let o of objects)d=Math.min(d,o.f(x,y,z));return d},nodes:count};
}
export function bakeProc(doc,n=72){
const p=compileProc(doc),extent=p.bounds[0].map((v,i)=>p.bounds[1][i]-v),center=p.bounds[0].map((v,i)=>(v+p.bounds[1][i])*.5),scale=4.2/Math.max(...extent);n=p.nodes>40?112:n;const bounds=[[-2.3,-.65,-2.3],[2.3,3.95,2.3]],step=Array(3).fill(4.6/(n-1)),values=new Float32Array(n*n*n);let i=0;
for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){let d=p.field((bounds[0][0]+x*step[0])/scale+center[0],(bounds[0][1]+y*step[1]-1.65)/scale+center[1],(bounds[0][2]+z*step[2])/scale+center[2])*scale;if(!Number.isFinite(d))throw Error('Invalid SDF');if((x===0||y===0||z===0||x===n-1||y===n-1||z===n-1)&&d<0)throw Error('Graph exceeds bounds');values[i++]=d}
const vol={values,dims:[n,n,n],bounds,step};let m=indexMesh(surfaceNetVolume(vol));m.algorithm='ProcSDF/Surface Nets';if(edgeIssues(m)){m=indexMesh(polygonizeVolume(vol));m.algorithm='ProcSDF/tetra'}if(!m.indices.length)throw Error('Empty graph mesh');m.edgeIssues=edgeIssues(m);return m;
}
