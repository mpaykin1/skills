// Original independent M13 local material chart orientation, source-only.
const NAMES=new Set(['curved worn timber bench seat','raked cracked seat back','individual chamfered backrest strip']);
const vis=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
const f=Math.fround;
const bits=new Float32Array(1),words=new Uint32Array(bits.buffer),hex=x=>{bits[0]=x;return words[0].toString(16);};
function pointKey(p,uv,i){return [p.getX(i),p.getY(i),p.getZ(i),uv.getX(i),uv.getY(i)].map(hex).join(':');}
function triangleKey(g,a,b,c){const p=g.attributes.sourceMetres,u=g.attributes.uv;return [a,b,c].map(i=>pointKey(p,u,i)).join('|');}
const ith=(g,k)=>g.index?g.index.getX(k):k;
const count=g=>g.index?.count??g.attributes.position.count;
function grainAxis(T,p,u,idx){
 const [a,b,c]=idx,e1=new T.Vector3().fromBufferAttribute(p,b).sub(new T.Vector3().fromBufferAttribute(p,a)),e2=new T.Vector3().fromBufferAttribute(p,c).sub(new T.Vector3().fromBufferAttribute(p,a)),du1=u[1][0]-u[0][0],dv1=u[1][1]-u[0][1],du2=u[2][0]-u[0][0],dv2=u[2][1]-u[0][1],det=du1*dv2-du2*dv1,area=e1.clone().cross(e2).length()/2;
 if(Math.abs(det)<1e-12||area<1e-10)return null;
 const axis=e2.clone().multiplyScalar(du1).addScaledVector(e1,-du2).divideScalar(det).normalize(),scaleU=e1.clone().multiplyScalar(dv2).addScaledVector(e2,-dv1).divideScalar(det).length(),scaleV=e2.clone().multiplyScalar(du1).addScaledVector(e1,-du2).divideScalar(det).length();
 return {alignment:Math.abs(axis.z),area,det,scale:[scaleU,scaleV],axis:axis.toArray()};
}
const attrHash=g=>{let h=2166136261;for(const k of ['position','normal','uv','sourceMetres']){let a=g.attributes[k];if(!a)continue;for(const v of new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength))h=Math.imul(h^v,16777619);}return h>>>0;};
export function collectLongitudinalCharts(T,tram,group,M){
 tram.updateMatrixWorld(true);const inv=tram.matrixWorld.clone().invert(),maps={seat:new Map(),wood:new Map()},records=[],picked=[],zAxis=new T.Vector3(0,0,1);
 group.traverse(o=>{
  if(!o.isMesh||!vis(o)||!NAMES.has(o.name))return;
  const role=o.material===M.seat?'seat':o.material===M.wood?'wood':null;if(!role)throw Error('unexpected original timber identity');
  const g=o.geometry,p=g.attributes.sourceMetres,u=g.attributes.uv,n=g.attributes.normal;
  if(!p||!u||!n||g.type!=='ExtrudeGeometry'||!(g.parameters?.options?.depth>=.50))throw Error('unexpected original longitudinal source shape');
  const m=inv.clone().multiply(o.matrixWorld),nm=new T.Matrix3().getNormalMatrix(m),axis=zAxis.clone().transformDirection(m);
  if(Math.abs(axis.z)<.99999)throw Error('source long axis mismatch');
  let selected=0,aligned=0,other=0,minBefore=Infinity,maxBefore=0,minAfter=Infinity,areaTotal=0,weightedBefore=0,weightedAfter=0;
  for(let j=0;j<count(g);j+=3){
   const idx=[ith(g,j),ith(g,j+1),ith(g,j+2)],normals=idx.map(i=>new T.Vector3().fromBufferAttribute(n,i).applyMatrix3(nm).normalize()),oldUV=idx.map(i=>[u.getX(i),u.getY(i)]),xDom=normals.every(q=>Math.abs(q.x)>=Math.abs(q.y)&&Math.abs(q.x)>=Math.abs(q.z)&&Math.abs(q.z)<=.10);
   const yDom=normals.every(q=>Math.abs(q.y)>Math.abs(q.x)&&Math.abs(q.y)>=Math.abs(q.z)&&Math.abs(q.z)<=.1);
   if(!xDom){if(yDom)aligned++;else other++;continue;}
   if(!idx.every((i,k)=>Object.is(oldUV[k][0],f(p.getZ(i)/1.42))&&Object.is(oldUV[k][1],f(p.getY(i)/1.42))))throw Error('actual original source UV mismatch');
   const newUV=oldUV.map(([a,b])=>[f(-b),f(a)]),a=grainAxis(T,p,oldUV,idx),b=grainAxis(T,p,newUV,idx);
   if(!a||!b){other++;continue;}
   if(!(b.alignment>.98&&a.alignment<.10)||Math.abs(a.det-b.det)>1e-12||Math.abs(a.scale[0]-b.scale[1])>1e-8||Math.abs(a.scale[1]-b.scale[0])>1e-8)throw Error('metric grain correction not physically verified');
   const key=triangleKey(g,...idx);if(maps[role].has(key))throw Error('nonunique exact timber triangle signature');
   const points=idx.map(i=>new T.Vector3().fromBufferAttribute(p,i)),center=points[0].clone().add(points[1]).add(points[2]).multiplyScalar(1/3),normal=points[1].clone().sub(points[0]).cross(points[2].clone().sub(points[0])).normalize();
   // Use actual original transformed vertex normal orientation, not winding inference.
   if(normal.dot(normals[0])<0)normal.negate();
   maps[role].set(key,{newUV,key,part:o.name,role,face:j/3,center:center.toArray(),normal:normal.toArray(),area:a.area,before:a.alignment,after:b.alignment});
   selected++;minBefore=Math.min(minBefore,a.alignment);maxBefore=Math.max(maxBefore,a.alignment);minAfter=Math.min(minAfter,b.alignment);areaTotal+=a.area;weightedBefore+=a.area*a.alignment;weightedAfter+=b.area*b.alignment;
   if(normal.x*center.x<0&&center.y>.65)picked.push({role,key,part:o.name,face:j/3,center:center.toArray(),normal:normal.toArray(),area:a.area});
  }
  if(!selected)throw Error('no actual longitudinal chart for '+o.name);
  records.push({name:o.name,role,sourceHash:attrHash(g),depth:g.parameters.options.depth,sourceTriangles:count(g)/3,selected,alreadyAlignedFaces:aligned,otherFacesUnchanged:other,minBefore,maxBefore,minAfter,areaTotal,weightedBefore,weightedAfter});
 });
 if(!records.length||!maps.seat.size||!maps.wood.size)throw Error('no actual timber source');
 // Stable physical order: greatest actual triangle area, then original traversed index.
 picked.sort((a,b)=>b.area-a.area);
 return {maps,records,picked};
}
// Modify only actual corner UVs; preserve every source geometric corner attribute exactly.
// Duplicate only a vertex shared by changed/unchanged or differently charted corners.
export function patchLongitudinalBatch(T,g,changes){
 const n=g.attributes.position.count,uv=g.attributes.uv,keys=Object.keys(g.attributes).sort(),seen=new Map(),dups=[],index=g.index?new Uint32Array(g.index.array):null,out=g.clone();
 const perVertex=new Map(),desired=new Map();
 for(let k=0;k<count(g);k++){
  const i=ith(g,k),v=changes.get(k)??[uv.getX(i),uv.getY(i)],code=v.map(hex).join(':');if(!perVertex.has(i))perVertex.set(i,new Map());const m=perVertex.get(i);if(!m.has(code))m.set(code,{v,ks:[]});m.get(code).ks.push(k);
 }
 for(const [i,m]of perVertex){
  const orig=[uv.getX(i),uv.getY(i)].map(hex).join(':'),keep=m.has(orig)?orig:m.keys().next().value;
  for(const [code,row]of m){
   if(code===keep){desired.set(i,row.v);continue;}
   if(!index)throw Error('nonindexed geometry corner alias');
   const to=n+dups.length;dups.push({from:i,to,uv:row.v});for(const k of row.ks)index[k]=to;
  }
 }
 for(const key of keys){
  const a=g.attributes[key];if(a.isInterleavedBufferAttribute)throw Error('unexpected exact batch interleaved attribute');
  const outarr=new a.array.constructor((n+dups.length)*a.itemSize);outarr.set(a.array);
  for(const q of dups)outarr.set(a.array.subarray(q.from*a.itemSize,(q.from+1)*a.itemSize),q.to*a.itemSize);
  if(key==='uv'){for(const [i,v]of desired)outarr.set(v,i*2);for(const q of dups)outarr.set(q.uv,q.to*2);}
  out.setAttribute(key,new T.BufferAttribute(outarr,a.itemSize,a.normalized));
 }
 if(index){const A=n+dups.length<65536?Uint16Array:Uint32Array;out.setIndex(new T.BufferAttribute(new A(index),1));}
 if(count(out)!==count(g))throw Error('triangle count mismatch');
 let verified=0,protectedUV=0,changedUV=0;
 for(let k=0;k<count(g);k++){
  const a=ith(g,k),b=ith(out,k);
  for(const key of keys){const src=g.attributes[key],dst=out.attributes[key];for(let d=0;d<src.itemSize;d++){
   const expected=key==='uv'&&changes.has(k)?changes.get(k)[d]:src.array[a*src.itemSize+d];
   if(!Object.is(expected,dst.array[b*dst.itemSize+d]))throw Error('protected exact old corner change '+key);
   if(key!=='uv')verified++;
  }}
  if(changes.has(k))changedUV++;else protectedUV++;
 }
 return{off:g,on:out,receipt:{oldVertices:n,newVertices:n+dups.length,uvSeamDuplicates:dups.length,triangles:count(g)/3,verifiedNonUVScalars:verified,protectedUVCorners:protectedUV,changedUVCorners:changedUV}};
}
export function prepareActualBatches(T,group,M,source){
 const swaps=[],seen={seat:new Set(),wood:new Set()},meshBefore=[];
 group.traverse(o=>{
  if(!o.isMesh||!vis(o))return;meshBefore.push(o);const role=o.material===M.seat?'seat':o.material===M.wood?'wood':null;if(!role)return;
  const g=o.geometry;if(!g.attributes.sourceMetres||!g.attributes.uv)return;const edits=new Map(),faces=[];
  for(let k=0;k<count(g);k+=3){
   const id=triangleKey(g,ith(g,k),ith(g,k+1),ith(g,k+2)),q=source.maps[role].get(id);if(!q)continue;
   if(seen[role].has(id))throw Error('source triangle duplicated in actual batch');seen[role].add(id);
   for(let i=0;i<3;i++)edits.set(k+i,q.newUV[i]);faces.push({id,face:k/3});
  }
  if(edits.size){const x=patchLongitudinalBatch(T,g,edits);swaps.push({o,role,...x,faces});}
 });
 for(const role of ['seat','wood'])if(seen[role].size!==source.maps[role].size)throw Error('actual original batch source key coverage mismatch '+role+' '+seen[role].size+'/'+source.maps[role].size);
 let enabled=false;return {group,swaps,set(v){enabled=!!v;for(const q of swaps)q.o.geometry=enabled?q.on:q.off;return enabled},probe(){return{enabled,currentCorrect:swaps.every(q=>q.o.geometry===(enabled?q.on:q.off)),meshCount:meshBefore.length,roles:swaps.map(q=>({role:q.role,name:q.o.name,...q.receipt,selectedTriangles:q.faces.length})),selected:{seat:seen.seat.size,wood:seen.wood.size}}}};
}
