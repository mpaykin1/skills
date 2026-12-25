let m14gCache=null,m14gLast=null;
function m14gCapture(T,info){
 const center=V(...info.center),data=info.m12;
 if(data?.object&&data.object.geometry?.attributes.position){
  const o=data.object,g=o.geometry,position=g.attributes.position;let localBox=null;
  if(data.end!==null){let r=o.userData.m12Ranges?.find(a=>a.start===data.start&&a.end===data.end);if(r?.box)localBox=r.box;}
  if(data.end===null){if(!g.boundingBox)g.computeBoundingBox();localBox=g.boundingBox;}
  if(localBox&&!localBox.isEmpty()){
   const points=[];for(let x of [localBox.min.x,localBox.max.x])for(let y of [localBox.min.y,localBox.max.y])for(let z of [localBox.min.z,localBox.max.z])points.push(V(x,y,z).applyMatrix4(o.matrixWorld).sub(center).toArray());
   const indexed=g.index,allTri=Math.floor((indexed?indexed.count:position.count)/3),start=data.end===null?0:data.start,end=data.end===null?allTri:data.end,witnesses=[],twoSided=o.material?.side===T.DoubleSide||Array.isArray(o.material);
   if(Number.isInteger(start)&&Number.isInteger(end)&&start>=0&&end<=allTri&&start<end){
    let count=Math.min(192,end-start);for(let i=0;i<count;i++){let tri=start+Math.floor((i+.5)*(end-start)/count),a=[],v;for(let j=0;j<3;j++){let q=tri*3+j,id=indexed?indexed.getX(q):q;v=V().fromBufferAttribute(position,id).applyMatrix4(o.matrixWorld).sub(center);a.push(v);}
     let normal=a[1].clone().sub(a[0]).cross(a[2].clone().sub(a[0]));if(normal.lengthSq()<1e-16)continue;normal.normalize();let point=a[0].clone().add(a[1]).add(a[2]).multiplyScalar(1/3);witnesses.push({p:point.toArray(),normal:normal.toArray(),twoSided});}
   }
   let triangles=null;const side=twoSided?0:((o.material?.side===T.BackSide)!==(o.matrixWorld.determinant()<0)?-1:1);
   // Bounded exact selected geometry cache, not a new draw or copied GPU resource.
   // Oversize ranges use the conservative witness fit; isolated exact geometry remains native.
   if(Number.isInteger(start)&&Number.isInteger(end)&&start>=0&&end<=allTri&&end>start&&end-start<=4096){triangles=new Float32Array((end-start)*9);let j=0;for(let i=start*3;i<end*3;i++){let id=indexed?indexed.getX(i):i,v=V().fromBufferAttribute(position,id).applyMatrix4(o.matrixWorld).sub(center);triangles[j++]=v.x;triangles[j++]=v.y;triangles[j++]=v.z;}}
   if(points.every(m14gFinite)&&points.some(p=>m14gLen(p)>1e-6))return{bounds:points,witnesses,triangles,side,mode:'precise-oriented-local-source-bounds',triangleCount:end-start};
  }
 }
 // Non-precise legacy selection provides its real conservative world-size descriptor;
 // no invented triangle witnesses or surface extent promises for these fallback selections.
 return{bounds:m14gBoxPoints(info.size),witnesses:[],triangles:null,side:0,mode:'selection-world-aabb',triangleCount:0};
}
