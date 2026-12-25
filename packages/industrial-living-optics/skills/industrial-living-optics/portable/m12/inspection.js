// M12: exact contiguous triangle range lookup and transformed conservative bounds.
// No world scene geometry or visibility is changed.
function m12Range(ranges,face,count){
 if(!Number.isInteger(face)||face<0||face>=count||!Array.isArray(ranges)||!ranges.length)return null;
 let lo=0,hi=ranges.length;
 while(lo<hi){let mid=(lo+hi)>>1;if(ranges[mid].end<=face)lo=mid+1;else hi=mid;}
 let r=ranges[lo];return r&&r.start<=face&&face<r.end?r:null;
}
function m12Record(result,data){Object.defineProperty(result,'m12',{value:data,enumerable:false});return result;}
function m12Hit(T,o,h){
 let r=m12Range(o.userData.m12Ranges,h.faceIndex,o.geometry.attributes.position.count/3);
 if(r){let b=r.box.clone().applyMatrix4(o.matrixWorld);return m12Record({name:r.name,center:b.getCenter(new T.Vector3()).toArray(),size:b.getSize(new T.Vector3()).toArray()},{object:o,start:r.start,end:r.end});}
 if(o.userData.pickName&&!o.isInstancedMesh&&!o.userData.m11PickRanges&&!o.userData.m12Ranges&&!o.geometry.morphAttributes.position&&o.parent){
  let eligible=false;for(let p=o.parent;p;p=p.parent)if(p.userData.colossus){eligible=true;break;}
  if(!eligible)return null;
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
  let b=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);return m12Record({name:o.userData.pickName,center:b.getCenter(new T.Vector3()).toArray(),size:b.getSize(new T.Vector3()).toArray()},{object:o,start:0,end:null});
 }
 return null;
}
function m12Isolate(T,info,background){
 if(!info?.m12)return null;
 const d=info.m12,o=d.object;
 let g;
 if(d.end===null)g=o.geometry.clone();
 else {g=new T.BufferGeometry();for(let k of ['position','normal','uv']){let a=o.geometry.attributes[k];if(a){let n=a.itemSize;g.setAttribute(k,new T.BufferAttribute(a.array.slice(d.start*3*n,d.end*3*n),n,a.normalized));}}}
 g.computeBoundingBox();g.computeBoundingSphere();
 let scene=new T.Scene();scene.background=background.clone?background.clone():new T.Color(0x172330);
 let m=new T.Mesh(g,o.material);m.matrixAutoUpdate=false;m.matrix.copy(o.matrixWorld);scene.add(m);
 const a=new T.HemisphereLight(0xc3d9f2,0x49362d,2.0);scene.add(a);
 for(let [c,int,x,y,z] of [[0xffc990,2.4,4,7,6],[0x9bc5ff,2.1,-5,3,-6]]){let l=new T.DirectionalLight(c,int);l.position.set(x,y,z);scene.add(l);}
 return {scene,geometry:g,triangles:(g.index?g.index.count:g.attributes.position.count)/3};
}
if(typeof module!=='undefined'&&module.exports)module.exports={m12Range};
