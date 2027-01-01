/* Original CPU portal vista adapter. Clips actual canonical connector triangles; no fake
   backdrop, image, or invented doorway. Hub/connector/iframe sources remain untouched. */
(function(g){
'use strict';
const START=1.8001,MAX_HALF=1.47,MAX_DEPTH=4;
function geometryVista(THREE,T,SEAM,port,from,source,{depth=MAX_DEPTH,half=MAX_HALF,lightBudget=1}={}){
 if(THREE.REVISION!=='160'||!source?.group||!port?.edge||!Number.isFinite(depth)||depth<2||depth>MAX_DEPTH||!Number.isFinite(half)||half<=0||half>MAX_HALF||!Number.isInteger(lightBudget)||lightBudget<0||lightBudget>1)throw Error('invalid vista budget/source');
 const e=port.edge;if(!T.equal(from,e.a)&&!T.equal(from,e.b))throw Error('not canonical endpoint');
 const finish=Math.min(START+depth,e.length-e.landing),root=new THREE.Group();root.name='Actual canonical portal vista '+e.type;
 if(finish-START<1.99)throw Error('actual interior depth unavailable');
 const H=SEAM.basisHub(THREE,port),C=SEAM.basisConnector(THREE,T,e,from),inv=C.clone().invert();
 root.matrixAutoUpdate=false;root.matrix.copy(H);root.matrixWorldNeedsUpdate=true;
 source.group.updateMatrixWorld(true);
 const clipPlanes=[[0,half,-1],[0,-half,1],[2,START,1],[2,finish,-1]];
 const batches=new Map(),owned=[],sourceLights=[],gateSet=new Set(source.gateMeshes||[]),seamSet=new Set(source.seam?.children?.map(q=>q.group)||[]);
 const stats={sourceTriangles:0,rejectedTriangles:0,wholeTriangles:0,clippedTriangles:0,outputTriangles:0,degenerateDropped:0,draws:0,bytes:0,lights:0,depth:finish-START,half,expandedWholeWords:0,nearGateTriangles:0,maxInterpolationError:0,sourceGeometryBytes:0};
 const V=()=>new THREE.Vector3(),nm=new THREE.Matrix3(),im=new THREE.Matrix4();
 const interpolate=(a,b,t)=>({p:a.p.map((n,j)=>n+(b.p[j]-n)*t),n:a.n.map((n,j)=>n+(b.n[j]-n)*t),uv:a.uv.map((n,j)=>n+(b.uv[j]-n)*t),extra:a.extra.map((n,j)=>n+(b.extra[j]-n)*t),w:a.w.map((n,j)=>n+(b.w[j]-n)*t)});
 function clipPolygon(poly,[axis,bound,s]){
  const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=s*(a.p[axis]-bound),db=s*(b.p[axis]-bound),insideA=da>=-1e-12,insideB=db>=-1e-12;
   if(insideA)out.push(a);if(insideA!==insideB){const t=da/(da-db),v=interpolate(a,b,t);v.p[axis]=bound;out.push(v);}
  }
  return out.filter((a,i)=>!i||Math.hypot(...a.p.map((x,j)=>x-out[i-1].p[j]))>1e-10).filter((a,i,all)=>i!==all.length-1||all.length<2||Math.hypot(...a.p.map((x,j)=>x-all[0].p[j]))>1e-10);
 }
 function appendTriangle(batch,vs,original,whole){
  const area=V().fromArray(vs[1].p).sub(V().fromArray(vs[0].p)).cross(V().fromArray(vs[2].p).sub(V().fromArray(vs[0].p))).lengthSq();
  if(area<1e-18){stats.degenerateDropped++;return;}
  for(const v of vs){
   // Existing triangle coordinates/normal/UV are linearly interpolated on the same triangle.
   let worst=0;for(const key of ['p','n','uv','extra'])for(let j=0;j<v[key].length;j++){const q=original.reduce((sum,a,i)=>sum+a[key][j]*v.w[i],0);worst=Math.max(worst,Math.abs(q-v[key][j]));}
   stats.maxInterpolationError=Math.max(stats.maxInterpolationError,worst);if(worst>1e-8)throw Error('clip left actual source triangle');
   const bits=[...v.p,...v.n,...v.uv,...v.extra].map(Math.fround),key=bits.join(',');let i=batch.seen.get(key);
   if(i===undefined){i=batch.p.length/3;batch.seen.set(key,i);batch.p.push(...bits.slice(0,3));batch.n.push(...bits.slice(3,6));batch.uv.push(...bits.slice(6,8));if(batch.moss){batch.color.push(...bits.slice(8,11));batch.mossPosition.push(...bits.slice(11,14));}}
   batch.idx.push(i);if(whole)stats.expandedWholeWords+=8+v.extra.length;
  }
  stats.outputTriangles++;
 }
 function process(mesh,transform){
  if(Array.isArray(mesh.material))throw Error('multi-material source unavailable for exact clipping');
  const geo=mesh.geometry,a=geo.attributes.position,n=geo.attributes.normal,u=geo.attributes.uv,cl=geo.attributes.color,mp=geo.attributes.mossPosition;
  const moss=geo.userData.metaSourceVertexMoss===true;
  if(!a||!n||(!moss&&!u)||moss&&(!mesh.material.vertexColors||!cl||!mp||cl.itemSize!==3||mp.itemSize!==3||cl.count!==a.count||mp.count!==a.count||Object.keys(mesh.material).some(k=>/map$/i.test(k)&&mesh.material[k]?.isTexture)))throw Error('actual source mesh lacks PBR attributes');
  if(!moss&&(mesh.material.vertexColors||cl||mp))throw Error('unregistered source vertex attributes');
  const batch=batches.get(mesh.material)??{material:mesh.material,p:[],n:[],uv:[],idx:[],seen:new Map(),moss,color:[],mossPosition:[]};if(batch.moss!==moss)throw Error('mixed source material attributes');batches.set(mesh.material,batch);
  const M=inv.clone().multiply(transform),N=nm.getNormalMatrix(M),idx=geo.index?.array,count=idx?.length??a.count;
  // Real closed near elevator gate spans ±.06m of landing threshold. Preserve its visible
  // front face; it is original blocking geometry, not a duplicate common sleeve.
  const isGate=gateSet.has(mesh),planes=isGate?[[0,half,-1],[0,-half,1],[2,START-.0602,1],[2,finish,-1]]:clipPlanes;
  for(let k=0;k<count;k+=3){
   stats.sourceTriangles++;const verts=[0,1,2].map(j=>{const q=idx?idx[k+j]:k+j;return {p:V().fromBufferAttribute(a,q).applyMatrix4(M).toArray(),n:V().fromBufferAttribute(n,q).applyNormalMatrix(N).toArray(),uv:u?[u.getX(q),u.getY(q)]:[0,0],extra:moss?[cl.getX(q),cl.getY(q),cl.getZ(q),mp.getX(q),mp.getY(q),mp.getZ(q)]:[],w:[j===0?1:0,j===1?1:0,j===2?1:0]};});
   let poly=verts,whole=true;for(const plane of planes){const [axis,bound,s]=plane;if(poly.every(v=>s*(v.p[axis]-bound)>=-1e-12))continue;whole=false;poly=clipPolygon(poly,plane);if(poly.length<3)break;}
   if(poly.length<3){stats.rejectedTriangles++;continue;}if(whole)stats.wholeTriangles++;else stats.clippedTriangles++;if(isGate&&poly.some(v=>v.p[2]<START))stats.nearGateTriangles++;
   for(let j=1;j<poly.length-1;j++)appendTriangle(batch,[poly[0],poly[j],poly[j+1]],verts,whole);
  }
 }
 function visit(o){if(!o.visible||seamSet.has(o))return;if(o.isMesh){if(o.isInstancedMesh){for(let j=0;j<o.count;j++){o.getMatrixAt(j,im);process(o,o.matrixWorld.clone().multiply(im));}}else process(o,o.matrixWorld);}
  if(o.isPointLight){const p=V().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv);if(Math.abs(p.x)<=half+.10&&p.z>=START&&p.z<=finish)sourceLights.push({p,source:o});}
  for(const child of o.children)visit(child);
 }
 visit(source.group);
 // CPU resident source buffers are bounded by active vista count, even though not rendered.
 const arrays=new Set();source.group.traverse(o=>{if(o.isMesh){for(const a of [...Object.values(o.geometry.attributes),o.geometry.index,o.isInstancedMesh?o.instanceMatrix:null])if(a?.array&&!arrays.has(a.array.buffer)){arrays.add(a.array.buffer);stats.sourceGeometryBytes+=a.array.buffer.byteLength;}}});
 for(const b of batches.values()){if(!b.idx.length)continue;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));if(b.moss){geo.setAttribute('color',new THREE.Float32BufferAttribute(b.color,3));geo.setAttribute('mossPosition',new THREE.Float32BufferAttribute(b.mossPosition,3));geo.userData.metaSourceVertexMoss=true;}geo.setIndex(b.p.length/3<=65535?new THREE.Uint16BufferAttribute(b.idx,1):new THREE.Uint32BufferAttribute(b.idx,1));geo.computeBoundingBox();geo.computeBoundingSphere();const mesh=new THREE.Mesh(geo,b.material);mesh.name='Actual clipped '+e.type+' material';mesh.receiveShadow=true;root.add(mesh);owned.push(geo);stats.draws++;stats.bytes+=geo.index.array.byteLength+Object.values(geo.attributes).reduce((s,a)=>s+a.array.byteLength,0);}
 // Only actual existing source lamp(s) within the clipped cell, no invented fill-light.
 sourceLights.sort((a,b)=>a.p.z-b.p.z);
 for(const {p,source:light} of sourceLights.slice(0,lightBudget)){const l=new THREE.PointLight(light.color.clone(),light.intensity,light.distance,light.decay);l.position.copy(p);l.castShadow=false;root.add(l);stats.lights++;}
 if(!stats.outputTriangles)throw Error('no actual connector triangles inside portal cell');
 return{root,stats,port,from,dispose(){root.removeFromParent();for(const geo of owned)geo.dispose();}};
}
// Select at most two real visible portal cells. The host supplies exact same canonical connector
// builder, endpoint material profile and initial dynamics as its actual connector navigation.
function createManager(THREE,T,SEAM,hub,mats,{buildConnector,depth=MAX_DEPTH,maxActive=2,lightBudget=1,hysteresis=.035}={}){
 if(!hub?.group||hub.ports?.length!==6||typeof buildConnector!=='function'||!Number.isInteger(maxActive)||maxActive<1||maxActive>2)throw Error('invalid vista manager');
 const active=new Map(),stats={builds:0,disposals:0,peak:0,peakSourceBytes:0,peakPreviewBytes:0,maxBuildMs:0};let disposed=false;
 function update(camera){
  if(disposed)throw Error('vista manager disposed');const pos=camera.position,dir=camera.getWorldDirection(new THREE.Vector3()),fov=(camera.fov||70)*Math.PI/180,aspect=camera.aspect||1;
  // Camera cone conservatively uses larger horizontal/vertical field with a small angular margin.
  const halfAngle=Math.max(fov/2,Math.atan(Math.tan(fov/2)*aspect))+.10,cos=Math.cos(Math.min(1.5,halfAngle)),rank=[];
  for(const p of hub.ports){const center=new THREE.Vector3(p.x,1.45,p.z),delta=center.sub(pos),dist=Math.max(.1,delta.length()),dot=delta.multiplyScalar(1/dist).dot(dir),N=p.side==='x'?Math.sign(p.x)*dir.x:Math.sign(p.z)*dir.z;
   // Select only portals facing away from room center, actually inside view cone.
   if(dot<cos||N<-.10)continue;rank.push({p,score:dot*2+.10/(1+dist)+(active.has(p.edge.id)?hysteresis:0)});
  }
  rank.sort((a,b)=>b.score-a.score||a.p.edge.id.localeCompare(b.p.edge.id));const wanted=new Set(rank.slice(0,maxActive).map(q=>q.p.edge.id));
  for(const [id,v] of active)if(!wanted.has(id)){v.vista.dispose();v.source.dispose();active.delete(id);stats.disposals++;}
  for(const q of rank.slice(0,maxActive)){if(active.has(q.p.edge.id))continue;let source=null,vista=null;const started=performance.now();try{source=buildConnector(q.p.edge,q.p.edge.from,mats);vista=geometryVista(THREE,T,SEAM,q.p,q.p.edge.from,source,{depth,lightBudget});hub.group.add(vista.root);active.set(q.p.edge.id,{source,vista});stats.builds++;stats.peak=Math.max(stats.peak,active.size);stats.maxBuildMs=Math.max(stats.maxBuildMs,performance.now()-started);stats.peakSourceBytes=Math.max(stats.peakSourceBytes,[...active.values()].reduce((sum,v)=>sum+v.vista.stats.sourceGeometryBytes,0));stats.peakPreviewBytes=Math.max(stats.peakPreviewBytes,[...active.values()].reduce((sum,v)=>sum+v.vista.stats.bytes,0));}catch(error){vista?.dispose();source?.dispose?.();throw error;}}
  return Array.from(active.values(),q=>q.vista);
 }
 return{active,stats,update,dispose(){if(disposed)return;for(const v of active.values()){v.vista.dispose();v.source.dispose();stats.disposals++;}active.clear();disposed=true;}};
}
const api={START,MAX_HALF,MAX_DEPTH,geometryVista,createManager};if(typeof module!=='undefined')module.exports=api;else g.META_PORTAL_VISTA_R3=api;
})(typeof globalThis!=='undefined'?globalThis:this);

