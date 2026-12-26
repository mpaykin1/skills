const m14nAudit={panels:0,plateTriangles:0,fasteners:0,fastenerTriangles:0,groups:0,addedTextures:0,records:[],nativeSupport:[]},m14nGroups=[],m14nMats=new Map();
function m14nMat(kind){if(!m14nMats.has(kind)){let old=kind==='rust'?coRust:coPaint,m=m14nAttach(old.clone(),kind);if(m.map!==old.map||m.bumpMap!==old.bumpMap)throw Error('M14n original atlas not shared');m14nMats.set(kind,m);}return m14nMats.get(kind);}
function m14nBuildPart(group,wall,q,actual){
 let a=m14nMeshArrays(q),geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(a.p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(a.uv,2));geo.computeVertexNormals();geo.computeBoundingBox();
 let n=geo.attributes.normal.array;for(let j=0;j<n.length;j+=3)if(Math.hypot(n[j],n[j+1],n[j+2])<.999)throw Error('degenerate repair sheet');
 let mat=m14nMat(q.kind),name='Ремонтный стальной лист '+(q.i+1)+'-'+(q.k+1)+(q.side<0?'Л':'П'),o=deMesh(geo,mat,group,0,0,0,name);
 wall.updateWorldMatrix(true,true);group.updateWorldMatrix(true,true);
 const wb=wall.geometry.boundingBox??(wall.geometry.computeBoundingBox(),wall.geometry.boundingBox),inv=group.matrixWorld.clone().invert(),box=wb.clone().applyMatrix4(inv.clone().multiply(wall.matrixWorld)),b=geo.boundingBox;
 let supported=0,maxContact=0;for(let [u,v] of q.ring){let x=q.wallX,z=q.cz+u,y=q.cy+v;let surface=q.side>0?box.max.x:box.min.x;maxContact=Math.max(maxContact,Math.abs(x-surface));if(y<=box.min.y||y>=box.max.y||z<=box.min.z||z>=box.max.z)throw Error('M14n unsupported plate');supported++;}
 let nearMachine=q.side>0?b.min.x-actual.max.x:actual.min.x-b.max.x;if(nearMachine<.4||maxContact>1e-5)throw Error('M14n plate intersects machine or unsupported');m14nAudit.nativeSupport.push({name,wallFaceError:maxContact,vertices:supported,machineGap:nearMachine});
 for(let [j,f] of q.bolts.entries()){let y=q.cy+f.v,z=q.cz+f.u,d=m14nDepth(q,f.u,f.v),depth=d-.0016,r=f.r,washer=.014+.002*(f.seed%3),head=.023+.007*(f.seed%3),kind=(j+q.seed)%3===0?(q.kind==='rust'?'paint':'rust'):q.kind;
  let w=colCyl(group,m14nMat(kind),q.wallX+q.side*(depth+washer/2),y,z,r*1.34,washer,'x','Шайба '+name+' '+(j+1),r*1.34,8);
  let h=colCyl(group,m14nMat(kind),q.wallX+q.side*(depth+washer+head/2),y,z,r,head,'x','Шестигранный болт '+name+' '+(j+1),r,6);h.rotation.x=(f.seed%13)*.11;
  m14nAudit.fasteners++;m14nAudit.fastenerTriangles+=(w.geometry.index.count+h.geometry.index.count)/3;
 }
 m14nAudit.panels++;m14nAudit.plateTriangles+=a.tri;m14nAudit.records.push({name,i:q.i,k:q.k,side:q.side,kind:q.kind,w:q.w,h:q.h,th:q.th,dent:q.dent,box:[b.min.toArray(),b.max.toArray()]});
}
function m14nFinishGroup(shell,group){
 if(!group.children.length)return;let rec=batchLocal(group);group.userData.m14nPanels=true;m14nGroups.push(group);m14nAudit.groups++;m14nAudit.batchBefore=(m14nAudit.batchBefore||0)+rec.before;m14nAudit.batchAfter=(m14nAudit.batchAfter||0)+rec.after;shell.add(group);
}
window.__winterIndustrialPanelAudit=m14nAudit;
function m14nActualRoute(){
 let parts=0,verified=0,hit=[],maxBoxError=0;
 for(let group of m14nGroups){group.updateWorldMatrix(true,true);for(let o of group.children){if(!o.isMesh)continue;let p=o.geometry.attributes.position;for(let r of o.userData.m12Ranges){let b=new T.Box3();for(let j=r.start*3;j<r.end*3;j++)b.expandByPoint(V().fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld));let expected=r.box.clone().applyMatrix4(o.matrixWorld);maxBoxError=Math.max(maxBoxError,b.min.distanceTo(expected.min),b.max.distanceTo(expected.max));let proxy={name:r.name,center:b.getCenter(V()).toArray(),size:b.getSize(V()).toArray()};parts++;
 for(let j=0;j<=1600;j++){let {q,yaw}=poseAt(j*37/1600);verified++;if(carIntersects(q,yaw,proxy,.25))hit.push([r.name,j]);}
 }}}return {parts,verified,hit,maxBoxError};
}
