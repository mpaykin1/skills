/* Original directional wood grain splits, edge splinters and knot pockets on actual closed timber parts.
 * No decorative overlay: selected corners move inward; selected top cap triangle
 * is rebuilt with a closed irregular recessed ring and actual quarry face facets. */
const TWOOD=(()=>{
 const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),norm=a=>mul(a,1/Math.max(1e-15,len(a))),lerp=(a,b,t)=>add(mul(a,1-t),mul(b,t)),key=a=>a.map(Math.fround).join(',');
 function hash(a,b,c){let x=(Math.imul(a,374761393)+Math.imul(b,668265263)+Math.imul(c,2246822519))>>>0;x=Math.imul(x^(x>>>13),1274126177)>>>0;return ((x^(x>>>16))>>>0)/4294967295}
 const allowed=p=>p.m==='wood'&&['timber','doors','frame','rail'].includes(p.kind);
 function face(tr){const p=tr.map(x=>x.p),v=cross(sub(p[1],p[0]),sub(p[2],p[0]));return {n:norm(v),area:len(v)/2}}
 function vertex(tr,bary){let p=[0,0,0],uv=[0,0];for(let i=0;i<3;i++){p=add(p,mul(tr[i].p,bary[i]));uv=add(uv,mul(tr[i].uv,bary[i]))}return {p,uv,n:tr[0].n}}
 const mk=(p,uv,n)=>({p:p.map(Math.fround),uv:uv.map(Math.fround),n:n.map(Math.fround)});
 function flat(tr){let f=face(tr);if(f.area<1e-12)return null;return tr.map(v=>mk(v.p,v.uv,f.n))}
 function volume(trs,center){let s=0;for(let t of trs){let [a,b,c]=t.map(v=>sub(v.p,center));s+=dot(a,cross(b,c))/6}return s}
 function planes(trs,center){return trs.map(t=>{let f=face(t),n=f.n,a=t[0].p;if(dot(n,sub(a,center))<0)n=mul(n,-1);return [n,dot(n,a)]})}
 function inside(p,P){let m=-Infinity;for(let [n,d] of P)m=Math.max(m,dot(n,p)-d);return m}
 function ray(o,d,t){const a=t[0].p,e=sub(t[1].p,a),f=sub(t[2].p,a),p=cross(d,f),det=dot(e,p);if(Math.abs(det)<1e-10)return Infinity;let inv=1/det,s=sub(o,a),u=dot(s,p)*inv;if(u< -1e-7||u>1+1e-7)return Infinity;let q=cross(s,e),v=dot(d,q)*inv;if(v< -1e-7||u+v>1+1e-7)return Infinity;let z=dot(f,q)*inv;return z>1e-5?z:Infinity}
 function grainBasis(trs,seed,id){
  const pts=new Map();for(let t of trs)for(let v of t)pts.set(key(v.p),v.p);let unique=[...pts.values()],center=unique.reduce((a,b)=>add(a,mul(b,1/unique.length)),[0,0,0]),D=unique.map(v=>sub(v,center));
  // Covariance power iteration on actual solid points: physical longitudinal wood axis, not world-Y texture.
  let ext=[0,1,2].map(i=>Math.max(...D.map(v=>Math.abs(v[i])))),j=ext.indexOf(Math.max(...ext)),axis=[0,0,0];axis[j]=1;
  for(let k=0;k<16;k++){let v=D.reduce((s,d)=>add(s,mul(d,dot(d,axis))),[0,0,0]);if(len(v)<1e-12)break;axis=norm(v)}
  let z=axis.map(Math.abs).indexOf(Math.max(...axis.map(Math.abs)));if(axis[z]<0)axis=mul(axis,-1);let U=norm(cross(axis,Math.abs(axis[1])>.85?[1,0,0]:[0,1,0])),V=cross(axis,U);let offset=[hash(id,seed,211)*13,hash(id,seed,389)*17,hash(id,seed,719)*21];
  return {unique,center,D,axis,U,V,offset,coord:p=>{let d=sub(p,center);return [dot(d,U)+offset[0],dot(d,V)+offset[1],dot(d,axis)+offset[2]].map(Math.fround)}}
 }
 function weatherPart(trs,p,seed,id,high,centerModel,basis=grainBasis(trs,seed,id)){
  const r=i=>hash(id*17+i,seed,Math.round(p.lo[0]*773+p.lo[1]*193+p.lo[2]*521));if(!allowed(p)||r(0)>(high?.71:.52))return null;
  let {unique,center,D,axis}=basis;let P=planes(trs,center);if(P.some(([n,d])=>unique.some(v=>dot(n,v)-d>2e-6))){P=[];for(let i=0;i<unique.length;i++)for(let j=i+1;j<unique.length;j++)for(let k=j+1;k<unique.length;k++){let N=cross(sub(unique[j],unique[i]),sub(unique[k],unique[i]));if(len(N)<1e-9)continue;N=norm(N);if(dot(N,sub(unique[i],center))<0)N=mul(N,-1);let d=dot(N,unique[i]);if(unique.every(v=>dot(N,v)-d<2e-6))P.push([N,d])}}
  if(P.length<4)return null;const ori=volume(trs,center);if(Math.abs(ori)<1e-10)return null;
  let ext=sub(center,centerModel);ext[1]=0;let E=norm(ext),cand=trs.map((t,i)=>({i,...face(t)})).filter(a=>a.area>.00035&&Math.abs(dot(a.n,axis))<.76).sort((a,b)=>b.area-a.area);if(!cand.length)return null;
  let top=cand.filter(a=>a.area>=cand[0].area*.55),outward=top.filter(a=>dot(a.n,E)>.10);if(outward.length)top=outward;let source=top[Math.floor(r(1)*top.length)%top.length],fi=source.i;
  const pattern=r(4)<.22?'edge-splinter':r(4)<.77?'grain-split':'knot-pocket';const corner=trs[fi][Math.floor(r(2)*3)].p,amount=Math.min(pattern==='edge-splinter'?.021:.006,len(sub(corner,center))*(pattern==='edge-splinter'?.024+.06*r(3):.012+.025*r(3))),moved=add(corner,mul(norm(sub(center,corner)),amount)),repl=new Map([[key(corner),moved]]);
  let edited=trs.map(t=>t.some(v=>repl.has(key(v.p)))?flat(t.map(v=>({...v,p:repl.get(key(v.p))??v.p}))):t);if(edited.some(x=>!x))return null;let t=edited[fi],f=face(t),N=f.n;if(dot(N,source.n)<.83||f.area<.00025)return null;
  const w=[.24+.14*r(5),.24+.14*r(6),.24+.14*r(7)],W=w.reduce((a,b)=>a+b,0),C=w.map(x=>x/W),cv=vertex(t,C);let A=norm(sub(axis,mul(N,dot(axis,N)))),B=cross(N,A);if(len(A)<.9)return null;
  let G=unique.map(v=>dot(sub(v,center),A)),H=unique.map(v=>dot(sub(v,center),B)),along=Math.max(...G)-Math.min(...G),across=Math.max(...H)-Math.min(...H),L=pattern==='grain-split'?Math.min(.22,along*(.19+.14*r(8))):Math.min(.035,across*.26),R=pattern==='grain-split'?Math.min(.017,across*(.10+.07*r(9))):Math.min(.030,across*.24);if(pattern==='knot-pocket')L=Math.max(R*.8,L);
  // Fit anisotropic physical ellipse inside triangle using support radius against each true edge.
  let factor=1;for(let i=0;i<3;i++){let a=t[i].p,b=t[(i+1)%3].p,e=norm(cross(N,sub(b,a))),distance=dot(sub(cv.p,a),e),radius=Math.hypot(L*dot(e,A),R*dot(e,B));if(distance<=0||radius<=1e-10)return null;factor=Math.min(factor,.82*distance/radius)}L*=factor;R*=factor;if(Math.min(L,R)<.0008)return null;
  let ring=[];for(let i=0;i<3;i++){let U=[0,0,0];U[i]=1;let V=[0,0,0];V[i]=V[(i+1)%3]=.5;for(let [j,d] of [[0,U],[1,V]]){let q=vertex(t,d),D=sub(q.p,cv.p),ell=Math.hypot(dot(D,A)/L,dot(D,B)/R),u=Math.min(.86,(.73+.25*r(12+i*2+j))/ell);ring.push(vertex(t,lerp(C,d,u)))}}
  let th=Infinity;for(let v of [cv,...ring]){let o=add(v.p,mul(N,-1e-5));for(let k=0;k<edited.length;k++)if(k!==fi)th=Math.min(th,ray(o,mul(N,-1),edited[k]))}if(!Number.isFinite(th)||th<.006)return null;
  function finish(edited,depth,projectedError,replacementCount){for(let k=0;k<edited.length;k++){let old=k<fi?k:k<fi+replacementCount?fi:k-replacementCount+1;if(dot(face(edited[k]).n,face(trs[old]).n)<=1e-6)return null;}let out=0;for(let tr of edited)for(let v of tr)out=Math.max(out,inside(v.p,P));if(out>2e-5)return null;let vol=volume(edited,center);if(Math.sign(vol)!==Math.sign(ori)||Math.abs(vol)>=Math.abs(ori)||Math.abs(vol)<.83*Math.abs(ori))return null;const ed=new Map();for(let tr of edited)for(let j=0;j<3;j++){let a=key(tr[j].p),b=key(tr[(j+1)%3].p),k=a<b?a+'|'+b:b+'|'+a;ed.set(k,(ed.get(k)||0)+1)}if([...ed.values()].some(n=>n!==2))return null;return {tri:edited,record:{id,fi,sourceNormal:source.n,grainAxis:axis,focus:cv.p,pattern,replacementCount,original:trs.length,weathered:edited.length,depth,thickness:th,splitHalfLength:L,splitHalfWidth:R,cornerDisplacement:amount,oldVolume:Math.abs(ori),newVolume:Math.abs(vol),maxOutside:out,projectedAreaError:projectedError,manifold:true}}}
  if(pattern==='edge-splinter'){let depth=Math.abs(dot(sub(moved,corner),N));if(depth<.00008||depth>th*.28)return null;return finish(edited,depth,0,1)}
  let depth=Math.min(.012,th*.27,R*(.42+.38*r(20)));if(depth<.0005)return null;let lower=ring.map((v,i)=>({p:add(lerp(cv.p,v.p,.74+.15*r(30+i)),mul(N,-depth*(.66+.31*r(40+i)))),uv:lerp(cv.uv,v.uv,.74+.15*r(30+i)),n:N})),newf=[];
  function push(a,b,c){let z=flat([a,b,c]);if(!z)return false;newf.push(z);return true}
  for(let i=0;i<3;i++){let j=(i+1)%3;push(t[i],t[j],ring[i*2+1]);push(t[i],ring[i*2+1],ring[i*2]);push(t[j],ring[j*2],ring[i*2+1])}
  const mid={p:add(cv.p,mul(N,-depth*.92)),uv:cv.uv,n:N};for(let i=0;i<6;i++){let j=(i+1)%6;push(ring[i],ring[j],lower[j]);push(ring[i],lower[j],lower[i]);push(lower[i],lower[j],mid)}if(newf.length!==27)return null;let proj=0;for(let a of newf){let X=a[0].p,Y=a[1].p,Z=a[2].p,v=dot(cross(sub(Y,X),sub(Z,X)),N)/2;if(v<1e-11)return null;proj+=v}if(Math.abs(proj-f.area)>Math.max(1e-8,f.area*1e-5))return null;edited.splice(fi,1,...newf);return finish(edited,depth,Math.abs(proj-f.area),27)
 }
 function weather(T,model,seed,high,raw=false){
  const parts=model.parts,baseGeometry=model.geometry,centerModel=model.bounds.lo.map((v,i)=>(v+model.bounds.hi[i])/2),gout={},records=[],unchangedMaterials=[],protectedStats={triangles:0,parts:0},memory={raw:0,indexed:0,triangles:0,vertices:0};
  for(let [m,g] of Object.entries(baseGeometry)){
   const pp=parts.map((p,i)=>[p,i]).filter(([p])=>p.m===m).sort((a,b)=>a[0].start-b[0].start);
   if(m!=='wood'){gout[m]=g;for(let [p] of pp){protectedStats.triangles+=p.count;protectedStats.parts++}continue}
   let a=g.attributes.position.array,n=g.attributes.normal.array,u=g.attributes.uv.array,idx=g.index?.array??new Uint32Array(Array.from({length:g.attributes.position.count},(_,i)=>i));
   const all=[],normalPart=[];
   for(let [p,i] of pp){
    let trs=[];for(let j=p.start;j<p.start+p.count;j++){let t=[];for(let k=0;k<3;k++){let z=idx[j*3+k];t.push({p:[a[z*3],a[z*3+1],a[z*3+2]],uv:[u[z*2],u[z*2+1]],n:[n[z*3],n[z*3+1],n[z*3+2]]})}trs.push(t)}
    let basis=grainBasis(trs,seed,i),weathered=weatherPart(trs,p,seed,i,high,centerModel,basis),start=all.length;if(weathered){all.push(...weathered.tri.map(t=>t.map(v=>({...v,g:basis.coord(v.p)}))));records.push({...weathered.record,m,kind:p.kind,partIndex:i});}else {all.push(...trs.map(t=>t.map(v=>({...v,g:basis.coord(v.p)}))));protectedStats.triangles+=p.count;protectedStats.parts++}
    normalPart.push([p,start,all.length-start]); 
   }
   // Grain coordinates are required on every original wood face even where no chip was selected.
   let pos=[],nor=[],uv=[],grain=[],ii=[],map=new Map();for(let t of all)for(let v of t){let tuple=[...v.p,...v.n,...v.uv,...v.g].map(Math.fround),k=tuple.join(','),vindex=raw?undefined:map.get(k);if(vindex===undefined){vindex=pos.length/3;if(!raw)map.set(k,vindex);pos.push(...tuple.slice(0,3));nor.push(...tuple.slice(3,6));uv.push(...tuple.slice(6,8));grain.push(...tuple.slice(8,11))}ii.push(vindex)}
   const z=new T.BufferGeometry();z.setAttribute('position',new T.Float32BufferAttribute(pos,3));z.setAttribute('normal',new T.Float32BufferAttribute(nor,3));z.setAttribute('uv',new T.Float32BufferAttribute(uv,2));z.setAttribute('woodGrain',new T.Float32BufferAttribute(grain,3));if(!raw)z.setIndex(new T.BufferAttribute(pos.length/3<65536?new Uint16Array(ii):new Uint32Array(ii),1));z.computeBoundingBox();z.computeBoundingSphere();gout[m]=z;
   for(let [p,start,count] of normalPart){p.start=start;p.count=count}
   memory.raw+=all.length*3*44;memory.indexed+=pos.length/3*44+(z.index?.array.byteLength??0);memory.triangles+=all.length;memory.vertices+=pos.length/3;
  }
  model.geometry=gout;model.stats.triangles=Object.values(gout).reduce((a,g)=>a+(g.index?.count??g.attributes.position.count)/3,0);model.stats.indexedBytes=Object.values(gout).reduce((a,g)=>a+Object.values(g.attributes).reduce((s,x)=>s+x.array.byteLength,0)+(g.index?.array.byteLength??0),0);model.contract=METAArchitectureContract.validate(model);model.woodWeather={records,protectedStats,unchangedMaterials,memory,count:records.length,maxDepth:Math.max(0,...records.map(x=>x.depth)),maxOutside:Math.max(0,...records.map(x=>x.maxOutside)),raw};
  return model
 }
 return {weather,weatherPart,grainBasis};
})();
if(typeof module!=='undefined')module.exports=TWOOD;
