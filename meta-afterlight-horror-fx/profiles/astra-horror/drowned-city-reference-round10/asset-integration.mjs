// R6 parent adapter only; preserves original child module source bytes.
export function visibleTree(o){for(let q=o;q;q=q.parent)if(q.visible===false)return false;return true;}
function hashAttribute(h,a){if(!a)return h;const u=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);for(const x of u)h=Math.imul(h^x,16777619);return h}
function exactReindex(T,g,receipt){
 const names=Object.keys(g.attributes).sort(),A=names.map(k=>g.attributes[k]),n=A[0].count;if(n<50||A.some(a=>a.count!==n||a.isInterleavedBufferAttribute))return;
 const bits=A.map(a=>a.array instanceof Float32Array?new Uint32Array(a.array.buffer,a.array.byteOffset,a.array.length):a.array),m=new Map(),remap=new Uint32Array(n),uni=[];
 for(let i=0;i<n;i++){let k='';for(let j=0;j<A.length;j++){let s=A[j].itemSize;for(let z=0;z<s;z++)k+=bits[j][i*s+z]+','}let v=m.get(k);if(v===undefined){v=uni.length;uni.push(i);m.set(k,v);}remap[i]=v;}
 const N=uni.length,src=g.index?.array,c=src?.length||n,Index=N<65536?Uint16Array:Uint32Array,pre=A.reduce((v,a)=>v+a.array.byteLength,src?.byteLength||0),post=A.reduce((v,a)=>v+N*a.itemSize*a.array.BYTES_PER_ELEMENT,c*Index.BYTES_PER_ELEMENT);if(post>=pre*.95)return;
 const B=A.map(a=>{let x=new a.array.constructor(N*a.itemSize);for(let i=0;i<N;i++)for(let j=0;j<a.itemSize;j++)x[i*a.itemSize+j]=a.array[uni[i]*a.itemSize+j];return new T.BufferAttribute(x,a.itemSize,a.normalized);});let idx=new Index(c),verified=0;
 for(let i=0;i<c;i++){let o=src?src[i]:i,j=idx[i]=remap[o];for(let k=0;k<A.length;k++)for(let z=0;z<A[k].itemSize;z++){if(!Object.is(A[k].array[o*A[k].itemSize+z],B[k].array[j*A[k].itemSize+z]))return;verified++;}}
 for(let k=0;k<names.length;k++)g.setAttribute(names[k],B[k]);g.setIndex(new T.BufferAttribute(idx,1));receipt.groups++;receipt.verticesBefore+=n;receipt.verticesAfter+=N;receipt.bytesBefore+=pre;receipt.bytesAfter+=post;receipt.cornerScalars+=verified;
}
export function compactAsset(T,mergeGeometries,asset,components,compact=false){
 asset.updateMatrixWorld(true);const bins=new Map(),out={before:0,after:0,groups:0,triangles:0,hiddenExcluded:0,compaction:{groups:0,verticesBefore:0,verticesAfter:0,bytesBefore:0,bytesAfter:0,cornerScalars:0}};
 asset.traverse(o=>{if(!o.isMesh)return;if(!visibleTree(o)){out.hiddenExcluded++;return;}if(o.isInstancedMesh||o.userData.flexible||o.material?.transparent||o.material?.isMeshBasicMaterial||Array.isArray(o.material)||o.isSkinnedMesh||o.morphTargetInfluences)return;
  let owner=o.parent;while(owner!==asset&&!components.has(owner)){owner=owner.parent;if(!owner)throw Error('asset batch escaped actual source root');}
  const key=owner.uuid+'|'+o.material.uuid+'|'+!!o.geometry.index+'|'+Object.keys(o.geometry.attributes).sort().join(',')+'|'+o.castShadow+'|'+o.receiveShadow;let row=bins.get(key)||{owner,items:[]};row.items.push(o);bins.set(key,row);out.before++;out.triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;
 });
 for(const {owner,items}of bins.values()){if(items.length<2){out.after+=items.length;continue;}const inv=owner.matrixWorld.clone().invert(),gs=items.map(o=>o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld))),g=mergeGeometries(gs,false);gs.forEach(x=>x.dispose());if(!g){out.after+=items.length;continue;}
 if(compact)exactReindex(T,g,out.compaction);g.computeBoundingBox();g.computeBoundingSphere();const b=new T.Mesh(g,items[0].material);b.name=owner.name+' / actual material batch';b.castShadow=items[0].castShadow;b.receiveShadow=items[0].receiveShadow;items.forEach(o=>o.removeFromParent());owner.add(b);out.after++;out.groups++;
 }
 asset.updateMatrixWorld(true);out.components=[...components].filter(c=>{for(let p=c;p;p=p.parent)if(p===asset)return true;return false}).map(c=>c.name);return out;
}
export function auditAsset(T,asset,kind){
 asset.updateMatrixWorld(true);const b=new T.Box3().setFromObject(asset),M=asset.matrixWorld,scale=asset.getWorldScale(new T.Vector3()).x,results={kind,root:{position:asset.position.toArray(),rotation:asset.rotation.toArray().slice(0,3),scale:asset.scale.toArray(),matrixWorld:M.elements.slice()},bounds:{min:b.min.toArray(),max:b.max.toArray()},meshes:0,visibleTriangles:0,invalidScalars:0,indexErrors:0,closedPanels:0,closedBoundaryEdges:0,closedNonManifoldEdges:0,sourceMetresVertices:0,sourceMetresHash:2166136261,materials:{}};
 asset.traverse(o=>{if(!o.isMesh||!visibleTree(o))return;const g=o.geometry,n=g.attributes.position.count;results.meshes++;results.visibleTriangles+=(g.index?.count||n)/3*(o.isInstancedMesh?o.count:1);for(const a of Object.values(g.attributes))for(const x of a.array)if(!Number.isFinite(x))results.invalidScalars++;if(g.index)for(const j of g.index.array)if(j>=n)results.indexErrors++;const mat=o.material.name;results.materials[mat]=(results.materials[mat]||0)+1;const c=g.attributes.sourceMetres;if(c){results.sourceMetresVertices+=c.count;results.sourceMetresHash=hashAttribute(results.sourceMetresHash,c);}if(o.userData.closedPanel&&g.index){results.closedPanels++;const e=new Map(),a=g.index.array;for(let i=0;i<a.length;i+=3)for(const [u,v]of[[a[i],a[i+1]],[a[i+1],a[i+2]],[a[i+2],a[i]]]){let k=Math.min(u,v)+':'+Math.max(u,v);e.set(k,(e.get(k)||0)+1);}for(const v of e.values())if(v===1)results.closedBoundaryEdges++;else if(v!==2)results.closedNonManifoldEdges++;}}
 );results.sourceMetresHash>>>=0;
 if(kind==='tram'){const p=asset.userData.std03;results.sourceIdentity=p.retained;results.contacts=p.contactAnchors.map(a=>{let v=new T.Vector3(...a).applyMatrix4(M);return{local:a,world:v.toArray(),waterRelative:v.y-.225}});results.doorRays=[];results.windowRays=[];
 const test=(s,z,y,range)=>{const origin=new T.Vector3(s*2,y,z).applyMatrix4(M),dir=new T.Vector3(-s,0,0).transformDirection(M),ray=new T.Raycaster(origin,dir,0,range*scale);return ray.intersectObject(asset,true).filter(h=>visibleTree(h.object)&&!h.object.material.transparent).map(h=>h.object.name);};
 for(const {side,z}of p.doorOpenings)for(const dz of[-.18,0,.18])for(const y of[.57,.84,1.15,1.45,1.73]){const hits=test(side,z+dz,y,.85);results.doorRays.push({side,z:z+dz,y,clear:hits.length===0,hits});}
 for(const {side,z,y} of p.windowOpenings){const hits=test(side,z,y,.73);results.windowRays.push({side,z,y,clear:hits.length===0,hits});}
 results.sourceRootPose=p.scenePose;results.sourceDetail=p.sourceDetail;
 }else{results.contract=asset.userData.contract;results.floorPlane=asset.userData.contract.basePlane;results.lampWorld=asset.getObjectByName('flooded ticket kiosk / lamp')?.getWorldPosition(new T.Vector3()).toArray()??null;}
 return results;
}
