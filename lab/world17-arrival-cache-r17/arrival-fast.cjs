/* Actual hub preview at real lift endpoints. Only source triangles; no synthetic facade, texture, physics or navigation change. */
(function(g){'use strict';
function endpointVista(THREE,T,S,e,tile,port,source){
 if(THREE.REVISION!=='160'||e.type!=='lift'||!source?.group||!port?.edge||port.edge.id!==e.id||(!T.equal(tile,e.a)&&!T.equal(tile,e.b)))throw Error('invalid actual endpoint source');
 const H=S.basisHub(THREE,port),inv=H.clone().invert(),C=S.basisConnector(THREE,T,e,tile),root=new THREE.Group();root.name='Canonical arrival interior';root.matrixAutoUpdate=false;root.matrix.copy(C);root.matrixWorldNeedsUpdate=true;
 const stats={sourceTriangles:0,wholeTriangles:0,clippedTriangles:0,discardedTriangles:0,outputTriangles:0,degenerateDropped:0,maxInterpolationError:0,draws:0,bytes:0,borrowedMaterials:0,ownedMaterials:0,lights:0,textureAdditions:0};
 const batches=new Map(),owned=[],copies=[],V=()=>new THREE.Vector3(),nm=new THREE.Matrix3();let maxZ=-Infinity;const W=[[1,0,0],[0,1,0],[0,0,1]];let transformCalls=0,vertexReferences=0,canonicalWords=0,cachedWords=0;
 const interp=(a,b,t)=>({p:a.p.map((x,i)=>x+(b.p[i]-x)*t),n:a.n.map((x,i)=>x+(b.n[i]-x)*t),uv:a.uv.map((x,i)=>x+(b.uv[i]-x)*t),w:a.w.map((x,i)=>x+(b.w[i]-x)*t)});
 function clip(poly){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ia=a.p[2]<=0,ib=b.p[2]<=0;if(ia)out.push(a);if(ia!==ib){let v=interp(a,b,a.p[2]/(a.p[2]-b.p[2]));v.p[2]=0;out.push(v)}}return out.filter((x,i,all)=>!i||Math.hypot(...x.p.map((a,j)=>a-all[i-1].p[j]))>1e-10).filter((x,i,all)=>i!==all.length-1||all.length<2||Math.hypot(...x.p.map((a,j)=>a-all[0].p[j]))>1e-10)}
 function add(batch,a,b,c,orig){const ax=b.p[0]-a.p[0],ay=b.p[1]-a.p[1],az=b.p[2]-a.p[2],bx=c.p[0]-a.p[0],by=c.p[1]-a.p[1],bz=c.p[2]-a.p[2],x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;if(x*x+y*y+z*z<1e-18){stats.degenerateDropped++;return}
  for(const v of [a,b,c]){maxZ=Math.max(maxZ,v.p[2]);if(v.p[2]>1e-9)throw Error('portal clipping leak');
   // Original cached vertices are exact transformed source values with one-hot provenance.
   // Only genuinely clipped vertices need arithmetic lineage validation; original values retain their exact source identity.
   if(!v.cache)for(const key of ['p','n','uv'])for(let j=0;j<v[key].length;j++){const n=orig.reduce((r,q,i)=>r+q[key][j]*v.w[i],0);stats.maxInterpolationError=Math.max(stats.maxInterpolationError,Math.abs(n-v[key][j]));}
   let words,key;if(v.cache&&v.cache.words){words=v.cache.words;key=v.cache.key;cachedWords++}else{words=[...v.p,...v.n,...v.uv].map(Math.fround);key=words.join(',');canonicalWords++;if(v.cache){v.cache.words=words;v.cache.key=key}}let i=batch.map.get(key);if(i===undefined){i=batch.p.length/3;batch.map.set(key,i);batch.p.push(...words.slice(0,3));batch.n.push(...words.slice(3,6));batch.uv.push(...words.slice(6,8))}batch.idx.push(i)
  }stats.outputTriangles++
 }
 function mesh(m){if(m.isInstancedMesh||Array.isArray(m.material))throw Error('unexpected hub mesh type');const geo=m.geometry,p=geo.attributes.position,n=geo.attributes.normal,uv=geo.attributes.uv;if(!p||!n||!uv)throw Error('source PBR attributes missing');
  const tr=inv.clone().multiply(m.matrixWorld),N=nm.getNormalMatrix(tr),idx=geo.index?.array,count=idx?.length??p.count,cache=new Array(p.count),vp=V(),vn=V();
  function vertex(q,j){vertexReferences++;let v=cache[q];if(v===undefined){v={p:vp.fromBufferAttribute(p,q).applyMatrix4(tr).toArray(),n:vn.fromBufferAttribute(n,q).applyNormalMatrix(N).toArray(),uv:[uv.getX(q),uv.getY(q)],words:null,key:null};cache[q]=v;transformCalls++}return {p:v.p,n:v.n,uv:v.uv,w:W[j],cache:v}}
  let batch=batches.get(m.material);if(!batch){batch={source:m.material,p:[],n:[],uv:[],idx:[],map:new Map(),shadow:m.receiveShadow,renderOrder:m.renderOrder};batches.set(m.material,batch)}
  for(let k=0;k<count;k+=3){stats.sourceTriangles++;let orig=[vertex(idx?idx[k]:k,0),vertex(idx?idx[k+1]:k+1,1),vertex(idx?idx[k+2]:k+2,2)];
   // The entry sleeve belongs to the active connector. Do not duplicate coplanar threshold geometry.
   if(orig.every(v=>v.p[2]>=-1e-10)){stats.discardedTriangles++;continue}let poly=orig;
   if(orig.every(v=>v.p[2]<=0))stats.wholeTriangles++;else{poly=clip(orig);stats.clippedTriangles++}
   if(poly.length<3){stats.discardedTriangles++;continue}for(let j=1;j<poly.length-1;j++)add(batch,poly[0],poly[j],poly[j+1],orig)
  }
 }
 function visit(o){if(!o.visible)return;if(o.isMesh)mesh(o);for(const child of o.children)visit(child)}
 try{
  source.group.updateMatrixWorld(true);visit(source.group);if(source.portal){source.portal.updateMatrixWorld(true);visit(source.portal)}
  const named=new Set(['Flush old iron floor inlay','Flush masonry facing','Flush aged iron facing','Amber lamp glass']);
  for(const b of batches.values()){if(!b.idx.length)continue;let mat=b.source;if(named.has(mat.name)){mat=mat.clone();copies.push(mat);stats.ownedMaterials++}else stats.borrowedMaterials++;
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));geo.setIndex(b.p.length/3<=65535?new THREE.Uint16BufferAttribute(b.idx,1):new THREE.Uint32BufferAttribute(b.idx,1));geo.computeBoundingBox();geo.computeBoundingSphere();const m=new THREE.Mesh(geo,mat);m.receiveShadow=b.shadow;m.renderOrder=b.renderOrder;root.add(m);owned.push(geo);
   stats.draws++;stats.bytes+=Object.values(geo.attributes).reduce((a,v)=>a+v.array.byteLength,0)+geo.index.array.byteLength;
  }
  // Actual nearest hub lamp, same color/intensity/range; one fixed local lamp per vista.
  const lamps=(source.lights||[]).map(l=>({l,p:V().setFromMatrixPosition(l.matrixWorld).applyMatrix4(inv)})).sort((a,b)=>a.p.lengthSq()-b.p.lengthSq());if(lamps.length){const {l,p}=lamps[0],q=new THREE.PointLight(l.color.clone(),l.intensity,l.distance,l.decay);q.position.copy(p);q.castShadow=false;root.add(q);stats.lights++;}
  if(stats.outputTriangles===0||stats.maxInterpolationError>1e-8||stats.outputTriangles>30000||stats.bytes>2000000)throw Error('arrival source preview budget or lineage');
  stats.maxPortalZ=maxZ;stats.transformCalls=transformCalls;stats.vertexReferences=vertexReferences;stats.canonicalWords=canonicalWords;stats.cachedWords=cachedWords;return {root,stats,tile,port,dispose(){root.removeFromParent();for(const x of owned)x.dispose();for(const x of copies)x.dispose()}};
 }catch(err){for(const x of owned)x.dispose();for(const x of copies)x.dispose();throw err}
}
function addArrivalVistas(THREE,T,S,e,base,seed,buildSource,{enabled=true}={}){
 const cells=[],t0=performance.now();let active=!!enabled,side=0;
 try{for(const tile of [e.a,e.b]){const port=T.hubPorts(tile,seed).find(p=>p.edge.id===e.id);if(!port)throw Error('actual hub port not found');const src=buildSource(tile,port);
  try{const v=endpointVista(THREE,T,S,e,tile,port,src);base.group.add(v.root);cells.push(v)}finally{src.dispose()}
 }}catch(err){for(const v of cells)v.dispose();throw err}
 const stats={cells:cells.map(v=>v.stats),draws:cells.reduce((n,v)=>n+v.stats.draws,0),triangles:cells.reduce((n,v)=>n+v.stats.outputTriangles,0),bytes:cells.reduce((n,v)=>n+v.stats.bytes,0),buildMs:performance.now()-t0,activeDrawBudget:cells.reduce((n,v)=>n+v.stats.draws,0),textureAdditions:0,portalFrustum:true};
 const pv=new THREE.Matrix4(),frustum=new THREE.Frustum(),half=S.params(e).half;
 const openings=[0,1].map(i=>{const y=i?e.rise:0,z=i?e.length:0;return new THREE.Box3(new THREE.Vector3(-half,y,z-(i?.002:.16)),new THREE.Vector3(half,y+2.58,z+(i?.16:.002)))});
 let want=[true,false];function setVisibility(){for(let i=0;i<cells.length;i++)cells[i].root.visible=active&&want[i]}
 setVisibility();
 return {arrivalVista:true,stats,cells,enabled:()=>active,setEnabled(v){active=!!v;setVisibility()},updateView(cam){cam.updateMatrixWorld();pv.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);frustum.setFromProjectionMatrix(pv);want[0]=frustum.intersectsBox(openings[0]);want[1]=frustum.intersectsBox(openings[1]);setVisibility();side=want[0]?0:want[1]?1:-1},get side(){return side},get visibleCells(){return want.map((v,i)=>v&&active?i:null).filter(x=>x!==null)},dispose(){for(const v of cells)v.dispose()}};

}
const api={endpointVista,addArrivalVistas};if(typeof module!=='undefined')module.exports=api;else g.META_ARRIVAL_VISTA_R1=api;
})(typeof globalThis!=='undefined'?globalThis:this);
