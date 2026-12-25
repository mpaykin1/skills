/* Original subtractive slate edge breakage on actual closed roof tile prisms.
 * No decorative overlay: selected corners move inward; selected top cap triangle
 * is rebuilt with a closed irregular recessed ring and actual quarry face facets. */
const RROOF=(()=>{
 const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),norm=a=>mul(a,1/Math.max(1e-15,len(a))),lerp=(a,b,t)=>add(mul(a,1-t),mul(b,t)),key=a=>a.map(Math.fround).join(',');
 function hash(a,b,c){let x=(Math.imul(a,374761393)+Math.imul(b,668265263)+Math.imul(c,2246822519))>>>0;x=Math.imul(x^(x>>>13),1274126177)>>>0;return ((x^(x>>>16))>>>0)/4294967295}
 const allowed=p=>p.kind==='tiles'&&/^roof/.test(p.m);
 function face(tr){const p=tr.map(x=>x.p),v=cross(sub(p[1],p[0]),sub(p[2],p[0]));return {n:norm(v),area:len(v)/2}}
 function vertex(tr,bary){let p=[0,0,0],uv=[0,0];for(let i=0;i<3;i++){p=add(p,mul(tr[i].p,bary[i]));uv=add(uv,mul(tr[i].uv,bary[i]))}return {p,uv,n:tr[0].n}}
 const mk=(p,uv,n)=>({p:p.map(Math.fround),uv:uv.map(Math.fround),n:n.map(Math.fround)});
 function flat(tr){let f=face(tr);if(f.area<1e-12)return null;return tr.map(v=>mk(v.p,v.uv,f.n))}
 function volume(trs,center){let s=0;for(let t of trs){let [a,b,c]=t.map(v=>sub(v.p,center));s+=dot(a,cross(b,c))/6}return s}
 function planes(trs,center){return trs.map(t=>{let f=face(t),n=f.n,a=t[0].p;if(dot(n,sub(a,center))<0)n=mul(n,-1);return [n,dot(n,a)]})}
 function inside(p,P){let m=-Infinity;for(let [n,d] of P)m=Math.max(m,dot(n,p)-d);return m}
 function ray(o,d,t){const a=t[0].p,e=sub(t[1].p,a),f=sub(t[2].p,a),p=cross(d,f),det=dot(e,p);if(Math.abs(det)<1e-10)return Infinity;let inv=1/det,s=sub(o,a),u=dot(s,p)*inv;if(u< -1e-7||u>1+1e-7)return Infinity;let q=cross(s,e),v=dot(d,q)*inv;if(v< -1e-7||u+v>1+1e-7)return Infinity;let z=dot(f,q)*inv;return z>1e-5?z:Infinity}
 function weatherPart(trs,p,seed,id,high,centerModel){
  const r=i=>hash(id*17+i,seed,Math.round(p.lo[0]*773+p.lo[1]*193+p.lo[2]*521));
  if(!allowed(p)||r(0)>(high?.60:.40))return null;
  let pts=new Map();for(let t of trs)for(let v of t)pts.set(key(v.p),v.p);let unique=[...pts.values()],center=unique.reduce((a,b)=>add(a,mul(b,1/unique.length)),[0,0,0]);
  const P=[];for(let i=0;i<unique.length;i++)for(let j=i+1;j<unique.length;j++)for(let k=j+1;k<unique.length;k++){let N=cross(sub(unique[j],unique[i]),sub(unique[k],unique[i]));if(len(N)<1e-8)continue;N=norm(N);if(dot(N,sub(unique[i],center))<0)N=mul(N,-1);let d=dot(N,unique[i]);if(unique.every(v=>dot(N,v)-d<2e-6))P.push([N,d])}if(P.length<4)return null;const ori=volume(trs,center);if(Math.abs(ori)<1e-8)return null;
  const ext=sub(center,centerModel);ext[1]=0;let E=norm(ext);
  let candidates=trs.map((t,i)=>({i,...face(t),dist:dot(face(t).n,E)})).filter(a=>a.area>.0016&&a.n[1]>.18).sort((a,b)=>b.area-a.area);
  if(!candidates.length)return null;
  const capCandidates=candidates.filter(x=>x.area>=candidates[0].area*.7);const source=capCandidates[Math.min(capCandidates.length-1,Math.floor(r(1)*capCandidates.length))],fi=source.i;
  // Different slate failure grammar: broad corner chips, paired lamina edge loss,
  // or a narrow face flake, instead of repeated triangular stamped depressions.
  const pattern=r(4)<.52?'corner-chip':r(4)<.78?'split-edge':'lamina-flake';
  const corner=trs[fi][Math.floor(r(2)*3)].p,N=source.n,edgeOnly=pattern!=='lamina-flake';
  const tangent=v=>sub(v,mul(N,dot(v,N))),dc=tangent(sub(center,corner)),radius=Math.max(.012,Math.min(.052,len(dc)*(.24+.14*r(3))));
  let amount=Math.min(edgeOnly?.055:.014,len(dc)*(edgeOnly?.14+.13*r(3):.035+.10*r(3))),repl=new Map();
  if(edgeOnly){
    const opposite=trs[fi][(Math.floor(r(2)*3)+1)%3].p;
    for(let v of unique){let d=len(tangent(sub(v,corner))),second=pattern==='split-edge'?len(tangent(sub(v,opposite))):Infinity;
      if(Math.min(d,second)<radius){let local=amount*(second<d?.55:1)*(1-.30*Math.min(d,second)/radius),moved=add(v,mul(norm(sub(center,v)),local));repl.set(key(v),moved);}
    }
  }else repl.set(key(corner),add(corner,mul(norm(sub(center,corner)),amount)));
  if(!repl.size)return null;
  let edited=trs.map(t=>{let affected=t.some(v=>repl.has(key(v.p)));if(!affected)return t;return flat(t.map(v=>({...v,p:repl.get(key(v.p))??v.p})))});
  if(edited.some(x=>!x))return null;
  function finalCheck(edited,depth,th,f,proj,replacementCount){
    let out=0;for(let tr of edited)for(let v of tr)out=Math.max(out,inside(v.p,P));if(out>2e-5)return null;
    let vol=volume(edited,center);if(Math.sign(vol)!==Math.sign(ori)||Math.abs(vol)>=Math.abs(ori)||Math.abs(vol)<.65*Math.abs(ori))return null;
    const ed=new Map();for(let tr of edited)for(let j=0;j<3;j++){let a=key(tr[j].p),b=key(tr[(j+1)%3].p),k=a<b?a+'|'+b:b+'|'+a;ed.set(k,(ed.get(k)||0)+1)}
    if([...ed.values()].some(n=>n!==2))return null;
    return {tri:edited,record:{id,fi,pattern,replacementCount,original:trs.length,weathered:edited.length,depth,thickness:th,cornerDisplacement:amount,oldVolume:Math.abs(ori),newVolume:Math.abs(vol),maxOutside:out,projectedAreaError:Math.abs(proj-f.area),manifold:true}};
  }
  let t=edited[fi],f=face(t),normal=f.n;
  if(dot(normal,source.n)<.85||f.area<.0011)return null;
  if(edgeOnly){const cap=vertex(t,[1/3,1/3,1/3]),o=add(cap.p,mul(normal,-1e-5));let th=Infinity;for(let k=0;k<edited.length;k++)if(k!==fi)th=Math.min(th,ray(o,mul(normal,-1),edited[k]));if(!Number.isFinite(th)||th<.008)return null;let depth=0;for(let v of unique)if(repl.has(key(v)))depth=Math.max(depth,Math.abs(dot(sub(repl.get(key(v)),v),normal)));if(depth>th*.38||depth<.0001)return null;return finalCheck(edited,depth,th,f,f.area,1);}
  // Irregular thin lamina flake: off-center, asymmetric narrow ring.

  const w=[.12+.42*r(5),.14+.35*r(6),.24+.25*r(7)],W=w.reduce((a,b)=>a+b,0),C=w.map(x=>x/W),cv=vertex(t,C),I=[],J=[];
  for(let i=0;i<3;i++){let U=[0,0,0];U[i]=1;let V=[0,0,0];V[i]=V[(i+1)%3]=.5;I.push(vertex(t,lerp(C,U,.18+.41*r(11+i))));J.push(vertex(t,lerp(C,V,.18+.44*r(17+i))))}
  let ring=[];for(let i=0;i<3;i++)ring.push(I[i],J[i]);
  let th=Infinity;for(let v of [...ring,cv]){let o=add(v.p,mul(normal,-1e-5)),d=mul(normal,-1);for(let k=0;k<edited.length;k++)if(k!==fi)th=Math.min(th,ray(o,d,edited[k]));}
  if(!Number.isFinite(th)||th<.008)return null;
  let depth=Math.min(.009,th*.32,Math.sqrt(f.area)*(.022+.072*r(20)));if(depth<.0018)return null;
  const lower=ring.map((v,i)=>({p:add(lerp(cv.p,v.p,.74+.13*r(30+i)),mul(normal,-depth*(.68+.30*r(40+i)))),uv:lerp(cv.uv,v.uv,.74+.13*r(30+i)),n:normal}));
  const mid={p:add(cv.p,mul(normal,-depth*(.84+.12*r(55)))),uv:cv.uv,n:normal},newf=[];
  function push(a,b,c){let z=flat([a,b,c]);if(!z)return false;newf.push(z);return true}
  for(let i=0;i<3;i++){let j=(i+1)%3;push(t[i],t[j],J[i]);push(t[i],J[i],I[i]);push(t[j],I[j],J[i]);}
  for(let i=0;i<6;i++){let j=(i+1)%6;push(ring[i],ring[j],lower[j]);push(ring[i],lower[j],lower[i]);push(lower[i],lower[j],mid);}
  if(newf.length!==27)return null;
  // No face inversion/projected overlap in the carved cap; exact original rim.
  let proj=0;
  for(let a of newf){let A=a[0].p,B=a[1].p,C=a[2].p,v=dot(cross(sub(B,A),sub(C,A)),normal)/2;if(v<1e-10)return null;proj+=v}
  if(Math.abs(proj-f.area)>Math.max(1e-7,f.area*1e-5))return null;
  edited.splice(fi,1,...newf);
  return finalCheck(edited,depth,th,f,proj,27);
 }
 function weather(T,model,seed,high,raw=false){
  const parts=model.parts,baseGeometry=model.geometry,centerModel=model.bounds.lo.map((v,i)=>(v+model.bounds.hi[i])/2),gout={},records=[],unchangedMaterials=[],protectedStats={triangles:0,parts:0},memory={raw:0,indexed:0,triangles:0,vertices:0};
  for(let [m,g] of Object.entries(baseGeometry)){
   const pp=parts.map((p,i)=>[p,i]).filter(([p])=>p.m===m).sort((a,b)=>a[0].start-b[0].start);
   if(!/^roof/.test(m)){gout[m]=g;for(let [p] of pp){protectedStats.triangles+=p.count;protectedStats.parts++}continue}
   let a=g.attributes.position.array,n=g.attributes.normal.array,u=g.attributes.uv.array,idx=g.index?.array??new Uint32Array(Array.from({length:g.attributes.position.count},(_,i)=>i));
   const all=[],normalPart=[];
   for(let [p,i] of pp){
    let trs=[];for(let j=p.start;j<p.start+p.count;j++){let t=[];for(let k=0;k<3;k++){let z=idx[j*3+k];t.push({p:[a[z*3],a[z*3+1],a[z*3+2]],uv:[u[z*2],u[z*2+1]],n:[n[z*3],n[z*3+1],n[z*3+2]]})}trs.push(t)}
    let weathered=weatherPart(trs,p,seed,i,high,centerModel),start=all.length;if(weathered){all.push(...weathered.tri);records.push({...weathered.record,m,kind:p.kind,partIndex:i});}else {all.push(...trs);protectedStats.triangles+=p.count;protectedStats.parts++}
    normalPart.push([p,start,all.length-start]); 
   }
   if(!records.some(r=>r.m===m)){gout[m]=g;unchangedMaterials.push(m);continue}
   let pos=[],nor=[],uv=[],ii=[],map=new Map();for(let t of all)for(let v of t){let tuple=[...v.p,...v.n,...v.uv].map(Math.fround),k=tuple.join(','),vindex=raw?undefined:map.get(k);if(vindex===undefined){vindex=pos.length/3;if(!raw)map.set(k,vindex);pos.push(...tuple.slice(0,3));nor.push(...tuple.slice(3,6));uv.push(...tuple.slice(6))}ii.push(vindex)}
   const z=new T.BufferGeometry();z.setAttribute('position',new T.Float32BufferAttribute(pos,3));z.setAttribute('normal',new T.Float32BufferAttribute(nor,3));z.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(!raw)z.setIndex(new T.BufferAttribute(pos.length/3<65536?new Uint16Array(ii):new Uint32Array(ii),1));z.computeBoundingBox();z.computeBoundingSphere();gout[m]=z;
   for(let [p,start,count] of normalPart){p.start=start;p.count=count}
   memory.raw+=all.length*3*32;memory.indexed+=pos.length/3*32+(z.index?.array.byteLength??0);memory.triangles+=all.length;memory.vertices+=pos.length/3;
  }
  model.geometry=gout;model.stats.triangles=Object.values(gout).reduce((a,g)=>a+(g.index?.count??g.attributes.position.count)/3,0);model.stats.indexedBytes=Object.values(gout).reduce((a,g)=>a+Object.values(g.attributes).reduce((s,x)=>s+x.array.byteLength,0)+(g.index?.array.byteLength??0),0);model.contract=METAArchitectureContract.validate(model);model.roofWeather={records,protectedStats,unchangedMaterials,memory,count:records.length,maxDepth:Math.max(0,...records.map(x=>x.depth)),maxOutside:Math.max(0,...records.map(x=>x.maxOutside)),raw};
  return model
 }
 return {weather,weatherPart};
})();
if(typeof module!=='undefined')module.exports=RROOF;
