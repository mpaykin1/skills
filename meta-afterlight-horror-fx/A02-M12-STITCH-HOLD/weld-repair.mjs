// Independent source-derived fillet weld. No external assets or source modification.
export function fnvGeometry(g) {
 let h=2166136261;for(const a of [g.attributes.position,g.index]){if(!a)continue;const b=new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength);for(const x of b)h=Math.imul(h^x,16777619);}
 return h>>>0;
}
const visible=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true;};
const inWaterMargin=.10;
export function selectOldSheet(T,tram,level=.225) {
 tram.updateMatrixWorld(true);
 const inv=tram.matrixWorld.clone().invert(),panels=[],plates=[],ray=new T.Raycaster();
 tram.traverse(o=>{if(!o.isMesh||!visible(o))return;if(o.name==='worn repair sheet')plates.push(o);else if(o.name==='dented lower steel panel')panels.push(o)});
 const local=(o,k)=>new T.Vector3().fromBufferAttribute(o.geometry.attributes.position,k).applyMatrix4(inv.clone().multiply(o.matrixWorld));
 const support=(panel,side,y,z)=>{ray.set(new T.Vector3(side*2,y,z).applyMatrix4(tram.matrixWorld),new T.Vector3(-side,0,0).transformDirection(tram.matrixWorld));const a=ray.intersectObjects(panel,false);return a.length?{object:a[0].object,p:a[0].point.clone().applyMatrix4(inv),face:a[0].faceIndex}:null;};
 const qualified=[],records=[];
 for(const plate of plates){
  if(plate.geometry.attributes.position.count!==18)throw Error('original closed sheet shape changed');
  const side=Math.sign(local(plate,0).x),centres=[0,1,2,3,4,5,6,7,16].map(k=>local(plate,k));
  const hits=centres.map(p=>{const q=support(panels.filter(m=>Math.sign(local(m,0).x)===side),side,p.y,p.z);return{q,p,gap:q?(p.x-q.p.x)*side:-Infinity,y:p.clone().applyMatrix4(tram.matrixWorld).y};});
  const good=hits.every(h=>h.q&&h.q.object===hits[0].q.object&&h.gap>0&&h.y>level+inWaterMargin);
  records.push({sheet:fnvGeometry(plate.geometry),qualifies:good,samples:hits.map(h=>({gap:h.q?h.gap:null,worldY:h.y,panel:h.q?fnvGeometry(h.q.object.geometry):null,face:h.q?.face??null}))});
  if(good)qualified.push({plate,panel:hits[0].q.object,hits,side});
 }
 if(qualified.length!==1)throw Error('repair support must uniquely identify one source: '+qualified.length);
 const q=qualified[0];const plateOther=(y,z,outer)=>{ray.set(new T.Vector3(q.side*(outer?2:1.2),y,z).applyMatrix4(tram.matrixWorld),new T.Vector3(outer?-q.side:q.side,0,0).transformDirection(tram.matrixWorld));const h=ray.intersectObject(q.plate,false)[0];return h?{p:h.point.clone().applyMatrix4(inv),face:h.faceIndex}:null;};
 return{...q,records,local,support:(y,z)=>support([q.panel],q.side,y,z),plateOuter:(y,z)=>plateOther(y,z,true),plateInner:(y,z)=>plateOther(y,z,false)};
}
function signedVolume(pos,ix) {
 let v=0;for(let i=0;i<ix.length;i+=3){const a=pos[ix[i]],b=pos[ix[i+1]],c=pos[ix[i+2]];v+=a.dot(b.clone().cross(c));}return v/6;
}
function closedGeometry(T,pos,ix) {
 if(signedVolume(pos,ix)<0)for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];
 const p=new Float32Array(pos.length*3),uv=new Float32Array(pos.length*2);
 for(let k=0;k<pos.length;k++){const v=pos[k];p.set(v.toArray(),k*3);uv.set([v.z/1.42,v.y/1.42],k*2);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('sourceMetres',new T.BufferAttribute(p.slice(),3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
}
export function buildSourceStitches(T,selected) {
 const {plate,panel,local,side,support,plateOuter,plateInner}=selected,centre=local(plate,16),results=[];
 for(const [a,b]of [[4,5],[5,6],[6,7]]){
  const pa=local(plate,a),pb=local(plate,b),qa=local(plate,a+8),qb=local(plate,b+8),length=qa.distanceTo(qb),inset=.012,span=length-2*inset;
  if(span<.05){results.push({edge:[a,b],rejected:'too short'});continue;}
  const tangent=qb.clone().sub(qa).setX(0).normalize(),out=new T.Vector3(0,-tangent.z,tangent.y);if(out.dot(qa.clone().add(qb).multiplyScalar(.5).sub(centre))<0)out.negate();
  const rings=Math.ceil(span/.014)+1,P=[],idx=[],contacts=[];let failed=null;
  for(let j=0;j<rings;j++){
   const along=inset+span*j/(rings-1),t=along/length,edge=qa.clone().lerp(qb,t),attach=edge.clone().addScaledVector(out,-.0008),outer=plateOuter(attach.y,attach.z),inner=plateInner(attach.y,attach.z),skin=support(attach.y,attach.z);
   if(!skin||!inner||!outer){failed='missing actual skin or both plate faces';break;}const gap=side*(inner.p.x-skin.p.x),lip=side*outer.p.x,innerX=side*inner.p.x;if(!(gap>0&&gap<.020&&lip>innerX+.008)){failed='unsupported source gap or plate lip';break;}
   const bead=.005+.35*gap,halfWave=Math.sin(along*2*Math.PI/.029+a*.71),width=bead*(.90+.10*halfWave);
   const shape=[[-.0012,0.,-.0008],[.8*width,0.,-.0006],[width,0.,.00065],[.66*width,.20,.00060+.00026*halfWave],[.30*width,.58,.00050+.00022*halfWave],[-.0008,1.,-.0012]];
   for(let k=0;k<shape.length;k++){const [l,f,h]=shape[k],p=edge.clone().addScaledVector(out,l),cast=support(p.y,p.z);if(!cast){failed='missing actual contact footprint';break;}const sx=side*cast.p.x,x=sx+(lip-sx)*f+h;p.x=side*x;P.push(p);contacts.push({ring:j,k,face:cast.face,skin:sx,point:p.toArray(),gap,lip,width,plateInner:innerX,plateOutFace:outer.face,plateInnerFace:inner.face});}
   if(failed)break;
  }
  if(failed){results.push({edge:[a,b],rejected:failed});continue;}
  const n=shapeSize();
  for(let j=0;j<rings-1;j++)for(let k=0;k<n;k++){const x=j*n+k,y=j*n+(k+1)%n,u=(j+1)*n+k,v=(j+1)*n+(k+1)%n;idx.push(x,y,u,y,v,u);}
  // Convex six point cross section, caps close each end independently.
  const h=(rings-1)*n;for(let j=1;j<n-1;j++){idx.push(0,j+1,j,h,h+j,h+j+1);}
  const g=closedGeometry(T,P,idx);
  results.push({edge:[a,b],geometry:g,rings,span,contacts,owner:panel,back:plate});
 }
 return results;
}
const shapeSize=()=>6;
export function appendGeometryExact(T,mergeGeometries,mesh,additions) {
 const off=mesh.geometry;if(!mesh.isMesh||!off.index||!additions.length)throw Error('repair batch contract');
 const offNames=Object.keys(off.attributes).sort();
 for(const g of additions)if(JSON.stringify(Object.keys(g.attributes).sort())!==JSON.stringify(offNames)||!g.index)throw Error('repair attribute schema mismatch');
 const on=mergeGeometries([off,...additions],false);if(!on)throw Error('repair batch merge');
 for(const k of offNames){const a=off.attributes[k].array,b=on.attributes[k].array;for(let j=0;j<a.length;j++)if(!Object.is(a[j],b[j]))throw Error('old batch attribute prefix drift '+k);}
 for(let j=0;j<off.index.count;j++)if(off.index.getX(j)!==on.index.getX(j))throw Error('old batch triangle index prefix drift');
 on.computeBoundingBox();on.computeBoundingSphere();let enabled=false;
 return {off,on,set(v){mesh.geometry=v?on:off;enabled=!!v;return enabled},probe(){return{enabled,currentExact:mesh.geometry===(enabled?on:off),oldTriangles:off.index.count/3,newTriangles:on.index.count/3,oldVertices:off.attributes.position.count,newVertices:on.attributes.position.count,material:mesh.material.name}}};
}
