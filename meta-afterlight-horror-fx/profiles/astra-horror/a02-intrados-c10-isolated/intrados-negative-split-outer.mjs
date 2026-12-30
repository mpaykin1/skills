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
   for(let k=0;k<faces.length;k+=3){const ids=Array.from(faces.slice(k,k+3)),poly=ids.map((i,j)=>({p:point(src,i),weights:[0,1,2].map(z=>+(z===j)),orig:i}));
    if(!levels.some(z=>Math.min(...poly.map(q=>q.p.z))<z&&Math.max(...poly.map(q=>q.p.z))>z)){ix.push(...ids);continue;}splitFaces++;
    for(let i=-1;i<levels.length;i++){let s=poly;if(i>=0)s=clip(s,levels[i],true);if(i+1<levels.length)s=clip(s,levels[i+1],false);if(s.length<3)continue;
     let q=s.map(p=>shifted(p,isMain.has(k)));for(let m=1;m<q.length-1;m++){const tri=[q[0],q[m],q[m+1]],n=tri[1].p.clone().sub(tri[0].p).cross(tri[2].p.clone().sub(tri[0].p));if(n.lengthSq()<1e-18)continue;
      const geomNormal=isMain.has(k)&&tri.some(v=>v.d>0)?n.normalize():null;ix.push(...tri.map(x=>write(x,ids,geomNormal)));}
    }
   }
   if(!moved.size)throw Error('No actual mortar cut');const dst=new T.BufferGeometry();for(const [k,a]of Object.entries(attrs))dst.setAttribute(k,new T.BufferAttribute(new a.array.constructor(arrays[k]),a.itemSize,a.normalized));dst.setIndex(ix);dst.computeBoundingBox();dst.computeBoundingSphere();
   const r={owner:group.name,ordinal,original:faces.length/3,triangles:ix.length/3,baseVertices:orig,newVertices:newPoints,splitFaces,unchangedSourceBinaryPrefix:true,main:main.length,anchorTheta:[t0,t1],centreZ:j,widthM:2*half,depthM:depth,moved:[...moved.values()],spring,nominalRadius:plannedRadius};
   receipt.wedgeMeshes++;receipt.sourceTriangles+=r.original;receipt.resultTriangles+=r.triangles;receipt.newVertices+=r.newVertices;receipt.cutRecords.push(r);selected.push({o,src,dst,r});if(enabled)o.geometry=dst;
  }
 }
 let on=!!enabled;return{chosen:selected,mode(v){on=!!v;for(let q of selected)q.o.geometry=on?q.dst:q.src;return on},probe(){return{...receipt,enabled:on}}};
}
