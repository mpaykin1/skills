/* META ARCHITECTURE SYSTEM — world v1.0.0 (MIT, META GAMES).
   Turns a set of approved elements into a whole open world the hero can run across:
   an endless deterministic grid of terraces (nodes) joined by palaces and bridges (edges),
   a wandering walk over that graph with rounded turns, ground height anywhere, and the
   META HYBRID ATLAS LITHIUM streaming side: pieces loaded nearest-first under a budget,
   freed behind with hysteresis, six distance LOD bands and frustum culling.
   No dependencies; runs in a Worker, in Node (tests) and in the page. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.ArchWorld=factory()})(typeof self!=='undefined'?self:this,function(){
'use strict';
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),sst=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function hash(x){const q=Math.sin(x*127.1+311.7)*43758.5453;return q-Math.floor(q)}
function rng(s){s|=0;return ()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296}
// E N W S. An element runs toward its local -X; yaw turns it so that it runs along the edge from a to b.
const DIRS=[[1,0],[0,1],[-1,0],[0,-1]];

// ---------------- WORLD GRAPH ----------------
// cfg: {G cell size, levels, seed, spine (every spine-th column links all rows), north (chance of other
//       north links), hub (chance of a landmark at a node with a free side), edgeType({a,b,la,lb,h,key})->{type,half,...}}
// Guarantees: every node is reachable (rows are chains, spine columns tie the rows), and neighbours differ
// by at most one level (the level field changes by less than one level per cell), so one ramp always fits.
function createWorld(cfg){
  const G=cfg.G,L=cfg.levels||3,sd=cfg.seed||1,spine=cfg.spine||4,north=cfg.north==null?.45:cfg.north,hubP=cfg.hub==null?.14:cfg.hub;
  const H=(i,j,k)=>hash(i*12.9898+j*78.233+k*37.719+sd*.61803);
  const fa=3.1/Math.max(1,L-1),fb=3.4/Math.max(1,L-1);
  const field=(i,j)=>.5+.5*(.55*Math.sin(fa*i+sd+.35*Math.sin(.23*j))+.45*Math.sin(fb*j+1.3*sd+.3*Math.sin(.19*i)));
  const level=(i,j)=>clamp(Math.round(field(i,j)*(L-1)),0,L-1);
  const hasN=(i,j)=>(((i%spine)+spine)%spine)===0||H(i,j,1)<north;
  const has=(i,j,d)=>d===0||d===2?true:d===1?hasN(i,j):hasN(i,j-1);
  const ecache=new Map(),ncache=new Map();
  function edge(i,j,d){let a=[i,j],b=[i+DIRS[d][0],j+DIRS[d][1]];if(d>=2){const t=a;a=b;b=t}const c=d%2,key='e'+a[0]+','+a[1]+','+c;
    let e=ecache.get(key);if(e)return e;const la=level(a[0],a[1]),lb=level(b[0],b[1]);
    e={key,a,b,dir:c,la,lb,cx:(a[0]+b[0])*G/2,cz:(a[1]+b[1])*G/2,yaw:c===0?Math.PI:Math.PI/2,h:H(a[0],a[1],3+c),num:Math.floor(H(a[0],a[1],5+c)*8e6)+1};
    Object.assign(e,cfg.edgeType?cfg.edgeType(e):{type:la===lb&&e.h<.45?'palace':'bridge',half:G/4});
    if(ecache.size>4096)ecache.clear();ecache.set(key,e);return e}
  function node(i,j){const key='n'+i+','+j;let n=ncache.get(key);if(n)return n;const dirs=[0,1,2,3].filter(d=>has(i,j,d));
    const free=[1,3].filter(d=>!has(i,j,d));n={key,i,j,cx:i*G,cz:j*G,level:level(i,j),dirs,hub:free.length&&H(i,j,2)<hubP?free[H(i,j,7)<.5?0:free.length-1]:-1,num:Math.floor(H(i,j,9)*8e6)+1};
    if(ncache.size>4096)ncache.clear();ncache.set(key,n);return n}
  // every node and edge whose centre lies within R of (x,z): the pieces LITHIUM streams
  function piecesNear(x,z,R){const out=[],i0=Math.floor((x-R)/G),i1=Math.ceil((x+R)/G),j0=Math.floor((z-R)/G),j1=Math.ceil((z+R)/G);
    for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const n=node(i,j);if(Math.hypot(n.cx-x,n.cz-z)<R)out.push(n);
      for(const d of [0,1])if(has(i,j,d)){const e=edge(i,j,d);if(Math.hypot(e.cx-x,e.cz-z)<R)out.push(e)}}
    return out}
  // ground anywhere: plaza and arms keep the node level, an element follows its own profile (profile(e,xl))
  function groundAt(x,z,plazaR,profile){const i=Math.round(x/G),j=Math.round(z/G),dx=x-i*G,dz=z-j*G;
    if(Math.abs(dx)<=plazaR&&Math.abs(dz)<=plazaR)return {level:level(i,j),node:node(i,j)};
    const ew=Math.abs(dx)>=Math.abs(dz),ii=ew?Math.floor(x/G):i,jj=ew?j:Math.floor(z/G),e=edge(ii,jj,ew?0:1),t=ew?x-ii*G:z-jj*G,xl=G/2-t;
    if(Math.abs(xl)>e.half)return {level:xl>0?e.la:e.lb,edge:e,xl};return {y:profile(e,xl),edge:e,xl}}
  return {G,L,level,has,edge,node,piecesNear,groundAt,DIRS};
}

// ---------------- WALK: wander over the graph, never step straight back, prefer unseen nodes ----------------
function walker(world,start,seed,opt={}){const R=rng(seed||7),seen=new Map();let cur=start.slice(),prev=-1,heading=R()*TAU,steps=0,run=0;
  return function next(){const back=prev<0?-1:(prev+2)%4,dirs=[0,1,2,3].filter(d=>world.has(cur[0],cur[1],d)&&d!==back);
    heading+=(R()-.5)*(opt.wander||.9);let best=-1e9,bd=dirs[0];
    for(const d of dirs){const n=(cur[0]+DIRS[d][0])+','+(cur[1]+DIRS[d][1]),age=seen.has(n)?steps-seen.get(n):1e9;
      const s=Math.cos(Math.atan2(DIRS[d][1],DIRS[d][0])-heading)+(d===prev?(opt.straight||.35)-.5*Math.max(0,run-1):0)-1.4*Math.exp(-age/40)+R()*.5;if(s>best){best=s;bd=d}}
    seen.set(cur[0]+','+cur[1],steps++);if(seen.size>400)for(const k of seen.keys()){seen.delete(k);break}
    cur=[cur[0]+DIRS[bd][0],cur[1]+DIRS[bd][1]];run=bd===prev?run+1:0;prev=bd;return {node:cur.slice(),dir:bd}}}

// ---------------- PATH: straight legs along edges, quarter arcs of radius r at turning nodes ----------------
// at(s) gives position, heading and the curvature sign at arc length s; ensure(s) grows the walk ahead,
// trim(s) drops what is behind. The heading turns smoothly, so the hero and the camera never snap.
function createPath(world,start,seed,r){const G=world.G,next=walker(world,start,seed),P=[];let nodes=[start.slice()],dirs=[],len=0,built=0;
  function grow(){const st=next();dirs.push(st.dir);nodes.push(st.node);
    while(dirs.length-built>=2){const k=built,d0=dirs[k],d1=dirs[k+1],a=nodes[k],b=nodes[k+1],turnIn=k>0&&dirs[k-1]!==d0,turnOut=d1!==d0;
      const u=DIRS[d0],sx=a[0]*G+u[0]*(turnIn?r:0),sz=a[1]*G+u[1]*(turnIn?r:0),L=G-(turnIn?r:0)-(turnOut?r:0);
      P.push({kind:0,s0:len,len:L,x:sx,z:sz,ux:u[0],uz:u[1],d:d0,from:a});len+=L;
      if(turnOut){const v=DIRS[d1],cx=b[0]*G,cz=b[1]*G,ox=cx-u[0]*r+v[0]*r,oz=cz-u[1]*r+v[1]*r,sg=u[0]*v[1]-u[1]*v[0];
        P.push({kind:1,s0:len,len:r*Math.PI/2,ox,oz,ux:u[0],uz:u[1],vx:v[0],vz:v[1],sg,node:b});len+=r*Math.PI/2}
      built++}}
  function ensure(s){while(len<s+1)grow()}
  function find(s){ensure(s);let lo=0,hi=P.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(P[m].s0<=s)lo=m;else hi=m-1}return P[lo]}
  function at(s){const p=find(s),t=clamp(s-p.s0,0,p.len);
    if(p.kind===0)return {x:p.x+p.ux*t,z:p.z+p.uz*t,hx:p.ux,hz:p.uz,curv:0,piece:p};
    const f=t/r,c=Math.cos(f),sn=Math.sin(f);return {x:p.ox-p.vx*r*c+p.ux*r*sn,z:p.oz-p.vz*r*c+p.uz*r*sn,hx:p.vx*sn+p.ux*c,hz:p.vz*sn+p.uz*c,curv:p.sg/r,piece:p}}
  // nodes the walk will visit soon: streamed first
  function ahead(s,n){ensure(s+n*G);const out=[];for(const p of P)if(p.s0+p.len>=s&&p.s0<=s+n*G&&p.kind===0)out.push(p);return out}
  function trim(s){while(P.length>4&&P[1].s0+P[1].len<s-2*G){P.shift()}}
  return {at,ensure,ahead,trim,get length(){return len},pieces:P};
}

// ---------------- LITHIUM: streaming, LOD bands, culling ----------------
// Pieces within loadR are requested nearest-first (pieces on the walk ahead jump the queue), at most
// `budget` in flight so the worker never floods; pieces past freeR (> loadR: hysteresis) are freed.
function createStreamer(o){const live=new Map();let busy=0;
  function update(x,z,first){const want=o.list(x,z,o.loadR());for(const p of want)p.prio=Math.hypot(p.cx-x,p.cz-z)-(first&&first(p)?1e4:0);want.sort((a,b)=>a.prio-b.prio);
    for(const p of want){if(live.has(p.key))continue;if(busy>=o.budget)break;live.set(p.key,{rec:p,ready:false});busy++;o.request(p)}
    const fr=o.freeR();for(const [k,q] of live)if(Math.hypot(q.rec.cx-x,q.rec.cz-z)>fr){live.delete(k);if(!q.ready)busy--;o.free(q)}}
  function done(key){const q=live.get(key);if(!q||q.ready)return null;q.ready=true;busy--;return q}
  return {update,done,live,get busy(){return busy}}}
// six distance bands: 0 full, 1 half glow, 2 no micro detail, 3 cheap materials and no props, 4 no reflection and glow, 5 fog silhouette
function lodBand(d,bands){for(let i=0;i<bands.length;i++)if(d<bands[i])return i;return bands.length}
// planes of a column-major view-projection (eye-relative), then a bounding-sphere test
function frustum(M,out){out=out||new Float32Array(24);const row=r=>[M[r],M[4+r],M[8+r],M[12+r]],r0=row(0),r1=row(1),r2=row(2),r3=row(3);let k=0;
  for(const [s,q] of [[1,r0],[-1,r0],[1,r1],[-1,r1],[1,r2],[-1,r2]]){const a=r3[0]+s*q[0],b=r3[1]+s*q[1],c=r3[2]+s*q[2],d=r3[3]+s*q[3],l=Math.hypot(a,b,c)||1;out[k++]=a/l;out[k++]=b/l;out[k++]=c/l;out[k++]=d/l}return out}
function sphereVisible(F,x,y,z,r){for(let k=0;k<24;k+=4)if(F[k]*x+F[k+1]*y+F[k+2]*z+F[k+3]<-r)return false;return true}

// check over a window of the grid: everything reachable from (0,0), level steps <= 1 (used by the tests)
function audit(world,R){const seen=new Set(['0,0']),q=[[0,0]];let steps=0,maxStep=0,edges=0;
  while(q.length){const [i,j]=q.shift();for(let d=0;d<4;d++){if(!world.has(i,j,d))continue;const n=[i+DIRS[d][0],j+DIRS[d][1]];if(Math.abs(n[0])>R||Math.abs(n[1])>R)continue;
    maxStep=Math.max(maxStep,Math.abs(world.level(i,j)-world.level(n[0],n[1])));edges++;const k=n[0]+','+n[1];if(!seen.has(k)){seen.add(k);q.push(n)}}steps++}
  return {nodes:(2*R+1)*(2*R+1),reached:seen.size,maxStep,edges:edges/2}}

return {createWorld,walker,createPath,createStreamer,lodBand,frustum,sphereVisible,audit,DIRS,hash,rng,sst,clamp};
});
