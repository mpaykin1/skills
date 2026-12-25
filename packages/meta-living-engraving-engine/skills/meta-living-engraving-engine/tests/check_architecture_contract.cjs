const vm=require('vm'),fs=require('fs'),assert=require('assert'),path=require('path');
function load(dir,vendor){let c={console};c.globalThis=c;vm.createContext(c);for(let f of [vendor,path.join(dir,'building-forge.js'),path.join(dir,'architecture-expansion.js')])vm.runInContext(fs.readFileSync(f,'utf8'),c);return c}
if(!process.argv[2])throw Error('Supply authorized Three.js vendor [optionally archived runtime directory]');let c=load(path.join(__dirname,'../runtime'),process.argv[2]),T=c.THREE,F=c.METAArchitectureForge,G=c.METAArchitectureContract;
let r={families:{},models:0,parts:0,triangles:0,degenerate:0,nonfinite:0,openEdges:0,nonmanifold:0,inverted:0,duplicateFaces:0,indexMismatch:0,negative:0,featureNegative:0,rejectedOldShell:false,apertureRays:0,apertureBlocked:[],supportContacts:0,supportFailures:[],connectionChecks:0,connectionFailures:[],rawBytes:0,indexedBytes:0};
const actual={chapel:27,cottage:3,gatehouse:11,workshop:3,'twin-tower':11,'raised-gallery':27,'corner-inn':3,'ruined-abbey':7};
for(let f of F.families){r.families[f]=[];let first=actual[f],other=first===7?27:7;
 for(let seed of [first,other])for(let high of [false,true]){
  let footing=seed===first?.6:1.0,m=F.build(T,f,seed,{high,footing}),u=F.build(T,f,seed,{high,footing,unindexed:true});assert.deepEqual(JSON.stringify(m.contract),JSON.stringify(G.validate(m)));r.models++;r.parts+=m.stats.parts;r.triangles+=m.stats.triangles;r.rawBytes+=m.stats.rawBytes;r.indexedBytes+=m.stats.indexedBytes;r.families[f].push({seed,high,contract:m.contract,parts:m.stats.parts,triangles:m.stats.triangles,roof:m.plan.roof,supports:m.support?.length??0});
  for(let k in m.geometry){let a=m.geometry[k],b=u.geometry[k],idx=a.index.array,S=new Set();for(let i=0;i<idx.length;i+=3){let key=[idx[i],idx[i+1],idx[i+2]].sort((a,b)=>a-b).join(',');if(S.has(key))r.duplicateFaces++;S.add(key)}for(let s of ['position','normal','uv']){let n=a.attributes[s].itemSize,x=a.attributes[s].array,y=b.attributes[s].array;for(let i=0;i<idx.length;i++)for(let j=0;j<n;j++){if(!Number.isFinite(y[i*n+j]))r.nonfinite++;if(x[idx[i]*n+j]!==y[i*n+j])r.indexMismatch++;}}}
  for(let p of u.parts){let a=u.geometry[p.m].attributes.position.array,edges=new Map(),cent=p.lo.map((x,k)=>(x+p.hi[k])*.5),vol=0;
   for(let i=p.start;i<p.start+p.count;i++){let A=[...a.slice(i*9,i*9+3)],B=[...a.slice(i*9+3,i*9+6)],C=[...a.slice(i*9+6,i*9+9)],x=B.map((v,k)=>v-A[k]),y=C.map((v,k)=>v-A[k]),n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];if(!(Math.hypot(...n)>1e-9))r.degenerate++;vol+=A.reduce((s,v,k)=>s+(v-cent[k])*n[k],0)/6;for(let [a,b] of [[A,B],[B,C],[C,A]]){let k=[a.join(','),b.join(',')].sort().join('|');edges.set(k,(edges.get(k)||0)+1)}}if(!(vol>0))r.inverted++;for(let n of edges.values()){if(n===1)r.openEdges++;if(n>2)r.nonmanifold++}
  }
  let meshes=Object.values(m.geometry).map(g=>new T.Mesh(g,new T.MeshBasicMaterial())),ray=new T.Raycaster();
  for(let a of m.openings){
   for(let k of [-1,1]){let u=a.u+k*a.rad*.34,y=a.type==='arcade'?.20:a.base+Math.max(.055,(a.center-a.base)*.35),origin,dir;
    if(a.A){let ux=(a.B[0]-a.A[0])/a.length,uz=(a.B[1]-a.A[1])/a.length;origin=new T.Vector3(a.A[0]+u*ux+.24*a.normal[0],y,a.A[1]+u*uz+.24*a.normal[2]);dir=new T.Vector3(-a.normal[0],0,-a.normal[2]);}
    else{let ang=a.s*Math.PI/2,co=Math.cos(ang),si=Math.sin(ang),o=a.s%2?m.plan.w:m.plan.d;origin=new T.Vector3(u*co+(o+.24)*si,y,-u*si+(o+.24)*co);dir=new T.Vector3(-si,0,-co)}
    ray.set(origin,dir);let D=ray.intersectObjects(meshes)[0]?.distance??Infinity;r.apertureRays++;if(D<.229)r.apertureBlocked.push({f,seed,high,type:a.type,u,y,D});
   }
  }
  for(let a of (m.support||[])){r.supportContacts++;if(Math.abs(a.gap)>1e-6||a.overlapX<=0||a.overlapZ<=0)r.supportFailures.push({f,seed,high,...a})}
  let p=m.plan;
  function route(name,O,D,min){ray.set(new T.Vector3(...O),new T.Vector3(...D));let n=ray.intersectObjects(meshes)[0]?.distance??Infinity;r.connectionChecks++;if(n<min)r.connectionFailures.push({f,seed,high,name,n,min});}
  if(f==='gatehouse'){let a=m.openings[0];route('open double timber gate',[0,a.base+(a.center-a.base)*.35,p.d+.25],[0,0,-1],2*p.d+.48)}
  if(f==='twin-tower'){route('under bridge',[0,.36,p.d+1],[0,0,-1],p.d*2+1.9);route('through bridge doors',[-p.gap*.5-.35,p.h*.48+.40,0],[1,0,0],p.gap+.68)}
  if(f==='raised-gallery'){let x=-p.w+(2*p.w/p.bays)*.5,y=p.h*.57+.41,BZ=p.d+.60,ux=-p.w+(2*p.w/p.bays)*(Math.floor(p.bays/2)+.5);route('under open arcade',[x,.24,-p.d-.30],[0,0,1],p.d*2+.5);route('stair railing gap',[0,y,BZ+.14],[0,0,-1],.38);route('upper gallery open doors',[ux,y,p.d+.22],[0,0,-1],.36)}
  if(f==='corner-inn')route('L junction',[(p.w*.28+p.w)*.5,.28,p.d+.22],[0,0,-1],.65);
  if(f==='ruined-abbey'){let side=p.side,z=-p.d*.43;route('bell chapel open passage',[side*(p.w-.26),.33,z],[side,0,0],.45);}
  if(f==='ruined-abbey'&&seed===first&&high){for(let [name,filter] of [['no-roof',q=>q.kind!=='roof'],['no-doors',q=>q.kind!=='doors'],['no-grates',q=>q.kind!=='grates'],['no-beams',q=>q.kind!=='timber'],['bare-shell',q=>['walls','stones','foundation'].includes(q.kind)]]){let bad={...m,parts:m.parts.filter(filter)};try{G.validate(bad);throw Error('accepted '+name)}catch(e){if(e.message.startsWith('accepted'))throw e;r.featureNegative++}}try{G.validate({...m,openings:[]});throw Error('accepted fake window decals')}catch(e){if(e.message.startsWith('accepted'))throw e;r.featureNegative++}try{G.validate({...m,geometry:{...m.geometry,iron:null}});throw Error('accepted fake iron')}catch(e){if(e.message.startsWith('accepted'))throw e;r.featureNegative++}}
  for(let g of Object.values(m.geometry))g.dispose();for(let g of Object.values(u.geometry))g.dispose();for(let m of meshes)m.material.dispose();
  console.log(f,seed,high,m.stats.triangles,'blocked',r.apertureBlocked.length,'conn',r.connectionFailures.length,'dup',r.duplicateFaces);
 }}
if(process.argv[3]){const prev=load(process.argv[3],process.argv[2]);const rejected=prev.METAArchitectureForge.build(prev.THREE,'ruined-abbey',7,{high:true});try{G.validate(rejected);throw Error('accepted old owner-rejected shell')}catch(e){if(e.message.startsWith('accepted'))throw e;r.rejectedOldShell=true;r.oldRejection=e.message}}
for(let args of [[T,'unknown',1],[T,'twin-tower',-1],[T,'raised-gallery',1.4],[T,'corner-inn',1000001],[T,'ruined-abbey',1,null],[null,'twin-tower',1],[T,'raised-gallery',1,{footing:3}]])try{F.build(...args);throw Error('unexpected accepted')}catch(e){if(e.message==='unexpected accepted')throw e;r.negative++}
console.log(JSON.stringify(r));for(let k of ['degenerate','nonfinite','openEdges','nonmanifold','inverted','duplicateFaces','indexMismatch'])assert.equal(r[k],0,k);assert.equal(r.supportFailures.length,0);assert.equal(r.apertureBlocked.length,0);assert.equal(r.connectionFailures.length,0);assert((!process.argv[3]||r.rejectedOldShell)&&r.featureNegative===7);
