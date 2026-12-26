// W20: actual owner-authored high-detail original lantern heads, not generic final prisms.
// Each template is source-pinned; high exact original vertex/index buffers, low metal indices
// via meshoptimizer only. Source core remains an actual emissive mesh for V light baking.
const W20_TEMPLATE_DATA=__W20_DATA__;
const W20_TEMPLATE_CACHE=new Map(),W20_FULL_BUFFERS=new Map(), W20_FIXTURE_STATS={};
const W20read=(s,C)=>{let b=fflate.gunzipSync(Uint8Array.from(atob(s),c=>c.charCodeAt(0)));return new C(b.buffer,b.byteOffset,b.byteLength/C.BYTES_PER_ELEMENT)};
const W20delta=s=>{let a=W20read(s,Uint16Array),v=0;for(let i=0;i<a.length;i++)a[i]=v=(v+a[i])&65535;return a};
function W20template(i){
 if(W20_TEMPLATE_CACHE.has(i))return W20_TEMPLATE_CACHE.get(i);
 let v=W20_TEMPLATE_DATA[i];
 const result={...v,primitives:v.primitives.map(x=>x.material===2?({...x,pos:W20read(x.position,Float32Array),nor:W20read(x.normal,Float32Array),tex:W20read(x.uv,Float32Array),idx:W20read(x.index,Uint16Array),lod:W20read(x.index,Uint16Array)}):({...x}))};W20_TEMPLATE_CACHE.set(i,result);return result;
}
function W20restore(i,mat){
 const m=W20template(i),p=m.primitives.find(x=>x.material===mat);
 if(p.pos)return p;
 const full=W20_FULL_BUFFERS.get(m.id+':'+mat);
 if(!full||full.source!==m.fullSource||full.g.attributes.position.count!==p.fullCount)throw Error('source full buffer mismatch');
 const attrs=full.g.attributes,remap=W20delta(p.remapDelta),sparse=W20read(p.sparse,Float32Array);
 p.pos=new Float32Array(p.count*3);p.nor=new Float32Array(p.count*3);p.tex=new Float32Array(p.count*2);
 let q=0;
 for(let k=0;k<p.count;k++){
  const j=remap[k];
  if(j===65535){p.pos.set(sparse.subarray(q,q+3),k*3);p.nor.set(sparse.subarray(q+3,q+6),k*3);p.tex.set(sparse.subarray(q+6,q+8),k*2);q+=8}
  else{p.pos.set(attrs.position.array.subarray(j*3,j*3+3),k*3);p.nor.set(attrs.normal.array.subarray(j*3,j*3+3),k*3);p.tex.set(attrs.uv.array.subarray(j*2,j*2+2),k*2)}
 }
 if(q!==sparse.length)throw Error('source sparse mismatch');
 p.idx=W20delta(p.indexDelta);p.lod=p.lowDelta?W20delta(p.lowDelta):p.idx;
 return p;
}
function W20placement(T,i,F,u,v,z,R,height){
 const src=W20template(i),b=src.bounds,extent=b[0].map((x,j)=>b[1][j]-x),mid=b[0].map((x,j)=>(x+b[1][j])*.5);
 // Fit inside the window's verified clear lower aperture, behind drapery and in front of back wall.
 const scale=Math.min(.38*R/extent[0],.35*height/extent[1],.062/extent[2]);
 if(!(scale>0&&Number.isFinite(scale)))throw Error('fixture scale');
 const U=new T.Vector3(...F.U),N=new T.Vector3(...F.N),Y=new T.Vector3(0,1,0);
 const p=new T.Vector3(...F.X(u,v,z));
 const M=new T.Matrix4().makeBasis(U,Y,N).scale(new T.Vector3(scale,scale,scale));
 M.setPosition(p.clone().sub(new T.Vector3(...mid).applyMatrix4(M)));
 const core=src.primitives.find(x=>x.material===2);
 if(!core||!core.idx.length)throw Error('actual emitter missing');
 return {i,source:src.source,scale,center:p.toArray(),matrix:M.toArray(),core};
}
let W20_FIXTURE_MATERIALS=null;
const W20_HEAD_GEOMETRY=new Map();
function W20fixtureGeometry(T,i,mat,high){
 let key=i+':'+mat+':'+(high?1:0);
 if(W20_HEAD_GEOMETRY.has(key))return W20_HEAD_GEOMETRY.get(key);
 let p=W20restore(i,mat),g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(p.pos,3));g.setAttribute('normal',new T.BufferAttribute(p.nor,3));g.setAttribute('uv',new T.BufferAttribute(p.tex,2));g.setIndex(new T.BufferAttribute(high?p.idx:p.lod,1));g.computeBoundingBox();g.computeBoundingSphere();W20_HEAD_GEOMETRY.set(key,g);return g;
}
function W20populateFixtures(m,par,parts,allPick,id,high){
 if(!W20_FIXTURE_MATERIALS)return;
 const records=m.windowLayer.records.filter(r=>r.fixture),groups=new Map();
 for(let r of records){let i=r.fixture.i;let a=groups.get(i)||[];a.push(r);groups.set(i,a)}
 let total=0;
 for(let [i,a] of groups)for(let mat of [0,1,3]){
  const g=W20fixtureGeometry(T,i,mat,high),mesh=new T.InstancedMesh(g,W20_FIXTURE_MATERIALS[mat],a.length);
  for(let j=0;j<a.length;j++)mesh.setMatrixAt(j,new T.Matrix4().fromArray(a[j].fixture.matrix));
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();
  mesh.userData={id,kind:'source-window-lantern',source:W20template(i).source,fixtureIds:a.map(r=>r.id),fixtureCenters:a.map(r=>r.fixture.center),fixtureScales:a.map(r=>r.fixture.scale),fixtureMatrices:a.map(r=>r.fixture.matrix),fixtureWidth:Math.max(...W20template(i).bounds[0].map((x,j)=>W20template(i).bounds[1][j]-x))};
  mesh.name=id+' source fixtures '+W20template(i).id+' '+mat;
  par.add(mesh);parts.push(mesh);allPick.push(mesh);total+=g.index.count/3*a.length;
 }
 W20_FIXTURE_STATS[id]={count:records.length,instances:records.map(r=>({id:r.id,...r.fixture})),triangles:total+records.reduce((n,r)=>n+W20template(r.fixture.i).primitives.find(p=>p.material===2).idx.length/3,0),high,sharedGeometries:W20_HEAD_GEOMETRY.size};
}

// Preserve the source core at all distances. Metal/glass/halo only cull
// when every replica in a shared batch has less than one screen pixel diagonal.
function W20cull(){
 const h=renderer.domElement.height,focal=h/(2*Math.tan(cam.fov*Math.PI/360));
 for(const a of buildingList)for(const m of a.parts){
  if(m.userData.kind!=='source-window-lantern')continue;
  let u=m.userData,count=0;u.fixtureVisibleIds=[];for(let i=0;i<u.fixtureCenters.length;i++){
   let c=a.par.localToWorld(new T.Vector3(...u.fixtureCenters[i])),dist=Math.max(.025,cam.position.distanceTo(c));
   // Full source head retained for close inspection; distant <1 pixel cages cannot
   // resolve, while original source flame surface and V interior light remain.
   if(a.high||u.fixtureWidth*u.fixtureScales[i]*a.par.scale.x*focal/dist>=1){
    m.setMatrixAt(count++,new T.Matrix4().fromArray(u.fixtureMatrices[i]));u.fixtureVisibleIds.push(u.fixtureIds[i]);
   }
  }
  m.count=count;m.visible=count>0;m.instanceMatrix.needsUpdate=true;
 }
}

let W20_NESTED=null;
function W20RayFixture(x,y){
 mouse.set(2*x/innerWidth-1,1-2*y/innerHeight);ray.setFromCamera(mouse,cam);
 const hits=ray.intersectObjects(allPick.filter(m=>m.visible&&m.parent?.visible!==false),false);
 for(const h of hits){
  const u=h.object.userData;
  if(u.windowPart==='windowGlass')continue; // actual transparent pane only, not opaque mullion/grille
  let j=null;
  if(u.kind==='source-window-lantern'&&h.instanceId!=null)j=u.fixtureVisibleIds?.[h.instanceId]??u.fixtureIds?.[h.instanceId];
  if(u.windowPart==='windowLamp'&&h.faceIndex!=null)j=u.fixtureRanges?.find(r=>h.faceIndex>=r.start&&h.faceIndex<r.start+r.count)?.id;
  if(j==null)return null; // do not pick through opaque geometry
  let a=assets.find(a=>a.id===u.id),r=a?.model?.windowLayer?.records.find(v=>v.id===j&&v.fixture);
  return r?{house:a.id,a,record:r}:null;
 }
 return null;
}
function W20TryFixture(x,y){
 let h=W20RayFixture(x,y);if(!h)return false;
 let {a,record:r}=h,fixture=r.fixture,par=new T.Group();
 for(let mat of [0,1,2,3])par.add(new T.Mesh(W20fixtureGeometry(T,fixture.i,mat,true),W20_FIXTURE_MATERIALS[mat]));
 a.par.updateMatrixWorld(true);par.matrixAutoUpdate=false;par.matrix.copy(a.par.matrixWorld).multiply(new T.Matrix4().fromArray(fixture.matrix));scene.add(par);par.updateMatrixWorld(true);
 const b=new T.Box3().setFromObject(par),center=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3()),fov=T.MathUtils.degToRad(cam.fov),horizontal=2*Math.atan(Math.tan(fov/2)*cam.aspect);
 W20_NESTED={par,prior:inspect,phase,visible:assets.map(a=>a.par.visible),green:GR.map(m=>m.visible)};
 inspect={id:a.id+'#fixture-'+r.id,phase,center,r:Math.max(.22,size.length()*.53/Math.sin(Math.min(fov,horizontal)/2)),az:.35,el:.25};
 for(let a of assets)a.par.visible=false;for(let m of GR)m.visible=false;road.visible=false;draw(phase);return true;
}
function W20CloseFixture(){
 const n=W20_NESTED;if(!n)return false;scene.remove(n.par);W20_NESTED=null;inspect=n.prior;
 assets.forEach((a,i)=>a.par.visible=n.visible[i]);GR.forEach((m,i)=>m.visible=n.green[i]);road.visible=false;draw(n.phase);return true;
}
