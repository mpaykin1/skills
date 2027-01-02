/* Exact-triangle surface remap: face normal and planar stone UV on the actual closed arch prism. */
(function(g){'use strict';
function remap(T,base,extent=1.42){
 if(T.REVISION!=='160'||!base.index||!base.attributes.position||!(extent>0))throw Error('gallery surface source');
 const a=base.attributes.position,ix=base.index,p=[],norm=[],uv=[],idx=[],seen=new Map();let sides=0,fronts=0,minArea=Infinity;
 const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),N=new T.Vector3(),D=new T.Vector3();const point=(k,V)=>V.fromBufferAttribute(a,ix.getX(k));
 for(let i=0;i<ix.count;i+=3){
  point(i,A);point(i+1,B);point(i+2,C);N.subVectors(B,A).cross(D.subVectors(C,A));let area=N.length();if(!(area>1e-9))throw Error('degenerate arch source face');N.multiplyScalar(1/area);
  // Both broad cheeks retain world-consistent XY; bevel and soffit use
  // an actual unit tangent in the XY plane plus independent Z depth.
  let broad=Math.abs(N.z)>.99999; broad?fronts++:sides++;
  const tx=broad?1:-N.y,ty=broad?0:N.x,uu=Math.hypot(tx,ty);let vals=[[A.x,A.y,A.z],[B.x,B.y,B.z],[C.x,C.y,C.z]];
  let triUV=[];
  for(const q of vals){
   const u=Math.fround((q[0]*tx+q[1]*ty)/(uu*extent)),v=Math.fround((broad?q[1]:q[2])/extent);
   const nx=Math.fround(N.x),ny=Math.fround(N.y),nz=Math.fround(N.z);
   let key=[...q,nx,ny,nz,u,v].map(x=>Object.is(x,-0)?'-0':String(x)).join(',');let j=seen.get(key);
   if(j===undefined){j=p.length/3;seen.set(key,j);p.push(...q);norm.push(nx,ny,nz);uv.push(u,v);}
   idx.push(j);triUV.push([u,v]);
  }
  const [x,y,z]=triUV;const areaUV=Math.abs((y[0]-x[0])*(z[1]-x[1])-(y[1]-x[1])*(z[0]-x[0]));if(!(areaUV>1e-10))throw Error('degenerate arch UV');minArea=Math.min(minArea,areaUV);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeBoundingSphere();geo.computeBoundingBox();
 return {geo,stats:{triangles:ix.count/3,sourceVertices:a.count,vertices:p.length/3,fronts,sides,minUVArea:minArea,extraAttributeBytes:(p.length+norm.length+uv.length)*4-Object.values(base.attributes).reduce((n,a)=>n+a.array.byteLength,0)}};
}
g.META_CONNECTOR_SURFACE_R1={remap};
})(globalThis);
