// M14c: genuine tapered fork/twig clusters anchored to original branch centerlines.
// Source-authentic Texture Forge 1.6.0 deterministic RNG; separate from old scene rand/wr streams.
function m14cRng(seed){let a=(seed*2654435761)>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const m14cAdd=(a,b)=>a.map((x,i)=>x+b[i]),m14cSub=(a,b)=>a.map((x,i)=>x-b[i]),m14cMul=(a,k)=>a.map(x=>x*k),m14cMix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t),m14cLen=a=>Math.hypot(...a),m14cNorm=a=>m14cMul(a,1/m14cLen(a)),m14cCross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function m14cAabb(points,r){return {min:[0,1,2].map(k=>Math.min(...points.map(p=>p[k]))-r),max:[0,1,2].map(k=>Math.max(...points.map(p=>p[k]))+r)};}
function m14cHits(a,b){return [0,1,2].every(k=>a.min[k]<b.max[k]&&a.max[k]>b.min[k]);}
function m14cSafe(points,r,bounds,obstacles,margin){
 let b=m14cAabb(points,r+margin);if(b.min[1]<2.75||b.min.some((x,k)=>x<bounds.min[k])||b.max.some((x,k)=>x>bounds.max[k]))return false;
 for(let o of obstacles)if(m14cHits(b,o))return false;return true;
}
function m14cPlan(anchors,bounds,obstacles,seed,wind){
 if(!Array.isArray(anchors)||!anchors.length||!Array.isArray(obstacles)||!Number.isFinite(seed)||!bounds.min.every(Number.isFinite)||!bounds.max.every(Number.isFinite))throw Error('invalid native branch graph');
 let rng=m14cRng(seed),forks=[],tries=0,rejected=0,margin=wind?.15:.035;
 for(let [i,q] of anchors.entries()){
  if(![...q.m,...q.b].every(Number.isFinite)||m14cLen(m14cSub(q.b,q.m))<.1)continue;
  let dir=m14cSub(q.b,q.m),a=Math.atan2(dir[2],dir[0]),n=1+Math.floor(rng()*2);
  for(let j=0;j<n;j++){tries++;let t=.22+.52*(j+.30+.38*rng())/n,root=m14cMix(q.m,q.b,t),parentRadius=.052+(.018-.052)*t,side=j%2?1:-1;if(rng()<.25)side=-side;let angle=a+side*(.58+.65*rng()),length=.40+.55*rng(),rise=.18+.40*rng(),rad=Math.min(parentRadius*.62,.018+.010*rng()),mid=m14cAdd(root,[Math.cos(angle)*length*.51,rise*.43,Math.sin(angle)*length*.51]),tip=m14cAdd(mid,[Math.cos(angle+side*.21)*length*.49,rise*.57,Math.sin(angle+side*.21)*length*.49]);
   if(!m14cSafe([root,mid,tip],rad,bounds,obstacles,margin)){rejected++;continue;}
   let f={anchor:i,t,root,sourceA:q.m,sourceB:q.b,parentRadius,paths:[{points:[root,mid,tip],radii:[rad,rad*.58,.0038],kind:'fork'}]};
   let count=2+Math.floor(rng()*2);
   for(let l=0;l<count;l++){let seg=l===0?[root,mid]:[mid,tip],s=.35+.45*rng(),p=m14cMix(seg[0],seg[1],s),rr=l===0?rad*(1-.42*s):rad*.58*(1-s)+.0038*s,ar=angle+(l%2?-1:1)*(.65+.58*rng()),ll=.19+.34*rng(),q=m14cAdd(p,[Math.cos(ar)*ll,.14+.22*rng(),Math.sin(ar)*ll]),r=Math.min(rr*.55,.009+.003*rng());
    if(m14cSafe([p,q],r,bounds,obstacles,margin))f.paths.push({points:[p,q],radii:[r,.0021],kind:'twig',parentSeg:seg,parentT:s,parentRadius:rr});}
   forks.push(f);
  }
 }
 return{forks,tries,rejected,margin};
}
function m14cTube(path,offset=0){
 const N=6,P=[],U=[],I=[],points=path.points,radii=path.radii;let length=0;
 if(points.length<2||points.length!==radii.length||radii.some(x=>!(x>0)))throw Error('invalid twig geometry');
 for(let k=0;k<points.length;k++){let t=m14cNorm(k===0?m14cSub(points[1],points[0]):k===points.length-1?m14cSub(points[k],points[k-1]):m14cAdd(m14cNorm(m14cSub(points[k],points[k-1])),m14cNorm(m14cSub(points[k+1],points[k]))));let u=m14cNorm(m14cCross(t,Math.abs(t[1])>.93?[1,0,0]:[0,1,0])),v=m14cCross(t,u);if(k)length+=m14cLen(m14cSub(points[k],points[k-1]));for(let i=0;i<=N;i++){let a=i/N*Math.PI*2,q=m14cAdd(points[k],m14cMul(m14cAdd(m14cMul(u,Math.cos(a)),m14cMul(v,Math.sin(a))),radii[k]));P.push(...q);U.push(i/N+offset,length/.18+offset);}}
 // side strips; base/end caps with correct outward winding, seam UV duplicate only.
 for(let k=0;k<points.length-1;k++)for(let j=0;j<N;j++){let a=k*(N+1)+j,b=a+1,c=a+N+1,d=c+1;I.push(a,b,c,b,d,c);}
 for(let end of [0,points.length-1]){let c=P.length/3;P.push(...points[end]);U.push(.5+offset,(end?length:0)/.18+offset);for(let j=0;j<N;j++){let a=end*(N+1)+j,b=a+1;if(end)I.push(c,a,b);else I.push(c,b,a);}}
 return{positions:P,uv:U,indices:I};
}
// Numeric mirror of the original authored wind field; contact is measured under the existing phase envelope.
function m14cBend(p,phase){let r=Math.hypot(p[0],p[2]),w=Math.min(1,r*.34)*Math.min(1,p[1]*.17),a=.115*w*(.65+.35*Math.sin(p[1]*.72+phase));return[a*(.8+.17*Math.sin(p[2]*.4)),-.027*w,a*.46];}
function m14cWindError(a,b,t){let p=m14cMix(a,b,t),max=0;for(let [w0,w1] of [[0,0],[.82,.34],[.82,.02],[.1,.34]]){let move=q=>m14cAdd(m14cMul(m14cBend(q,0),w0),m14cMul([-1,-.65,-1].map((x,i)=>x*m14cBend(q,1.6)[i]),w1));max=Math.max(max,m14cLen(m14cSub(move(p),m14cMix(move(a),move(b),t))));}return max;}
if(typeof module!=='undefined'&&module.exports)module.exports={m14cRng,m14cPlan,m14cTube,m14cSafe,m14cAabb,m14cHits,m14cWindError,m14cMix};
