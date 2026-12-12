import {BufferGeometry,BufferAttribute,SphereGeometry,MeshBasicMaterial} from 'three';
import {Brush,Evaluator,ADDITION,SUBTRACTION,INTERSECTION} from 'three-bvh-csg';
function bvhOperate(m,op,mode){
 const aGeo=new BufferGeometry();
 aGeo.setAttribute('position',new BufferAttribute(m.positions,3));
 aGeo.setIndex(new BufferAttribute(m.indices,1));
 aGeo.computeVertexNormals();
 const cutter=new SphereGeometry(1.02,36,24);
 cutter.translate(.82,2.30,.46);
 const mat=new MeshBasicMaterial();
 const a=new Brush(aGeo,mat),b=new Brush(cutter,mat);
 a.updateMatrixWorld(true);b.updateMatrixWorld(true);
 const ev=new Evaluator();ev.attributes=['position','normal'];ev.useGroups=false;ev.useCDTClipping=true;
 let out;
 try{
  out=ev.evaluate(a,b,[SUBTRACTION,ADDITION,INTERSECTION][op-1]);
  const g=out.geometry,p=g.getAttribute('position'),ix=g.index;
  const start=g.drawRange.start||0,end=Math.min(ix?ix.count:p.count,start+g.drawRange.count);
  const tris=[];
  for(let i=start;i+2<end;i+=3){
   const f=[0,1,2].map(k=>{let j=ix?ix.getX(i+k):i+k;return [p.getX(j),p.getY(j),p.getZ(j)]});
   if(f.flat().every(Number.isFinite))tris.push(f);else throw Error('Invalid CSG vertex');
  }
  if(!tris.length)throw Error('CSG produced empty mesh');
  const result=indexMesh(tris);
  if(!result.indices.length)throw Error('CSG produced no triangles');
  result.algorithm='three-bvh-csg@0.0.18';result.edgeIssues=edgeIssues(result);return result;
 }finally{a.disposeCacheData();b.disposeCacheData();aGeo.dispose();cutter.dispose();if(out)out.geometry.dispose();mat.dispose();}
}
