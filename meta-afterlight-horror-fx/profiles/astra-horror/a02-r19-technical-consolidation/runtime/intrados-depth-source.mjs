// A02 C10 source-only longitudinal joints between the two axial facing courses in the existing
// structural voussoir throat. All original edge/end/cap samples retained, no new overlapping mesh.
export function installIntradosDepthSource(T,root,{enabled=true}={}){
 const selected=[],receipt={source:'C10 real inner stone face, two near bays only',wedgeMeshes:0,sourceTriangles:0,resultTriangles:0,newVertices:0,cutRecords:[]};
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),point=(g,i)=>V().fromBufferAttribute(g.attributes.position,i);
 for(const [b,span,spring] of [[1,7.05,4.52],[2,6.23,4.34]]){
  const group=root.getObjectByName('open stone arcade bay '+b);if(!group)throw Error('Missing exact arcade group');group.updateWorldMatrix(true,true);
  const wedges=group.children.filter(o=>o.name==='closed tapered structural voussoir');if(wedges.length!==(b===1?23:19))throw Error('Actual donor wedge family changed');
  const plannedRadius=(span-1.39)*.5;let order=0;
  for(const o of wedges){const ordinal=order++,src=o.geometry,attrs=src.attributes,orig=attrs.position.count,faces=src.index?.array??Array.from({length:orig},(_,i)=>i);
   const mid=(ordinal+.5)*Math.PI/wedges.length,rr=p=>Math.hypot(p.x,p.y-spring),theta=p=>{let a=Math.atan2(p.y-spring,p.x);while(a-mid>Math.PI)a-=2*Math.PI;while(a-mid< -Math.PI)a+=2*Math.PI;return a;},main=[];
   for(let k=0;k<faces.length;k+=3){let ids=Array.from(faces.slice(k,k+3)),q=ids.map(i=>point(src,i)),d=q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).normalize(),c=q[0].clone().add(q[1]).add(q[2]).multiplyScalar(1/3),rad=V(c.x,c.y-spring,0).normalize();
    if(q.every(p=>Math.abs(rr(p)-(plannedRadius-.019))<.002)&&Math.min(...q.map(p=>p.z))<.002&&Math.max(...q.map(p=>p.z))>.988&&d.dot(rad)<-.96)main.push({k,ids,q});
   }
   if(main.length!==10)throw Error('Unexpected original intrados face layout '+b+'/'+ordinal+': '+main.length);
   const t0=Math.min(...main.flatMap(x=>x.q.map(theta))),t1=Math.max(...main.flatMap(x=>x.q.map(theta))),isMain=new Set(main.map(x=>x.k)),j=.491+.012*Math.sin(ordinal*1.831+b)+.006*Math.cos(ordinal*.82-b),half=.013+.004*Math.sin(ordinal*2.17+b*3),depth=.0112+.0038*(.5+.5*Math.sin(ordinal*1.11+b*.67)),levels=[j-half,j-half*.32,j+half*.32,j+half];
   const arrays={};for(const [k,a]of Object.entries(attrs))arrays[k]=Array.from(a.array);const ix=[],moved=new Map();let modified=0,newPoints=0,splitFaces=0;
   const key=p=>p.toArray().map(x=>+x.toFixed(9)).join(',');function intersect(a,b,z){if(key(a.p)>key(b.p))[a,b]=[b,a];let w=(z-a.p.z)/(b.p.z-a.p.z);return{p:V(a.p.x+(b.p.x-a.p.x)*w,a.p.y+(b.p.y-a.p.y)*w,z),weights:a.weights.map((x,i)=>x+(b.weights[i]-x)*w),orig:null};}
   function clip(poly,z,positive){if(!poly.length)return poly;const eps=1e-10,out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],s=(a.p.z-z)*(positive?1:-1),t=(b.p.z-z)*(positive?1:-1);if(s>=-eps)out.push(a);if((s>eps&&t< -eps)||(s< -eps&&t>eps))out.push(intersect(a,b,z));}return out.filter((a,i)=>!i||a.p.distanceToSquared(out[i-1].p)>1e-18);}
   const groove=z=>{const a=Math.abs(z-j)/half;return a>1-1e-7?0:a<=.32001?1:(1-a)/.68;};
   function shifted(q,active){let p=q.p.clone(),t=theta(p),end=Math.min(t-t0,t1-t),fade=end<.000015?0:Math.min(1,end/(.12*(t1-t0)));let d=active?depth*fade*groove(p.z):0;
    if(d>1e-8){let radial=V(p.x,p.y-spring,0).normalize();p.addScaledVector(radial,d);modified++;moved.set(key(q.p),{prior:q.p.toArray(),next:p.toArray(),distance:d});}return {p,d,q};}
   function write(q,ids,n=null){if(q.q.orig!==null&&q.d===0&&!n)return q.q.orig;const i=arrays.position.length/3;newPoints++;for(const [k,a]of Object.entries(attrs)){if(k==='position'){arrays[k].push(...q.p.toArray());continue;}if(k==='legacyRest'&&q.d>0){arrays[k].push(...q.p.clone().applyMatrix4(o.matrixWorld).toArray());continue;}
     if(k==='normal'&&n){arrays[k].push(...n.toArray());continue;}for(let a0=0;a0<a.itemSize;a0++){let val=0;for(let m=0;m<3;m++)val+=q.q.weights[m]*a.array[ids[m]*a.itemSize+a0];arrays[k].push(val);}
    }return i;}
   // Every non-main triangle remains EXACTLY the original index triplet. In particular the
   // weather-exposed outer face is not retessellated (an earlier doing-so changed two drip normals).
   for(let k=0;k<faces.length;k+=3)if(!isMain.has(k))ix.push(...Array.from(faces.slice(k,k+3)));
   const station=Array.from(new Map(main.flatMap(f=>f.q).map(p=>[theta(p).toFixed(8),theta(p)])).values()).sort((a,b)=>a-b);
   if(station.length!==6)throw Error('six actual arc stations required '+station.length);
   const zmax=.99;
   for(let fi=0;fi<5;fi++){
    const f0=station[fi],f1=station[fi+1],qMain=main.filter(t=>Math.abs(Math.min(...t.q.map(theta))-f0)<1e-7&&Math.abs(Math.max(...t.q.map(theta))-f1)<1e-7);
    if(qMain.length!==2)throw Error('physical intrados facet differs');
    const srcN=qMain[0].q[1].clone().sub(qMain[0].q[0]).cross(qMain[0].q[2].clone().sub(qMain[0].q[0])).normalize();
    const all=qMain.flatMap(t=>t.q),get=(theta0,z)=>all.find(p=>Math.abs(theta(p)-theta0)<1e-7&&Math.abs(p.z-z)<1e-6)?.clone();let A0=get(f0,0),A1=get(f0,zmax),B0=get(f1,0),B1=get(f1,zmax);
    if(!A0||!A1||!B0||!B1)throw Error('Missing true quad corner');
    const at=(a,b,z)=>a.clone().lerp(b,z/zmax),zs=[0,...levels,zmax];
    function sample(p,active){let best=null;for(let t of qMain){let w=T.Triangle.getBarycoord(p,...t.q,V()),m=Math.min(w.x,w.y,w.z);if(!best||m>best.minimum)best={t,w,minimum:m};}
     if(best.minimum<-.000003)throw Error('Point outside original intrados triangle '+best.minimum);let ii=best.w.toArray().findIndex(v=>v>1-1e-8),base={p,weights:best.w.toArray(),orig:ii<0?null:best.t.ids[ii]};
     return {...shifted(base,active),ids:best.t.ids};}
    const A=zs.map(z=>sample(at(A0,A1,z),true)),B=zs.map(z=>sample(at(B0,B1,z),true));
    const emit=(a0,b0,c0)=>{let x=[a0,b0,c0],n=b0.p.clone().sub(a0.p).cross(c0.p.clone().sub(a0.p));if(n.lengthSq()<1e-18)throw Error('Degenerate authored groove facet');if(n.dot(srcN)<0){x=[a0,c0,b0];n.negate();}const N=x.some(v=>v.d>0)?n.normalize():null;ix.push(...x.map(v=>write(v,v.ids,N)));};
    if(fi===0||fi===4){
     // One bounded notch with taper at its inner side; the physical angular end edge retains
     // the exact original two points, so adjacent radial/end/outer faces need no subdivisions.
     const E=fi===0?A:B,I=fi===0?B:A,U=fi===0?A0:B0,W=fi===0?A1:B1,V0=fi===0?B0:A0,V1=fi===0?B1:A1;
     const X=sample(at(U,W,j).lerp(at(V0,V1,j),.16),false);
     emit(E[0],I[0],I[1]);emit(E[0],I[1],X);emit(E[0],X,E.at(-1));emit(E.at(-1),X,I[4]);emit(E.at(-1),I[4],I.at(-1));
     for(let k=1;k<4;k++)emit(X,I[k],I[k+1]);
    }else for(let k=0;k<zs.length-1;k++){emit(A[k],B[k],B[k+1]);emit(A[k],B[k+1],A[k+1]);}
   }
   splitFaces=main.length;
   if(!moved.size)throw Error('No actual mortar cut');const dst=new T.BufferGeometry();for(const [k,a]of Object.entries(attrs))dst.setAttribute(k,new T.BufferAttribute(new a.array.constructor(arrays[k]),a.itemSize,a.normalized));dst.setIndex(ix);dst.computeBoundingBox();dst.computeBoundingSphere();
   const r={owner:group.name,ordinal,original:faces.length/3,triangles:ix.length/3,baseVertices:orig,newVertices:newPoints,splitFaces,unchangedSourceBinaryPrefix:true,main:main.length,anchorTheta:[t0,t1],centreZ:j,widthM:2*half,depthM:depth,moved:[...moved.values()],spring,nominalRadius:plannedRadius};
   receipt.wedgeMeshes++;receipt.sourceTriangles+=r.original;receipt.resultTriangles+=r.triangles;receipt.newVertices+=r.newVertices;receipt.cutRecords.push(r);selected.push({o,src,dst,r});if(enabled)o.geometry=dst;
  }
 }
 let on=!!enabled;return{chosen:selected,mode(v){on=!!v;for(let q of selected)q.o.geometry=on?q.dst:q.src;return on},probe(){return{...receipt,enabled:on}}};
}
