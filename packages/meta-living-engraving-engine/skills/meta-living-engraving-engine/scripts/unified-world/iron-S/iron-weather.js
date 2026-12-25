/* Original forged iron pitting and recessed raised boss on actual closed iron and brass parts.
 * No decorative overlay: selected corners move inward; selected top cap triangle
 * is rebuilt with a closed irregular recessed ring and actual quarry face facets. */
const SIRON=(()=>{
 const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),norm=a=>mul(a,1/Math.max(1e-15,len(a))),lerp=(a,b,t)=>add(mul(a,1-t),mul(b,t)),key=a=>a.map(Math.fround).join(',');
 function hash(a,b,c){let x=(Math.imul(a,374761393)+Math.imul(b,668265263)+Math.imul(c,2246822519))>>>0;x=Math.imul(x^(x>>>13),1274126177)>>>0;return ((x^(x>>>16))>>>0)/4294967295}
 const allowed=p=>(['grates','frame','ornament'].includes(p.kind)&&['iron','brass'].includes(p.m));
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
  if(!allowed(p)||r(0)>(high?.77:.62))return null;
  let pts=new Map();for(let t of trs)for(let v of t)pts.set(key(v.p),v.p);let unique=[...pts.values()],center=unique.reduce((a,b)=>add(a,mul(b,1/unique.length)),[0,0,0]);
  // Exact supporting planes of the actual original bevelled metal prism; no envelope penetration.
  let P=planes(trs,center);if(P.some(([n,d])=>unique.some(v=>dot(n,v)-d>2e-6))){P=[];for(let i=0;i<unique.length;i++)for(let j=i+1;j<unique.length;j++)for(let k=j+1;k<unique.length;k++){let N=cross(sub(unique[j],unique[i]),sub(unique[k],unique[i]));if(len(N)<1e-9)continue;N=norm(N);if(dot(N,sub(unique[i],center))<0)N=mul(N,-1);let d=dot(N,unique[i]);if(unique.every(v=>dot(N,v)-d<2e-6))P.push([N,d])}}
  if(P.length<4)return null;const ori=volume(trs,center);if(Math.abs(ori)<1e-10)return null;
  let ext=sub(center,centerModel);ext[1]=0;let E=norm(ext);let cand=trs.map((t,i)=>({i,...face(t)})).filter(a=>a.area>.000045&&Math.abs(a.n[1])<.55&&dot(a.n,E)>.12).sort((a,b)=>b.area-a.area);if(!cand.length)return null;
  let top=cand.filter(a=>a.area>=cand[0].area*.60),source=top[Math.floor(r(1)*top.length)%top.length],fi=source.i;
  const pattern=(p.kind==='frame'||p.m==='brass')&&r(4)>.38?'forged-boss':r(4)<.25?'hammer-facet':'corrosion-pit';
  // Only shallow shared-vertex inward chip; intact shaft and endpoints, no bars bent through walls.
  const corner=trs[fi][Math.floor(r(2)*3)].p,amount=Math.min(.0035,len(sub(corner,center))*(.012+.025*r(3))),moved=add(corner,mul(norm(sub(center,corner)),amount)),repl=new Map([[key(corner),moved]]);
  let edited=trs.map(t=>t.some(v=>repl.has(key(v.p)))?flat(t.map(v=>({...v,p:repl.get(key(v.p))??v.p}))):t);if(edited.some(x=>!x))return null;
  let t=edited[fi],f=face(t),normal=f.n;if(dot(normal,source.n)<.85||f.area<.000035)return null;
  const w=[.24+.14*r(5),.24+.14*r(6),.24+.14*r(7)],W=w.reduce((a,b)=>a+b,0),C=w.map(x=>x/W),cv=vertex(t,C);
  function finish(edited,depth,th,projectedError,replacementCount,radius){
    let out=0;for(let tr of edited)for(let v of tr)out=Math.max(out,inside(v.p,P));if(out>2e-5)return null;
    let vol=volume(edited,center);if(Math.sign(vol)!==Math.sign(ori)||Math.abs(vol)>=Math.abs(ori)||Math.abs(vol)<.82*Math.abs(ori))return null;
    const ed=new Map();for(let tr of edited)for(let j=0;j<3;j++){let a=key(tr[j].p),b=key(tr[(j+1)%3].p),k=a<b?a+'|'+b:b+'|'+a;ed.set(k,(ed.get(k)||0)+1)}if([...ed.values()].some(n=>n!==2))return null;
    return {tri:edited,record:{id,fi,sourceNormal:source.n,pattern,replacementCount,original:trs.length,weathered:edited.length,depth,thickness:th,radius,cornerDisplacement:amount,oldVolume:Math.abs(ori),newVolume:Math.abs(vol),maxOutside:out,projectedAreaError:projectedError,manifold:true}};
  }
  let radius=Infinity;for(let i=0;i<3;i++){let A=t[i].p,B=t[(i+1)%3].p;radius=Math.min(radius,len(cross(sub(cv.p,A),sub(B,A)))/len(sub(B,A)))}radius=Math.min(.012,radius*.78);if(radius<.0006)return null;
  let ring=[];for(let i=0;i<3;i++){let U=[0,0,0];U[i]=1;let V=[0,0,0];V[i]=V[(i+1)%3]=.5;for(let [j,d] of [[0,U],[1,V]]){let q=vertex(t,d),u=Math.min(.83,radius*(.75+.22*r(12+i*2+j))/len(sub(q.p,cv.p)));ring.push(vertex(t,lerp(C,d,u)))}}
  let th=Infinity;for(let v of [cv,...ring]){let o=add(v.p,mul(normal,-1e-5));for(let k=0;k<edited.length;k++)if(k!==fi)th=Math.min(th,ray(o,mul(normal,-1),edited[k]))}if(!Number.isFinite(th)||th<.004)return null;
  if(pattern==='hammer-facet'){let depth=Math.abs(dot(sub(moved,corner),normal));if(depth<.00004||depth>th*.3)return null;return finish(edited,depth,th,0,1,radius)}
  let depth=Math.min(.005,th*.26,radius*(.34+.35*r(20)));if(depth<.00035)return null;
  let lower=ring.map((v,i)=>({p:add(lerp(cv.p,v.p,.77+.12*r(30+i)),mul(normal,-depth*(.82+.14*r(40+i)))),uv:lerp(cv.uv,v.uv,.77+.12*r(30+i)),n:normal})),newf=[];
  function push(a,b,c){let z=flat([a,b,c]);if(!z)return false;newf.push(z);return true}
  for(let i=0;i<3;i++){let j=(i+1)%3;push(t[i],t[j],ring[i*2+1]);push(t[i],ring[i*2+1],ring[i*2]);push(t[j],ring[j*2],ring[i*2+1]);}
  let boss=pattern==='forged-boss'?lower.map((v,i)=>({p:add(lerp(cv.p,ring[i].p,.46),mul(normal,-depth*.13)),uv:lerp(cv.uv,ring[i].uv,.46),n:normal})):null;
  const mid={p:add(cv.p,mul(normal,-depth*(boss?.13:.92))),uv:cv.uv,n:normal};
  for(let i=0;i<6;i++){let j=(i+1)%6;push(ring[i],ring[j],lower[j]);push(ring[i],lower[j],lower[i]);if(boss){push(lower[i],lower[j],boss[j]);push(lower[i],boss[j],boss[i]);push(boss[i],boss[j],mid)}else push(lower[i],lower[j],mid)}
  const replacementCount=boss?39:27;if(newf.length!==replacementCount)return null;let proj=0;for(let a of newf){let A=a[0].p,B=a[1].p,D=a[2].p,v=dot(cross(sub(B,A),sub(D,A)),normal)/2;if(v<1e-11)return null;proj+=v}if(Math.abs(proj-f.area)>Math.max(1e-8,f.area*1e-5))return null;
  edited.splice(fi,1,...newf);return finish(edited,depth,th,Math.abs(proj-f.area),replacementCount,radius)
 }
 function weather(T,model,seed,high,raw=false){
  const parts=model.parts,baseGeometry=model.geometry,centerModel=model.bounds.lo.map((v,i)=>(v+model.bounds.hi[i])/2),gout={},records=[],unchangedMaterials=[],protectedStats={triangles:0,parts:0},memory={raw:0,indexed:0,triangles:0,vertices:0};
  for(let [m,g] of Object.entries(baseGeometry)){
   const pp=parts.map((p,i)=>[p,i]).filter(([p])=>p.m===m).sort((a,b)=>a[0].start-b[0].start);
   if(!['iron','brass'].includes(m)){gout[m]=g;for(let [p] of pp){protectedStats.triangles+=p.count;protectedStats.parts++}continue}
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
  model.geometry=gout;model.stats.triangles=Object.values(gout).reduce((a,g)=>a+(g.index?.count??g.attributes.position.count)/3,0);model.stats.indexedBytes=Object.values(gout).reduce((a,g)=>a+Object.values(g.attributes).reduce((s,x)=>s+x.array.byteLength,0)+(g.index?.array.byteLength??0),0);model.contract=METAArchitectureContract.validate(model);model.ironWeather={records,protectedStats,unchangedMaterials,memory,count:records.length,maxDepth:Math.max(0,...records.map(x=>x.depth)),maxOutside:Math.max(0,...records.map(x=>x.maxOutside)),raw};
  return model
 }
 return {weather,weatherPart};
})();
if(typeof module!=='undefined')module.exports=SIRON;
