// M13: only immutable batched cage-lamp meshes, never dynamic or arbitrary world geometry.
// Equality is full typed-array bytes and render layout, not a hash or approximate geometry.
function m13BytesEqual(a,b){
 if(!a||!b||a.constructor!==b.constructor||a.byteLength!==b.byteLength)return false;
 const x=new Uint8Array(a.buffer,a.byteOffset,a.byteLength),y=new Uint8Array(b.buffer,b.byteOffset,b.byteLength);
 for(let i=0;i<x.length;i++)if(x[i]!==y[i])return false;return true;
}
function m13GeometryBytes(g){let n=0;for(let a of Object.values(g.attributes))n+=a.array.byteLength;if(g.index)n+=g.index.array.byteLength;return n;}
function m13Comparable(g){
 if(!g||g.type!=='BufferGeometry'||g.index||g.groups.length||Object.keys(g.morphAttributes).length||g.morphTargetsRelative||g.drawRange.start!==0||g.drawRange.count!==Infinity)return false;
 const keys=Object.keys(g.attributes).sort().join(',');
 return keys==='normal,position,uv'&&Object.values(g.attributes).every(a=>!a.isInterleavedBufferAttribute&&a.usage===35044&&a.version===0&&a.array instanceof Float32Array);
}
function m13SameGeometry(a,b){
 if(!m13Comparable(a)||!m13Comparable(b)||a.attributes.position.count!==b.attributes.position.count)return false;
 for(let k of ['position','normal','uv']){const x=a.attributes[k],y=b.attributes[k];if(x.itemSize!==y.itemSize||x.normalized!==y.normalized||x.count!==y.count||!m13BytesEqual(x.array,y.array))return false;}
 // Preserve precomputed culling and raycast bounds; if missing both, Three computes the same from equal positions.
 for(let k of ['boundingBox','boundingSphere']){let x=a[k],y=b[k];if(!!x!==!!y)return false;if(x&&typeof x.equals==='function'&&!x.equals(y))return false;}
 return true;
}
function m13PoolLampGeometry(scene,world){
 const owners=new Map(),scope=[];
 scene.traverse(o=>{if(o.isMesh&&o.geometry){let a=owners.get(o.geometry)||[];a.push(o);owners.set(o.geometry,a);}});
 world.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.parent?.userData.pickName==='Рабочий фонарь в защитной клетке'&&m13Comparable(o.geometry))scope.push(o);});
 const before=new Set(scope.map(o=>o.geometry)),pool=[],pairs=[],skipped=[];
 for(let o of scope){const g=o.geometry;if(owners.get(g)?.length!==1){skipped.push('shared ownership');continue;}
  const same=pool.find(x=>m13SameGeometry(x,g));
  if(!same){pool.push(g);continue;}
  const range=o.userData.m12Ranges,bytes=m13GeometryBytes(g),vertices=g.attributes.position.count;
  o.geometry=same;g.dispose();
  if(o.userData.m12Ranges!==range)throw Error('M13 semantic ranges changed');
  pairs.push({bytes,vertices,metadataRetained:!!range});
 }
 const after=new Set(scope.map(o=>o.geometry)),sum=set=>[...set].reduce((n,g)=>n+m13GeometryBytes(g),0);
 return {scopeMeshes:scope.length,before:before.size,after:after.size,beforeBytes:sum(before),afterBytes:sum(after),savedBytes:sum(before)-sum(after),pairs,skipped};
}
if(typeof module!=='undefined'&&module.exports)module.exports={m13BytesEqual,m13GeometryBytes,m13Comparable,m13SameGeometry,m13PoolLampGeometry};
