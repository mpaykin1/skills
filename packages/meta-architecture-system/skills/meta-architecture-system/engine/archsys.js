/* META ARCHITECTURE SYSTEM — engine v1.0.0 (MIT, META GAMES).
   Turns approved architectural elements (any generator that emits triangles) into a varied,
   traversable network: kit with parts -> subdivide -> ramp/tier -> bend -> Z-GUARD -> corridor check
   -> micro-glow points -> Int16 pack. No dependencies; runs in a Worker, in Node and in the page.
   Methods reused from our library: META INFINITE ARCHITECTURE (structural fingerprint + Jaccard
   distance against the last 3 of a family), HYBRID x ATLAS x LITHIUM (Int16 buffers, streaming,
   protected walk corridor), SOLID MOTION GUARD (corridor must stay clear), Wave Function Collapse
   (mxgmn/WaveFunctionCollapse, MIT: adjacency rules + lowest-choice-first) for the route grammar. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.ArchSys=factory()})(typeof self!=='undefined'?self:this,function(){
'use strict';
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),sst=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
function hash(x){const q=Math.sin(x*127.1+311.7)*43758.5453;return q-Math.floor(q)}
function rng(s){s|=0;return ()=>((s=Math.imul(s,1664525)+1013904223|0)>>>0)/4294967296}

// ---------------- KIT: triangle soup that remembers which primitive (part) made each triangle ----------------
// wrap(fn) turns any primitive (box, tube, tower...) into a part. Nested calls become child parts,
// so a box made of panels is one outer part with six flat children.
function createKit(){
  const C=[],K=[],LEAF=[],parent=[-1];let cur=0;
  const kit={C,K,LEAF,parent,
    tri(a,b,c,k=0){const n=cross(sub(b,a),sub(c,a));if(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]<1e-14)return;C.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);K.push(k);LEAF.push(cur)},
    wrap(fn){return function(){const prev=cur;cur=parent.length;parent.push(prev);try{return fn.apply(this,arguments)}finally{cur=prev}}},
    get count(){return K.length}};
  return kit;
}
// Part tables: outer part (child of the root), bbox, centroid and flatness per part (with descendants).
function partInfo(kit){
  const P=kit.parent,n=P.length,outer=new Int32Array(n),depth=new Int32Array(n);
  for(let i=1;i<n;i++){outer[i]=P[i]===0?i:outer[P[i]];depth[i]=depth[P[i]]+1}
  const sum=new Float64Array(n*4),bb=new Float64Array(n*6);for(let i=0;i<n;i++){bb[i*6]=bb[i*6+1]=bb[i*6+2]=Infinity;bb[i*6+3]=bb[i*6+4]=bb[i*6+5]=-Infinity}
  const C=kit.C;for(let t=0;t<kit.K.length;t++){let p=kit.LEAF[t];const o=t*9;while(p>0){for(let v=0;v<3;v++){const x=C[o+v*3],y=C[o+v*3+1],z=C[o+v*3+2];sum[p*4]+=x;sum[p*4+1]+=y;sum[p*4+2]+=z;sum[p*4+3]++;const b=p*6;if(x<bb[b])bb[b]=x;if(y<bb[b+1])bb[b+1]=y;if(z<bb[b+2])bb[b+2]=z;if(x>bb[b+3])bb[b+3]=x;if(y>bb[b+4])bb[b+4]=y;if(z>bb[b+5])bb[b+5]=z}p=P[p]}}
  const cen=new Float64Array(n*3);for(let i=1;i<n;i++){const c=sum[i*4+3]||1;cen[i*3]=sum[i*4]/c;cen[i*3+1]=sum[i*4+1]/c;cen[i*3+2]=sum[i*4+2]/c}
  return {outer,depth,cen,bb,parent:P};
}

// ---------------- MATERIAL TAGS ----------------
// Give one source kind two looks by the shape of its leaf part: thin parts (rails, beams, ribs) keep the kind,
// thick parts (pillars, boxes, wall slabs) get kind `to`. The shader then shades `to` as a framed marble panel.
// thin = middle extent of the leaf bounding box below `thin` units; long beams (longest > beam x middle) stay thin too. Geometry is untouched, only kit.K changes.
function materialTags(kit,{from=1,to=4,thin=.7,beam=5}={}){const info=partInfo(kit),bb=info.bb;let n=0;
  for(let t=0;t<kit.K.length;t++){if(kit.K[t]!==from)continue;const b=kit.LEAF[t]*6,e=[bb[b+3]-bb[b],bb[b+4]-bb[b+1],bb[b+5]-bb[b+2]].sort((x,y)=>x-y);
    if(e[1]>=thin&&e[2]<beam*e[1]){kit.K[t]=to;n++}}
  return n}

// ---------------- GEOMETRY OPERATORS ----------------
// Split every edge longer than maxLen at its midpoint (dyadic, so neighbours agree: no T-cracks).
function subdivide(kit,maxLen,filter){
  const C=kit.C,K=kit.K,L=kit.LEAF,oc=C.slice(),ok=K.slice(),ol=L.slice();C.length=0;K.length=0;L.length=0;const m2=maxLen*maxLen;
  const rec=(a,b,c,k,l,d)=>{const ab=dist2(a,b),bc=dist2(b,c),ca=dist2(c,a),mx=Math.max(ab,bc,ca);if(mx<=m2||d>14){C.push(...a,...b,...c);K.push(k);L.push(l);return}
    if(mx===ab){const m=mid(a,b);rec(a,m,c,k,l,d+1);rec(m,b,c,k,l,d+1)}else if(mx===bc){const m=mid(b,c);rec(a,b,m,k,l,d+1);rec(a,m,c,k,l,d+1)}else{const m=mid(c,a);rec(a,b,m,k,l,d+1);rec(m,b,c,k,l,d+1)}};
  for(let t=0;t<ok.length;t++){const o=t*9,a=oc.slice(o,o+3),b=oc.slice(o+3,o+6),c=oc.slice(o+6,o+9);if(filter&&!filter(a,b,c,ok[t],ol[t])){C.push(...a,...b,...c);K.push(ok[t]);L.push(ol[t]);continue}rec(a,b,c,ok[t],ol[t],0)}
}
const dist2=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2,mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2];
function mapVerts(kit,fn){const C=kit.C,info=partInfo(kit);for(let t=0;t<kit.K.length;t++){const leaf=kit.LEAF[t];for(let v=0;v<3;v++){const o=t*9+v*3,r=fn(C[o],C[o+1],C[o+2],leaf,info);C[o]=r[0];C[o+1]=r[1];C[o+2]=r[2]}}}
// Vertical remap for spans: deck height follows deck(x) (ramps between levels). Parts under the deck are
// stretched (or stacked into two tiers when tier=true: the lower copy becomes an arcade under the original),
// parts over the deck ride on it rigidly (small parts use their centre x, long parts follow per vertex).
function deckRemap(kit,D0,deck,opt={}){
  const info=partInfo(kit),C=kit.C,n=kit.K.length,P=info.parent,rigid=opt.rigid||3,tier=opt.tier||null;
  const outerX=(leaf,x)=>{const o=info.outer[leaf],b=info.bb;return (b[o*6+3]-b[o*6])<rigid?info.cen[o*3]:x};
  if(tier){// duplicate parts that live fully under the deck as the lower tier
    const under=o=>info.bb[o*6+4]<=D0+1e-6;const base=C.length/9;
    // the lower copy gets its own part chain, so Z-GUARD knows its inside from its outside
    const clone=new Map(),cl=p=>{if(p<=0)return 0;let c=clone.get(p);if(c===undefined){const q=cl(P[p]);c=kit.parent.length;kit.parent.push(q);clone.set(p,c)}return c};for(let t=0;t<n;t++){const o=info.outer[kit.LEAF[t]];if(!under(o))continue;const q=t*9;if(C[q+1]>=D0-1e-6&&C[q+4]>=D0-1e-6&&C[q+7]>=D0-1e-6)continue;// top cap: the upper part's base already closes it
      const x0=outerX(kit.LEAF[t],0);for(let v=0;v<3;v++){const x=C[q+v*3],y=C[q+v*3+1],z=C[q+v*3+2],X=(info.bb[o*6+3]-info.bb[o*6])<rigid?info.cen[o*3]:x,h1=deck(X)*tier;C.push(x,y*h1/D0,z)}kit.K.push(kit.K[t]);kit.LEAF.push(cl(kit.LEAF[t]))}
    for(let t=0;t<n;t++){const o=info.outer[kit.LEAF[t]];const q=t*9;for(let v=0;v<3;v++){const x=C[q+v*3],y=C[q+v*3+1],X=(info.bb[o*6+3]-info.bb[o*6])<rigid?info.cen[o*3]:x,Lx=deck(X);if(under(o)){const h1=Lx*tier;C[q+v*3+1]=h1+y*(Lx-h1)/D0}else C[q+v*3+1]=y<D0?y*Lx/D0:y+Lx-D0}}
    return base;}
  for(let t=0;t<n;t++){const o=info.outer[kit.LEAF[t]],q=t*9;for(let v=0;v<3;v++){const x=C[q+v*3],y=C[q+v*3+1],X=(info.bb[o*6+3]-info.bb[o*6])<rigid?info.cen[o*3]:x,Lx=deck(X);C[q+v*3+1]=y<D0?y*Lx/D0:y+Lx-D0}}
  return n;
}
// Bend a module that runs from entry x=E toward -X along an arc of curvature k (1/radius, signed).
// Arc length is kept, so the walk corridor checked before bending stays the same width after it.
function arcPose(E,k,t){if(Math.abs(k)<1e-9)return {x:E-t,z:0,hx:-1,hz:0,nx:0,nz:1};const a=k*t,s=Math.sin(a),c=Math.cos(a);return {x:E-s/k,z:(1-c)/k,hx:-c,hz:s,nx:s,nz:c}}
function bend(kit,E,k){if(Math.abs(k)<1e-9)return;const C=kit.C;for(let i=0;i<C.length;i+=3){const t=E-C[i],z=C[i+2],p=arcPose(E,k,t);C[i]=p.x+p.nx*z;C[i+2]=p.z+p.nz*z}}

// ---------------- Z-GUARD: no two visible faces may share a plane ----------------
// Finds coplanar overlapping triangles that face the same way (z-fighting), colours the conflict graph
// so neighbours get different layers, and pushes every layer>0 face outward by layer*eps. The push moves
// vertex positions of the whole outer part (keyed by part+position), so faces stay welded: no cracks.
function zguard(kit,opt={}){
  const eps=opt.eps||0.012,tol=opt.tol||0.004,info=partInfo(kit),C=kit.C,n=kit.K.length;
  // check what the GPU will really get: snap to the Int16 grid first (pack scale), then separate faces
  if(opt.snap!==0){const q=opt.snap||512;for(let i=0;i<C.length;i++)C[i]=Math.round(C[i]*q)/q}
  const NQ=16,ckey=(a,b,c,d)=>(((a+64)*128+(b+64))*128+(c+64))*1048576+(d+524288),findConflicts=()=>{const N=new Float64Array(n*3),Dd=new Float64Array(n),dir=new Float64Array(n),B=new Map(),cell=new Array(n);
    for(let t=0;t<n;t++){const o=t*9,a=[C[o],C[o+1],C[o+2]],b=[C[o+3],C[o+4],C[o+5]],c=[C[o+6],C[o+7],C[o+8]];let nn=cross(sub(b,a),sub(c,a));const l=Math.hypot(nn[0],nn[1],nn[2]);if(l<1e-12){Dd[t]=NaN;continue}nn=[nn[0]/l,nn[1]/l,nn[2]/l];const ax=Math.abs(nn[0])>=Math.abs(nn[1])?(Math.abs(nn[0])>=Math.abs(nn[2])?0:2):(Math.abs(nn[1])>=Math.abs(nn[2])?1:2);if(nn[ax]<0)nn=[-nn[0],-nn[1],-nn[2]];N.set(nn,t*3);const d=dot(nn,a);Dd[t]=d;
      // outward: from the nearest enclosing part that is not flat in this plane
      let p=kit.LEAF[t],s=0;while(p>0){const off=dot(nn,[info.cen[p*3],info.cen[p*3+1],info.cen[p*3+2]])-d;if(Math.abs(off)>tol*2){s=off>0?-1:1;break}p=info.parent[p]}dir[t]=s;
      const f=[nn[0]*NQ,nn[1]*NQ,nn[2]*NQ,d/tol],q=f.map(Math.floor);cell[t]=f;const k=ckey(q[0],q[1],q[2],q[3]);(B.get(k)||B.set(k,[]).get(k)).push(t)}
    // neighbouring cells too (only where a value sits near a cell edge), so no pair is missed on a rounding boundary
    const pairs=[];for(let a=0;a<n;a++){if(Number.isNaN(Dd[a]))continue;const f=cell[a],R=f.map((x,i)=>{const q=Math.floor(x),fr=x-q;return i===3?[q-1,q,q+1]:fr<.5?[q-1,q]:[q,q+1]});
      for(const i of R[0])for(const j of R[1])for(const k of R[2])for(const l of R[3]){const L=B.get(ckey(i,j,k,l));if(!L)continue;
        for(const b of L){if(b<=a)continue;if(Math.abs(Dd[a]-Dd[b])>tol)continue;if(N[a*3]*N[b*3]+N[a*3+1]*N[b*3+1]+N[a*3+2]*N[b*3+2]<.9996)continue;if(!overlap2D(C,a,b,N,opt))continue;
          const da=dir[a],db=dir[b];if(da&&db&&da!==db&&kit.LEAF[a]!==kit.LEAF[b])continue;// two solids touching back to back: hidden inside (one part folded onto itself is not)
          pairs.push([a,b])}}}
    return {pairs,N,dir}};
  let first=null,last=null;
  for(let pass=0;pass<(opt.passes||8);pass++){const {pairs,N,dir}=findConflicts();if(!first)first=pairs.length;last=pairs.length;if(opt.debug)opt.debug(pass,pairs,dir);if(!pairs.length)break;
    const adj=new Map();for(const [a,b] of pairs){(adj.get(a)||adj.set(a,[]).get(a)).push(b);(adj.get(b)||adj.set(b,[]).get(b)).push(a)}
    const size=t=>{const o=info.outer[kit.LEAF[t]],b=info.bb;return (b[o*6+3]-b[o*6])*(b[o*6+4]-b[o*6+1])*(b[o*6+5]-b[o*6+2])};
    const nodes=[...adj.keys()].sort((a,b)=>size(b)-size(a)||a-b),layer=new Map();
    for(const t of nodes){const used=new Set();for(const q of adj.get(t))if(layer.has(q))used.add(layer.get(q));let L=0;while(used.has(L))L++;layer.set(t,L)}
    const disp=new Map();const keyOf=(t,v)=>(pass<2?info.outer[kit.LEAF[t]]:kit.LEAF[t])+':'+Math.round(C[t*9+v*3]*2048)+','+Math.round(C[t*9+v*3+1]*2048)+','+Math.round(C[t*9+v*3+2]*2048);
    for(const [t,L] of layer){if(!L)continue;let s=dir[t];if(!s){// flat part: push away from the partner's solid
        for(const q of adj.get(t))if(dir[q]){s=dir[q];break}if(!s)s=1}const amt=L*eps*Math.min(pass+1,3),nx=N[t*3]*s*amt,ny=N[t*3+1]*s*amt,nz=N[t*3+2]*s*amt,dk=Math.round(N[t*3]*50)*s+','+Math.round(N[t*3+1]*50)*s+','+Math.round(N[t*3+2]*50)*s;
      for(let v=0;v<3;v++){const k=keyOf(t,v);let m=disp.get(k);if(!m)disp.set(k,m=new Map());const e=m.get(dk);if(!e||Math.abs(e[0])+Math.abs(e[1])+Math.abs(e[2])<Math.abs(nx)+Math.abs(ny)+Math.abs(nz))m.set(dk,[nx,ny,nz])}}
    for(let t=0;t<n;t++)for(let v=0;v<3;v++){const m=disp.get(keyOf(t,v));if(!m)continue;let x=0,y=0,z=0;for(const d of m.values()){x+=d[0];y+=d[1];z+=d[2]}const o=t*9+v*3;C[o]+=x;C[o+1]+=y;C[o+2]+=z}
    if(opt.snap!==0){const q=opt.snap||512;for(let i=0;i<C.length;i++)C[i]=Math.round(C[i]*q)/q}}// re-snap every pass: the next check sees what the GPU gets
  if(last)last=findConflicts().pairs.length;// the last move is checked too, so `after` is what the GPU gets
  return {before:first,after:last};
}
function overlap2D(C,a,b,N,opt){const n=[N[a*3],N[a*3+1],N[a*3+2]];let u=cross(n,Math.abs(n[0])<.9?[1,0,0]:[0,1,0]);const ul=Math.hypot(u[0],u[1],u[2]);u=[u[0]/ul,u[1]/ul,u[2]/ul];const w=cross(n,u);
  const P=t=>{const r=[];for(let v=0;v<3;v++){const p=[C[t*9+v*3],C[t*9+v*3+1],C[t*9+v*3+2]];r.push([dot(p,u),dot(p,w)])}return r};const A=P(a),Bq=P(b);
  if(Math.max(A[0][0],A[1][0],A[2][0])<=Math.min(Bq[0][0],Bq[1][0],Bq[2][0])+1e-4||Math.max(Bq[0][0],Bq[1][0],Bq[2][0])<=Math.min(A[0][0],A[1][0],A[2][0])+1e-4)return false;
  if(Math.max(A[0][1],A[1][1],A[2][1])<=Math.min(Bq[0][1],Bq[1][1],Bq[2][1])+1e-4||Math.max(Bq[0][1],Bq[1][1],Bq[2][1])<=Math.min(A[0][1],A[1][1],A[2][1])+1e-4)return false;
  const ar=p=>(p[1][0]-p[0][0])*(p[2][1]-p[0][1])-(p[1][1]-p[0][1])*(p[2][0]-p[0][0]);
  for(const [p,q] of [[A,Bq],[Bq,A]]){const s=Math.sign(ar(p))||1;for(let i=0;i<3;i++){const e0=p[i],e1=p[(i+1)%3],nx=(e1[1]-e0[1])*s,ny=-(e1[0]-e0[0])*s,l=Math.hypot(nx,ny)||1;let mn=Infinity;for(const r of q)mn=Math.min(mn,(nx*(r[0]-e0[0])+ny*(r[1]-e0[1]))/l);if(mn>=-(opt.sat||4e-4))return false}}
  return true}
function countZ(kit,opt={}){const k2={C:kit.C.slice(),K:kit.K,LEAF:kit.LEAF,parent:kit.parent};const r=zguard(Object.assign(k2,{}),Object.assign({},opt));return r.before}

// ---------------- WALK CORRIDOR (SOLID MOTION GUARD) ----------------
// Samples every triangle near the walk line; a hit is a point inside |z|<halfW and floor+lift<y<floor+H.
function corridorHits(kit,floor,opt={}){const halfW=opt.halfW||.72,H=opt.H||4.75,lift=opt.lift||.06,C=kit.C,hits=[];
  for(let t=0;t<kit.K.length;t++){const o=t*9;let zmin=Infinity,zmax=-Infinity;for(let v=0;v<3;v++){zmin=Math.min(zmin,C[o+v*3+2]);zmax=Math.max(zmax,C[o+v*3+2])}if(zmin>halfW||zmax<-halfW)continue;
    const a=[C[o],C[o+1],C[o+2]],b=[C[o+3],C[o+4],C[o+5]],c=[C[o+6],C[o+7],C[o+8]],L=Math.sqrt(Math.max(dist2(a,b),dist2(b,c),dist2(c,a))),S=Math.min(40,Math.ceil(L/.08));
    for(let i=0;i<=S;i++)for(let j=0;j<=S-i;j++){const u=i/S,v=j/S,w=1-u-v,x=a[0]*w+b[0]*u+c[0]*v,y=a[1]*w+b[1]*u+c[1]*v,z=a[2]*w+b[2]*u+c[2]*v;if(Math.abs(z)>=halfW)continue;const f=floor(x);if(f==null)continue;if(y>f+lift&&y<f+H){hits.push([+x.toFixed(2),+y.toFixed(2),+z.toFixed(2),t]);i=S+1;break}}}
  return hits}

// ---------------- VARIETY (META INFINITE ARCHITECTURE fingerprint) ----------------
function fingerprint(kit,G=[24,18,14]){const C=kit.C;let mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity];for(let i=0;i<C.length;i+=3)for(let k=0;k<3;k++){mn[k]=Math.min(mn[k],C[i+k]);mx[k]=Math.max(mx[k],C[i+k])}
  const cells=new Uint8Array(G[0]*G[1]*G[2]);for(let t=0;t<kit.K.length;t++){const o=t*9;for(let s=0;s<4;s++){const w=s<3?[s===0,s===1,s===2].map(Number):[1/3,1/3,1/3];const p=[0,1,2].map(k=>C[o+k]*w[0]+C[o+3+k]*w[1]+C[o+6+k]*w[2]);const q=p.map((x,k)=>clamp(Math.floor((x-mn[k])/((mx[k]-mn[k])||1)*G[k]),0,G[k]-1));cells[(q[0]*G[1]+q[1])*G[2]+q[2]]=1}}
  return {cells:Array.from(cells),size:[+(mx[0]-mn[0]).toFixed(2),+(mx[1]-mn[1]).toFixed(2),+(mx[2]-mn[2]).toFixed(2)]}}
function jaccard(a,b){let i=0,u=0;for(let k=0;k<a.length;k++){if(a[k]||b[k])u++;if(a[k]&&b[k])i++}return u?1-i/u:0}

// ---------------- MICRO-GLOW POINTS (fine lights like the crystal stag sketch) ----------------
// Deterministic points on chosen faces, lifted off the surface toward the outside so they never z-fight.
function glowPoints(kit,opt={}){const rate=opt.rate||.03,kinds=opt.kinds||[0,2,3],lift=opt.lift||.035,info=partInfo(kit),C=kit.C,out=[];
  for(let t=0;t<kit.K.length;t++){if(!kinds.includes(kit.K[t]))continue;const o=t*9,a=[C[o],C[o+1],C[o+2]],b=[C[o+3],C[o+4],C[o+5]],c=[C[o+6],C[o+7],C[o+8]],nn=cross(sub(b,a),sub(c,a)),ar=Math.hypot(nn[0],nn[1],nn[2])/2;if(ar<.02)continue;
    const want=rate*Math.min(4,ar*1.5+.4);let r=hash(t*.731+opt.seed);let m=0;while(r<want&&m<3){const u=hash(t*1.37+m*9.1+(opt.seed||0)),v=hash(t*2.11+m*4.3+(opt.seed||0)),su=Math.sqrt(u),w0=1-su,w1=su*(1-v),w2=su*v;let p=[0,1,2].map(k=>a[k]*w0+b[k]*w1+c[k]*w2);const l=2*ar,nrm=[nn[0]/l,nn[1]/l,nn[2]/l];
      let pp=kit.LEAF[t],s=1;while(pp>0){const off=dot(nrm,sub([info.cen[pp*3],info.cen[pp*3+1],info.cen[pp*3+2]],p));if(Math.abs(off)>.01){s=off>0?-1:1;break}pp=info.parent[pp]}
      p=[p[0]+nrm[0]*lift*s,p[1]+nrm[1]*lift*s,p[2]+nrm[2]*lift*s];out.push(p[0],p[1],p[2],hash(t*3.7+m));m++;r=hash(r*91.7+m)}}
  return out}

// Spire tips: points where many steep faces of the chosen kinds meet at a top vertex (a spire apex, a finial).
// Gable ridges and roof peaks gather few faces or shallow ones, so they are skipped. Seeds are negative so a
// glow shader can tell a tip flare from an ordinary micro-glow point.
function tipPoints(kit,opt={}){const kinds=opt.kinds||[1,2],cell=opt.cell||.05,min=opt.min||4,steep=opt.steep||.6,col=opt.col||.6,C=kit.C,K=kit.K,m=new Map(),out=[];
  for(let t=0;t<K.length;t++){if(!kinds.includes(K[t]))continue;const o=t*9;let ti=0;for(let v=1;v<3;v++)if(C[o+v*3+1]>C[o+ti*3+1])ti=v;
    const x=C[o+ti*3],y=C[o+ti*3+1],z=C[o+ti*3+2],key=Math.round(x/cell)+','+Math.round(y/cell)+','+Math.round(z/cell);let e=m.get(key);if(!e)m.set(key,e={x:0,y:0,z:0,n:0,s:0,c:0});
    e.x+=x;e.y+=y;e.z+=z;e.n++;for(let v=0;v<3;v++){if(v===ti)continue;const dx=C[o+v*3]-x,dy=C[o+v*3+1]-y,dz=C[o+v*3+2]-z,l=Math.hypot(dx,dy,dz);if(l<.02)continue;e.s+=-dy/l;e.c++}}
  // a spire, its finial and the gables under it give several tips in one column: keep only the highest
  const c=[...m.values()].filter(e=>e.n>=min&&e.c&&e.s/e.c>=steep).map(e=>[e.x/e.n,e.y/e.n,e.z/e.n]).sort((a,b)=>b[1]-a[1]),kept=[];
  for(const p of c){if(kept.length>=(opt.max||48))break;if(!kept.some(q=>Math.hypot(q[0]-p[0],q[2]-p[2])<col))kept.push(p)}
  kept.forEach((p,i)=>out.push(p[0],p[1]+(opt.lift||.04),p[2],-(.05+.9*hash(i*1.7+(opt.seed||0)))));return out}

// ---------------- PACK (Int16 x512: x,y,z,kind per vertex — HYBRID x ATLAS buffers) ----------------
function pack(kit,scale=512){const n=kit.K.length,out=new Int16Array(n*12),C=kit.C;let bad=0;for(let t=0;t<n;t++)for(let v=0;v<3;v++){const o=(t*3+v)*4;for(let k=0;k<3;k++){let q=Math.round(C[t*9+v*3+k]*scale);if(q>32767||q<-32767){bad++;q=clamp(q,-32767,32767)}out[o+k]=q}out[o+3]=kit.K[t]}return {buf:out,tris:n,bad}}
function packPoints(pts,scale=512){const n=pts.length/4,out=new Int16Array(n*4);for(let i=0;i<n;i++){for(let k=0;k<3;k++)out[i*4+k]=clamp(Math.round(pts[i*4+k]*scale),-32767,32767);out[i*4+3]=Math.round(pts[i*4+3]*32767)}return out}

// ---------------- ROUTE PLANNER (WFC-style grammar over modules) ----------------
// Each step picks the next module from the candidates allowed after the previous one (adjacency rules),
// rejects candidates whose footprint hits reserved ground or repeats a recent configuration, and keeps
// the lowest-entropy (fewest remaining options) decision first, as in Wave Function Collapse.
function createPlanner(cfg){
  const R=rng(cfg.seed||1),reserved=[],recent=[],st={x:0,z:0,yaw:0,level:0,u:0,k:0,last:null,turnBias:0};
  const fp=(m)=>{// footprint circles along the centreline of module m placed at pose p
    const out=[],steps=Math.max(2,Math.ceil(m.half*2/8));for(let i=0;i<=steps;i++){const t=m.half*2*i/steps,q=arcPose(0,m.k||0,t),c=Math.cos(m.yaw),s=Math.sin(m.yaw);out.push([m.x+q.x*c+q.z*s,m.z-q.x*s+q.z*c,m.r])}return out};
  const hitsReserved=(circ,skip)=>{for(const r of reserved){if(r.owner>=skip)continue;for(const a of r.c)for(const b of circ)if(Math.hypot(a[0]-b[0],a[1]-b[1])<a[2]+b[2])return true}return false};
  function place(m){const c=Math.cos(st.yaw),s=Math.sin(st.yaw);m.x=st.x;m.z=st.z;m.yaw=st.yaw;m.u0=st.u;m.u1=st.u+2*m.half;m.id=st.k++;m.circles=fp(m);const e=arcPose(0,m.k||0,2*m.half);st.x+=e.x*c+e.z*s;st.z+=-e.x*s+e.z*c;st.yaw+=(m.k||0)*2*m.half;st.u=m.u1;st.level=m.levelOut;return m}
  function next(){const cands=cfg.candidates(st,R);// [{type,...,half,k,levelOut,r,sig}]
    const ok=[];for(const m of cands){const sim={...m,x:st.x,z:st.z,yaw:st.yaw};if(hitsReserved(fp(sim),st.k-1))continue;if(recent.includes(m.sig))continue;ok.push(m)}
    const pick=ok.length?ok[Math.floor(R()*ok.length)]:cands[cands.length-1];
    recent.push(pick.sig);if(recent.length>(cfg.memory||3))recent.shift();const m=place(pick);reserved.push({owner:m.id,c:m.circles});st.last=m;return m}
  function reserve(owner,circles){if(hitsReserved(circles,owner))return false;reserved.push({owner,c:circles});return true}
  function forget(beforeU){for(let i=reserved.length-1;i>=0;i--)if(reserved[i].u1!==undefined&&reserved[i].u1<beforeU)reserved.splice(i,1)}
  return {next,reserve,state:st,fp,reserved};
}

return {createKit,partInfo,materialTags,subdivide,mapVerts,deckRemap,bend,arcPose,zguard,countZ,corridorHits,fingerprint,jaccard,glowPoints,tipPoints,pack,packPoints,createPlanner,hash,rng,sst,clamp};
});
