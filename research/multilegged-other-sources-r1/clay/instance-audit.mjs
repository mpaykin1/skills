import {createCreature,T} from './creator.mjs';
let out=[];
for(let count of [4,6]){const m=createCreature(count,false);let max=0,countMatrices=0,exactGeometry=0,exactMaterial=0;
 for(let mode of ['idle','walk','run','attack'])for(let i=0;i<=12;i++){
  m.pose(i/12*(mode==='attack'?1.3:mode==='run'?.76:1.45),mode);m.root.updateMatrixWorld(true);
  for(let {im,list} of m.instances)for(let j=0;j<list.length;j++){const mx=new T.Matrix4();im.getMatrixAt(j,mx);mx.premultiply(m.root.matrixWorld);for(let a=0;a<16;a++)max=Math.max(max,Math.abs(mx.elements[a]-list[j].matrixWorld.elements[a]));if(im.geometry===list[j].geometry)exactGeometry++;if(im.material===list[j].material)exactMaterial++;countMatrices++}
 }
 out.push({count,matrices:countMatrices,maxWorldMatrixError:max,exactGeometry,exactMaterial,triangles:m.renderTriangles,draws:m.instances.length,visibleInstances:m.visibleInstances})
}
console.log(JSON.stringify(out,null,2))
