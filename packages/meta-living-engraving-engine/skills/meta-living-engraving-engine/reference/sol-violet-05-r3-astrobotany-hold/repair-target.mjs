import fs from 'node:fs';import vm from 'node:vm';import crypto from 'node:crypto';import * as T from 'three';import {MeshBVH} from 'three-mesh-bvh';import {climbSurface} from './climb-surface.mjs';import {sweep,section} from './blood-sweep.mjs';import {thin} from './thin.mjs';
const h=fs.readFileSync('original/Violet-Forest-HQ.html','utf8'),d=h.match(/^;const DONORS=.*;$/m)[0],profiles=vm.runInNewContext(d+'\nDONORS'),generator=vm.runInNewContext(d+'\n'+fs.readFileSync('original/forest.js','utf8')+'\nVioletForest',{THREE:T});
const ident=new T.Matrix4(),line=new T.Line3();
function shape(p,ix){let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(Float32Array.from(p),3));g.setIndex(ix);return {g,b:new MeshBVH(g,{indirect:true})}}
function witness(p,ix,sides,all=false){let x=shape(p,ix),hits=0,rings=new Set(),pairs=[];
 x.b.bvhcast(x.b,ident,{intersectsTriangles(t1,t2,i,j){if(i>=j)return false;i=x.b.resolveTriangleIndex(i);j=x.b.resolveTriangleIndex(j);let a=ix.slice(i*3,i*3+3),b=ix.slice(j*3,j*3+3);if(a.some(k=>b.includes(k)))return false;if(!t1.intersectsTriangle(t2,line,true))return false;hits++;for(let k of [...a,...b])rings.add(Math.floor(k/sides));if(pairs.length<12)pairs.push([i,j]);return !all}});
 return {hits,rings:[...rings],pairs};
}
function extract(batch,s){let count=(s.steps+1)*s.sides;return {p:batch.position.slice(s.first*3,(s.first+count)*3),ix:batch.index.slice(s.start,s.end).map(i=>i-s.first)}}
function positions(p,s,factors){let q=new Array(p.length);for(let i=0;i<p.length/3;i++){let r=Math.floor(i/s.sides),c=s.rings[r],f=factors[r];q[3*i]=c.x+(p[3*i]-c.x)*f;q[3*i+1]=c.y+(p[3*i+1]-c.y)*f;q[3*i+2]=c.z+(p[3*i+2]-c.z)*f}return q}
function solve(batch,s){let {p,ix}=extract(batch,s),base=witness(p,ix,s.sides,true);if(!base.hits)return null;
 let centers=s.rings.map(x=>x.toArray()),radius=centers.map((c,r)=>{let n=0;for(let k=0;k<s.sides;k++)n+=Math.hypot(p[(r*s.sides+k)*3]-c[0],p[(r*s.sides+k)*3+1]-c[1],p[(r*s.sides+k)*3+2]-c[2]);return n/s.sides}),sNodes={nodes:centers.map(p=>({p}))},anchors=thin(sNodes,[sNodes],Math.max(.005,radius[0]*.75),4);
 let originalWide=centers[0].map((v,i)=>p[i]-v);
 let simple=centers.map((v,i)=>{let end=anchors.findIndex(z=>z>=i);if(end<=0)return v.slice();let a=anchors[end-1],b=anchors[end],t=(i-a)/(b-a);return centers[a].map((x,k)=>x+(centers[b][k]-x)*t)});
 const make=(mode,blend,f)=>{let C=centers.map((v,i)=>{if(i===0||i===centers.length-1)return v.slice();let t=i/(centers.length-1),line=centers[0].map((x,k)=>x+(centers.at(-1)[k]-x)*t),target=mode==='simple'?simple[i]:line;return v.map((x,k)=>x+(target[k]-x)*blend)}),q=[];
  if(mode==='radial'){q=positions(p,s,f);return {q,C}}
  let rings;try{rings=sweep(C.map((c,i)=>section(c,Math.max(.00001,radius[i]),Math.max(.00001,radius[i]))),originalWide,s.sides,1).frames}catch{return null}
  for(let i=0;i<C.length;i++){let c=C[i],r=rings[i];for(let k=0;k<s.sides;k++){let j=(i*s.sides+k)*3;if(!i){q.push(...p.slice(j,j+3));continue}
   let rho=Math.hypot(p[j]-centers[i][0],p[j+1]-centers[i][1],p[j+2]-centers[i][2])*f[i],t=2*Math.PI*k/s.sides;
   q.push(...c.map((v,a)=>v+rho*(r.across[a]*Math.cos(t)+r.depth[a]*Math.sin(t))))}}
  return {q,C};
 };
 let candidates=[];
 for(let [mode,blend] of [['radial',0],['simple',0],['simple',.35],['simple',.7],['line',.15],['line',.30],['line',.45],['line',.65],['line',.85],['line',1]]){
  let f=new Array(s.steps+1).fill(1),m=make(mode,blend,f);if(!m)continue;let w=witness(m.q,ix,s.sides,true),iter=0;
  for(;iter<12&&w.hits;iter++){let neu=f.slice();for(let r of w.rings){if(r>0)neu[r]=Math.max(.40,Math.min(neu[r],f[r]*.90));for(let n of [r-1,r+1])if(n>0&&n<f.length)neu[n]=Math.max(.47,Math.min(neu[n],f[n]*.96))}
   f=neu;m=make(mode,blend,f);if(!m)break;w=witness(m.q,ix,s.sides,true);}
  if(!m||w.hits)continue;
  for(let r=1;r<f.length;r++)if(f[r]<.999){let low=f[r],hi=1;for(let j=0;j<5;j++){let val=(low+hi)/2,g=f.slice();g[r]=val;let test=make(mode,blend,g);if(!test||witness(test.q,ix,s.sides).hits)hi=val;else low=val}f[r]=low}
  f=f.map((x,r)=>r?Math.floor(x*100000)/100000:1);m=make(mode,blend,f);if(!m||witness(m.q,ix,s.sides).hits)continue;
  let max=0,sum=0,centMax=0;for(let i=0;i<p.length/3;i++){let z=Math.hypot(p[3*i]-m.q[3*i],p[3*i+1]-m.q[3*i+1],p[3*i+2]-m.q[3*i+2]);max=Math.max(max,z);sum+=z}for(let i=0;i<m.C.length;i++)centMax=Math.max(centMax,Math.hypot(...m.C[i].map((v,k)=>v-centers[i][k])));
  let score=sum/(p.length/3)+centMax*.35; candidates.push({mode,blend,f,max,mean:sum/(p.length/3),centMax,score,centers:m.C});
  if(mode==='radial'||(mode==='simple'&&blend===0&&max<.035))break;
 }
 if(!candidates.length)return {success:false,base:base.hits,rem:base.hits};
 candidates.sort((a,b)=>a.score-b.score);let best=candidates[0],parent=extract(batch,s.parent),parentS=climbSurface({position:Float32Array.from(parent.p),index:Uint32Array.from(parent.ix)}),socket=s.rings[0].toArray(),n=parentS.nearest(socket);
 return {success:true,base:base.hits,rem:0,...best,socketInside:parentS.inside(socket),socketNearest:n?.d,anchors,repairOptions:candidates.length,alternatives:candidates};
}
let R=[],table={};for(let seed of (process.argv[2]?[+process.argv[2]]:[45173,7,920104])){let w=generator.generate(seed,profiles),rows=[],hit=0,ok=0,fail=0;table[seed]={};
 for(let tree of w.grove){let t={};for(let [i,s] of tree.wood.spans.entries())if(tree.id===11&&i===83&&s.kind==='branch'&&s.order===3){let r=solve(tree.wood,s);if(!r)continue;hit++;rows.push({tree:tree.id,index:i,...r});if(r.success){ok++;t[i]={mode:r.mode,blend:r.blend,f:r.f,centers:r.centers}}else fail++}if(Object.keys(t).length)table[seed][tree.id]=t}
 R.push({seed,hit,ok,fail,rows});console.log('seed',seed,hit,ok,fail,JSON.stringify(rows.filter(x=>x.success).map(x=>x.max).sort((a,b)=>a-b).slice(-5)));
}
fs.writeFileSync('repair-target-table'+(process.argv[2]?'-'+process.argv[2]:'')+'.json',JSON.stringify(table));fs.writeFileSync('repair-target-receipt'+(process.argv[2]?'-'+process.argv[2]:'')+'.json',JSON.stringify(R,null,2));
